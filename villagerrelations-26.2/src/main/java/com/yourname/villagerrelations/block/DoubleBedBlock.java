package com.yourname.villagerrelations.block;

import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.RelationshipState;
import com.yourname.villagerrelations.data.VillagerRelationsAccess;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.GlobalPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.ai.memory.MemoryModuleType;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BedBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BedPart;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.VoxelShape;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Full-width Double Bed block supporting shared side-by-side sleeping exclusively
 * by confirmed married villager couples (Specification Sec. 8).
 */
public class DoubleBedBlock extends BedBlock {
    private static final VoxelShape DOUBLE_SHAPE = Block.box(0.0, 0.0, 0.0, 16.0, 10.0, 16.0);
    private static final int SEARCH_RADIUS_XZ = 24;
    private static final int SEARCH_RADIUS_Y = 6;
    private static final long SCAN_COOLDOWN_TICKS = 60L;
    private static final double SLEEP_TRIGGER_DIST_SQR = 6.25; // 2.5 blocks
    private static final double PILLOW_SIDE_OFFSET = 0.45;
    private static final double PILLOW_BACK_OFFSET = 0.15;
    private static final double SLEEP_HEIGHT_OFFSET = 0.6875;

    /** Tracks active married sleeper UUIDs per DoubleBed HEAD position for dual occupancy. */
    private static final Map<BlockPos, Set<UUID>> ACTIVE_SLEEPERS = new ConcurrentHashMap<>();
    /** Throttles nearby bed scans per villager UUID so large villages stay lag-free. */
    private static final Map<UUID, Long> NEXT_SCAN_TICK = new ConcurrentHashMap<>();

    public DoubleBedBlock(DyeColor color, Properties properties) {
        super(color, properties);
    }

    @Override
    protected VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
        return DOUBLE_SHAPE;
    }

    @Override
    protected InteractionResult useWithoutItem(BlockState state, Level level, BlockPos pos,
                                               Player player, BlockHitResult hitResult) {
        if (level.isClientSide()) {
            return InteractionResult.SUCCESS;
        }
        if (player instanceof ServerPlayer serverPlayer && level instanceof ServerLevel serverLevel) {
            BlockPos headPos = getHeadPos(serverLevel, pos);
            String ownerNote = "";
            if (headPos != null) {
                List<Villager> nearby = serverLevel.getEntitiesOfClass(
                        Villager.class,
                        new AABB(headPos).inflate(24.0, 8.0, 24.0),
                        v -> headPos.equals(RelationshipComponent.get(v).getProvisionalDoubleBedPos())
                );
                if (!nearby.isEmpty()) {
                    Villager owner = nearby.getFirst();
                    String name = owner.hasCustomName() && owner.getCustomName() != null
                            ? owner.getCustomName().getString()
                            : "Villager " + owner.getStringUUID().substring(0, 4);
                    ownerNote = " (Claimed by " + name + "'s couple)";
                }
            }
            serverPlayer.sendOverlayMessage(Component.literal(
                    "Double Beds are reserved for married villager couples." + ownerNote
            ));
        }
        return InteractionResult.SUCCESS;
    }

    public static void evictSleeper(UUID uuid) {
        if (uuid == null) {
            return;
        }
        NEXT_SCAN_TICK.remove(uuid);
        ACTIVE_SLEEPERS.entrySet().removeIf(entry -> {
            entry.getValue().remove(uuid);
            return entry.getValue().isEmpty();
        });
    }

    public static void clearAll() {
        ACTIVE_SLEEPERS.clear();
        NEXT_SCAN_TICK.clear();
    }

    /**
     * Checks whether the villager is an adult in a confirmed MARRIED relationship.
     */
    public static boolean isMarriedCoupleMember(Villager villager) {
        if (villager == null || villager.isBaby()) {
            return false;
        }
        RelationshipComponent rc = RelationshipComponent.get(villager);
        return rc.getState() == RelationshipState.MARRIED && rc.getSpouseUuid() != null;
    }

    /**
     * Checks whether two villagers are mutually married spouses eligible to share a DoubleBedBlock.
     */
    public static boolean isMarriedPair(Villager a, Villager b) {
        if (a == null || b == null || a.isBaby() || b.isBaby() || a.getUUID().equals(b.getUUID())) {
            return false;
        }
        RelationshipComponent ca = RelationshipComponent.get(a);
        RelationshipComponent cb = RelationshipComponent.get(b);
        return ca.getState() == RelationshipState.MARRIED
                && cb.getState() == RelationshipState.MARRIED
                && b.getUUID().equals(ca.getSpouseUuid())
                && a.getUUID().equals(cb.getSpouseUuid());
    }

    /**
     * Checks whether two villagers may share this DoubleBedBlock simultaneously (Sec. 8.1).
     */
    public boolean canSleepTwo(Villager a, Villager b) {
        return isMarriedPair(a, b);
    }

    /**
     * Provisional claim helper ensuring only the owning villager or their confirmed spouse shares a home.
     */
    public static boolean canClaimHome(Villager claimant, Villager currentOwner) {
        if (!isMarriedCoupleMember(claimant)) {
            return false;
        }
        if (currentOwner == null) {
            return true;
        }
        if (currentOwner.getUUID().equals(claimant.getUUID())) {
            return true;
        }
        return isMarriedPair(claimant, currentOwner);
    }

    /**
     * Resolves any half of a DoubleBedBlock (HEAD or FOOT) to its canonical HEAD BlockPos.
     */
    public static BlockPos getHeadPos(Level level, BlockPos pos) {
        if (level == null || pos == null || !level.isLoaded(pos)) {
            return null;
        }
        BlockState state = level.getBlockState(pos);
        if (!(state.getBlock() instanceof DoubleBedBlock)) {
            return null;
        }
        if (state.getValue(BedBlock.PART) == BedPart.HEAD) {
            return pos;
        }
        BlockPos other = pos.relative(BedBlock.getConnectedDirection(state));
        if (level.isLoaded(other) && level.getBlockState(other).getBlock() instanceof DoubleBedBlock) {
            return other;
        }
        return null;
    }

    /**
     * Returns true if the given villager (confirmed married spouse) is permitted to sleep at pos.
     */
    public static boolean canVillagerSleepAt(ServerLevel level, BlockPos pos, Villager villager) {
        if (!isMarriedCoupleMember(villager)) {
            return false;
        }
        BlockPos headPos = getHeadPos(level, pos);
        if (headPos == null) {
            return false;
        }
        RelationshipComponent rc = RelationshipComponent.get(villager);
        UUID spouseUuid = rc.getSpouseUuid();

        Set<UUID> sleepers = ACTIVE_SLEEPERS.get(headPos);
        if (sleepers != null) {
            for (UUID sleeperId : sleepers) {
                if (!sleeperId.equals(villager.getUUID()) && !sleeperId.equals(spouseUuid)) {
                    return false;
                }
            }
        }

        List<Villager> nearby = level.getEntitiesOfClass(
                Villager.class,
                new AABB(headPos).inflate(SEARCH_RADIUS_XZ, SEARCH_RADIUS_Y + 2, SEARCH_RADIUS_XZ),
                v -> !v.getUUID().equals(villager.getUUID())
        );
        for (Villager other : nearby) {
            BlockPos otherBed = RelationshipComponent.get(other).getProvisionalDoubleBedPos();
            if (headPos.equals(otherBed) && !canClaimHome(villager, other)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Provisionally claims this DoubleBedBlock HEAD for a confirmed married villager and their spouse
     * so both share the same home POI cleanly without blocking each other. Single villagers are rejected.
     */
    public static boolean tryProvisionalClaim(ServerLevel level, BlockPos bedPos, Villager claimant) {
        if (!isMarriedCoupleMember(claimant)) {
            return false;
        }
        BlockPos headPos = getHeadPos(level, bedPos);
        if (headPos == null) {
            return false;
        }
        if (!canVillagerSleepAt(level, headPos, claimant)) {
            return false;
        }

        RelationshipComponent rc = RelationshipComponent.get(claimant);
        rc.setProvisionalDoubleBedPos(headPos);
        claimant.getBrain().setMemory(MemoryModuleType.HOME, GlobalPos.of(level.dimension(), headPos));

        UUID spouseUuid = rc.getSpouseUuid();
        if (spouseUuid != null && level.getEntity(spouseUuid) instanceof Villager spouse && isMarriedPair(claimant, spouse)) {
            RelationshipComponent sc = RelationshipComponent.get(spouse);
            sc.setProvisionalDoubleBedPos(headPos);
            spouse.getBrain().setMemory(MemoryModuleType.HOME, GlobalPos.of(level.dimension(), headPos));
        }
        return true;
    }

    /**
     * Releases a villager's DoubleBed claim and wakes them if currently sleeping on one (e.g., divorce/widowhood).
     */
    public static void releaseVillagerBed(ServerLevel level, Villager villager) {
        RelationshipComponent rc = RelationshipComponent.get(villager);
        BlockPos bedPos = rc.getProvisionalDoubleBedPos();
        rc.setProvisionalDoubleBedPos(null);

        if (villager.isSleeping() && villager.getSleepingPos().isPresent()) {
            BlockPos sleepPos = villager.getSleepingPos().get();
            if (level.isLoaded(sleepPos) && level.getBlockState(sleepPos).getBlock() instanceof DoubleBedBlock) {
                BlockPos headPos = getHeadPos(level, sleepPos);
                villager.stopSleeping();
                if (headPos != null) {
                    removeActiveSleeper(level, headPos, villager.getUUID());
                }
            }
        }
        if (bedPos != null) {
            removeActiveSleeper(level, bedPos, villager.getUUID());
            var homeMem = villager.getBrain().getMemory(MemoryModuleType.HOME);
            if (homeMem.isPresent() && bedPos.equals(homeMem.get().pos())) {
                villager.getBrain().eraseMemory(MemoryModuleType.HOME);
            }
        }
        if (villager instanceof VillagerRelationsAccess access && access.vr$isDoubleBedOccupant()) {
            access.vr$setDoubleBedOccupant(false);
        }
    }

    public static boolean isBedtime(ServerLevel level) {
        if (level.isThundering()) {
            return true;
        }
        long timeOfDay = Math.floorMod(level.getOverworldClockTime(), 24000L);
        return timeOfDay >= 12541L && timeOfDay <= 23459L;
    }

    /**
     * Scans nearby loaded blocks for the nearest DoubleBedBlock HEAD available to the married villager.
     */
    public static BlockPos findAvailableDoubleBedHead(ServerLevel level, BlockPos center, Villager villager) {
        if (!isMarriedCoupleMember(villager)) {
            return null;
        }
        BlockPos best = null;
        double bestDist = Double.MAX_VALUE;
        BlockPos min = center.offset(-SEARCH_RADIUS_XZ, -SEARCH_RADIUS_Y, -SEARCH_RADIUS_XZ);
        BlockPos max = center.offset(SEARCH_RADIUS_XZ, SEARCH_RADIUS_Y, SEARCH_RADIUS_XZ);
        for (BlockPos p : BlockPos.betweenClosed(min, max)) {
            if (!level.isLoaded(p)) {
                continue;
            }
            BlockState state = level.getBlockState(p);
            if (state.getBlock() instanceof DoubleBedBlock && state.getValue(BedBlock.PART) == BedPart.HEAD) {
                BlockPos immutable = p.immutable();
                double d = immutable.distSqr(center);
                if (d < bestDist && canVillagerSleepAt(level, immutable, villager)) {
                    bestDist = d;
                    best = immutable;
                }
            }
        }
        return best;
    }

    /**
     * Server-side AI driver called from VillagerEntityMixin.
     * - Blocks non-married villagers from claiming or sleeping on any DoubleBedBlock.
     * - Guides married couples to their shared DoubleBedBlock HEAD at bedtime, puts both
     *   spouses to sleep side-by-side on separate pillows, and wakes them in the morning.
     */
    public static void tickCoupleBedAI(ServerLevel level, Villager villager) {
        RelationshipComponent rc = RelationshipComponent.get(villager);
        boolean married = isMarriedCoupleMember(villager);

        // Enforce couple-only rule immediately if a non-married villager is sleeping or holding a double bed
        if (!married) {
            boolean wasClaimed = rc.getProvisionalDoubleBedPos() != null;
            boolean sleepingOnDouble = false;
            if (villager.isSleeping() && villager.getSleepingPos().isPresent()) {
                BlockPos sleepPos = villager.getSleepingPos().get();
                sleepingOnDouble = level.isLoaded(sleepPos)
                        && level.getBlockState(sleepPos).getBlock() instanceof DoubleBedBlock;
            }
            boolean homeIsDouble = false;
            if (villager.tickCount % 20 == 0) {
                var homeMem = villager.getBrain().getMemory(MemoryModuleType.HOME);
                if (homeMem.isPresent()) {
                    BlockPos homePos = homeMem.get().pos();
                    homeIsDouble = level.isLoaded(homePos)
                            && level.getBlockState(homePos).getBlock() instanceof DoubleBedBlock;
                    if (homeIsDouble) {
                        villager.getBrain().eraseMemory(MemoryModuleType.HOME);
                    }
                }
            }
            if (wasClaimed || sleepingOnDouble) {
                releaseVillagerBed(level, villager);
            } else if (homeIsDouble) {
                setDoubleBedOccupantFlag(villager, false);
            }
            return;
        }

        // Validate existing claim (clear if the bed block was broken)
        BlockPos headPos = rc.getProvisionalDoubleBedPos();
        if (headPos != null && level.isLoaded(headPos)) {
            BlockPos resolved = getHeadPos(level, headPos);
            if (resolved == null) {
                releaseVillagerBed(level, villager);
                headPos = null;
            } else {
                headPos = resolved;
                rc.setProvisionalDoubleBedPos(headPos);
            }
        }

        boolean sleepingOnDouble = false;
        BlockPos currentSleepHead = null;
        if (villager.isSleeping() && villager.getSleepingPos().isPresent()) {
            BlockPos sleepPos = villager.getSleepingPos().get();
            if (level.isLoaded(sleepPos) && level.getBlockState(sleepPos).getBlock() instanceof DoubleBedBlock) {
                currentSleepHead = getHeadPos(level, sleepPos);
                sleepingOnDouble = currentSleepHead != null;
                if (sleepingOnDouble && villager.tickCount % 20 == 0
                        && !canVillagerSleepAt(level, currentSleepHead, villager)) {
                    villager.stopSleeping();
                    removeActiveSleeper(level, currentSleepHead, villager.getUUID());
                    sleepingOnDouble = false;
                    currentSleepHead = null;
                }
            }
        }

        boolean bedtime = isBedtime(level);

        // Wake up cleanly in the morning
        if (!bedtime) {
            if (sleepingOnDouble) {
                villager.stopSleeping();
                removeActiveSleeper(level, currentSleepHead, villager.getUUID());
            } else {
                evictSleeper(villager.getUUID());
            }
            setDoubleBedOccupantFlag(villager, false);
            return;
        }

        // Keep spouse positioned cleanly on their assigned pillow while sleeping
        if (sleepingOnDouble) {
            addActiveSleeper(level, currentSleepHead, villager.getUUID());
            if (villager.tickCount % 40 == 0) {
                tryProvisionalClaim(level, currentSleepHead, villager);
            }
            alignSpouseOnPillow(level, currentSleepHead, villager, rc.getSpouseUuid());
            setDoubleBedOccupantFlag(villager, true);
            return;
        }

        // Throttled search for an available DoubleBedBlock HEAD if not yet claimed
        long now = level.getGameTime();
        if (headPos == null) {
            long nextScan = NEXT_SCAN_TICK.getOrDefault(villager.getUUID(), 0L);
            if (now >= nextScan) {
                NEXT_SCAN_TICK.put(villager.getUUID(), now + SCAN_COOLDOWN_TICKS);
                headPos = findAvailableDoubleBedHead(level, villager.blockPosition(), villager);
                if (headPos != null) {
                    tryProvisionalClaim(level, headPos, villager);
                }
            }
        } else if (villager.tickCount % 20 == 0 && !tryProvisionalClaim(level, headPos, villager)) {
            releaseVillagerBed(level, villager);
            headPos = null;
        }

        if (headPos == null || !level.isLoaded(headPos)) {
            setDoubleBedOccupantFlag(villager, false);
            return;
        }

        // Navigate toward the DoubleBedBlock HEAD; once close, go to sleep side-by-side!
        Vec3 targetCenter = Vec3.atCenterOf(headPos);
        double distSqr = villager.distanceToSqr(targetCenter);
        if (distSqr > SLEEP_TRIGGER_DIST_SQR) {
            if (villager.tickCount % 20 == 0 || villager.getNavigation().isDone()) {
                villager.getNavigation().moveTo(targetCenter.x, targetCenter.y, targetCenter.z, 0.6);
            }
            setDoubleBedOccupantFlag(villager, false);
            return;
        }

        // Final ownership check before sleeping (both spouses are allowed simultaneously!)
        if (!tryProvisionalClaim(level, headPos, villager)) {
            releaseVillagerBed(level, villager);
            setDoubleBedOccupantFlag(villager, false);
            return;
        }
        if (villager.isSleeping()) {
            villager.stopSleeping();
        }
        villager.getNavigation().stop();
        villager.startSleeping(headPos);
        if (villager.isSleeping()) {
            addActiveSleeper(level, headPos, villager.getUUID());
            alignSpouseOnPillow(level, headPos, villager, rc.getSpouseUuid());
            setDoubleBedOccupantFlag(villager, true);
        }
    }

    private static void alignSpouseOnPillow(ServerLevel level, BlockPos headPos, Villager villager, UUID spouseUuid) {
        if (!level.isLoaded(headPos)) {
            return;
        }
        BlockState state = level.getBlockState(headPos);
        if (!(state.getBlock() instanceof DoubleBedBlock)) {
            return;
        }
        Direction facing = state.getValue(BedBlock.FACING);
        Direction right = facing.getClockWise();
        double sideSign = (spouseUuid != null && villager.getUUID().compareTo(spouseUuid) < 0)
                ? -PILLOW_SIDE_OFFSET
                : PILLOW_SIDE_OFFSET;
        double targetX = headPos.getX() + 0.5 + right.getStepX() * sideSign + facing.getStepX() * PILLOW_BACK_OFFSET;
        double targetY = headPos.getY() + SLEEP_HEIGHT_OFFSET;
        double targetZ = headPos.getZ() + 0.5 + right.getStepZ() * sideSign + facing.getStepZ() * PILLOW_BACK_OFFSET;

        double dx = villager.getX() - targetX;
        double dy = villager.getY() - targetY;
        double dz = villager.getZ() - targetZ;
        if (dx * dx + dy * dy + dz * dz > 0.0064) {
            villager.setPos(targetX, targetY, targetZ);
        }
    }

    private static void addActiveSleeper(ServerLevel level, BlockPos headPos, UUID uuid) {
        Set<UUID> set = ACTIVE_SLEEPERS.computeIfAbsent(headPos.immutable(), k -> ConcurrentHashMap.newKeySet());
        set.add(uuid);
        setBedOccupied(level, headPos, true);
    }

    private static void removeActiveSleeper(ServerLevel level, BlockPos headPos, UUID uuid) {
        Set<UUID> set = ACTIVE_SLEEPERS.get(headPos);
        if (set != null) {
            set.remove(uuid);
            if (set.isEmpty()) {
                ACTIVE_SLEEPERS.remove(headPos);
                setBedOccupied(level, headPos, false);
            }
        } else {
            setBedOccupied(level, headPos, false);
        }
    }

    private static void setBedOccupied(ServerLevel level, BlockPos headPos, boolean occupied) {
        if (!level.isLoaded(headPos)) {
            return;
        }
        BlockState headState = level.getBlockState(headPos);
        if (headState.getBlock() instanceof DoubleBedBlock && headState.getValue(BedBlock.OCCUPIED) != occupied) {
            level.setBlock(headPos, headState.setValue(BedBlock.OCCUPIED, occupied), Block.UPDATE_ALL);
        }
        if (headState.getBlock() instanceof DoubleBedBlock) {
            BlockPos footPos = headPos.relative(BedBlock.getConnectedDirection(headState));
            if (level.isLoaded(footPos)) {
                BlockState footState = level.getBlockState(footPos);
                if (footState.getBlock() instanceof DoubleBedBlock && footState.getValue(BedBlock.OCCUPIED) != occupied) {
                    level.setBlock(footPos, footState.setValue(BedBlock.OCCUPIED, occupied), Block.UPDATE_ALL);
                }
            }
        }
    }

    private static void setDoubleBedOccupantFlag(Villager villager, boolean value) {
        if (villager instanceof VillagerRelationsAccess access && access.vr$isDoubleBedOccupant() != value) {
            access.vr$setDoubleBedOccupant(value);
        }
    }
}
