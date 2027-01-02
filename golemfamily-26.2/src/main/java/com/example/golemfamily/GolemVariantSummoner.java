package com.example.golemfamily;

import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.UUID;

/**
 * Multiblock summoner for all 11 ore × 4 size Iron Golem variants.
 * Checks placed Carved Pumpkins at end-of-tick in largest-to-smallest order
 * (LARGE 3x3 -> BIG twin-leg T -> REGULAR vanilla T -> SMALL 1x2 pillar).
 * Leaves Iron + REGULAR untouched so vanilla CarvedPumpkinBlock handles it cleanly.
 */
public final class GolemVariantSummoner {
    private static final Deque<PendingCheck> PENDING = new ArrayDeque<>();

    private record PendingCheck(ResourceKey<Level> dimension, BlockPos pumpkinPos, UUID playerId) {}
    private record MatchResult(GolemSize size, GolemOre ore, int axisX, int axisZ, List<BlockPos> bodyBlocks, int bottomY, GolemLifeStage lifeStage) {}

    private GolemVariantSummoner() {}

    public static void register() {
        UseBlockCallback.EVENT.register((player, world, hand, hitResult) -> {
            if (world.isClientSide() || !(player instanceof ServerPlayer serverPlayer)) {
                return InteractionResult.PASS;
            }
            ItemStack stack = player.getItemInHand(hand);
            if (!stack.is(Items.CARVED_PUMPKIN)) {
                return InteractionResult.PASS;
            }
            BlockPos hitPos = hitResult.getBlockPos();
            Direction face = hitResult.getDirection();
            BlockPos placedPos = hitPos.relative(face);
            PENDING.addLast(new PendingCheck(world.dimension(), placedPos.immutable(), serverPlayer.getUUID()));
            if (world.getBlockState(hitPos).canBeReplaced()) {
                PENDING.addLast(new PendingCheck(world.dimension(), hitPos.immutable(), serverPlayer.getUUID()));
            }
            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(GolemVariantSummoner::processPending);
    }

    private static void processPending(MinecraftServer server) {
        if (PENDING.isEmpty()) return;
        int count = PENDING.size();
        for (int i = 0; i < count; i++) {
            PendingCheck check = PENDING.pollFirst();
            if (check == null) continue;
            ServerLevel level = server.getLevel(check.dimension());
            if (level == null || !level.isLoaded(check.pumpkinPos())) continue;
            if (!level.getBlockState(check.pumpkinPos()).is(Blocks.CARVED_PUMPKIN)) continue;
            ServerPlayer player = server.getPlayerList().getPlayer(check.playerId());
            trySummonAt(level, check.pumpkinPos(), player);
        }
    }

    public static boolean trySummonAt(ServerLevel level, BlockPos headPos, ServerPlayer player) {
        MatchResult match = findLargestMatch(level, headPos);
        if (match == null) return false;

        // Yield vanilla Iron + Regular T-shape to Minecraft's built-in CarvedPumpkinBlock handler.
        if (match.ore() == GolemOre.IRON && match.size() == GolemSize.REGULAR) {
            return false;
        }

        // Open-air clearance check for Big and Large golems before destroying player blocks.
        if ((match.size() == GolemSize.BIG || match.size() == GolemSize.LARGE) && !hasClearance(level, headPos, match)) {
            if (player != null) {
                player.sendOverlayMessage(Component.literal(
                        "Not enough open space to summon a " + match.size().displayName + " " + match.ore().displayName + " Golem — clear space above or in front."
                ));
            }
            return false;
        }

        // Destroy pattern blocks + carved pumpkin with break effects.
        level.levelEvent(2001, headPos, Block.getId(level.getBlockState(headPos)));
        level.setBlock(headPos, Blocks.AIR.defaultBlockState(), Block.UPDATE_ALL);
        for (BlockPos bp : match.bodyBlocks()) {
            BlockState oldState = level.getBlockState(bp);
            level.levelEvent(2001, bp, Block.getId(oldState));
            level.setBlock(bp, Blocks.AIR.defaultBlockState(), Block.UPDATE_ALL);
        }

        IronGolem golem = EntityTypes.IRON_GOLEM.create(level, EntitySpawnReason.MOB_SUMMONED);
        if (golem == null) return false;

        double spawnX = headPos.getX() + 0.5;
        double spawnY = match.bottomY() + 0.05;
        double spawnZ = headPos.getZ() + 0.5;
        float yaw = player != null ? player.getYRot() + 180.0f : 0.0f;
        golem.snapTo(spawnX, spawnY, spawnZ, yaw, 0.0f);
        golem.setPlayerCreated(true);

        IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
        GolemGender rolledGender = level.getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                ? GolemGender.FEMALE
                : GolemGender.MALE;
        access.golemfamily$setGender(rolledGender);
        access.golemfamily$setOre(match.ore());
        access.golemfamily$setSize(match.size());
        access.golemfamily$setLifeStage(match.lifeStage());
        if (match.lifeStage() == GolemLifeStage.BABY) {
            access.golemfamily$setAgeTicks(0);
        }
        golem.setHealth(golem.getMaxHealth());

        level.addFreshEntity(golem);
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, spawnX, spawnY + 1.2 * match.size().renderScale, spawnZ, 12, 0.45, 0.55, 0.45, 0.05);
        level.sendParticles(ParticleTypes.ENCHANT, spawnX, spawnY + 1.4 * match.size().renderScale, spawnZ, 10, 0.4, 0.4, 0.4, 0.08);
        golem.playSound(SoundEvents.ANVIL_USE, 0.75f, match.lifeStage() == GolemLifeStage.BABY ? 1.55f : (match.size() == GolemSize.LARGE ? 0.75f : (match.size() == GolemSize.SMALL ? 1.35f : 1.0f)));

        if (player != null) {
            String label = match.lifeStage() == GolemLifeStage.BABY
                    ? "Baby " + match.ore().displayName + " Golem"
                    : match.size().displayName + " " + match.ore().displayName + " Golem";
            player.sendOverlayMessage(Component.literal(
                    "Summoned a " + label + " (" + rolledGender.name() + ")!"
            ));
        }
        return true;
    }

    private static MatchResult findLargestMatch(ServerLevel level, BlockPos headPos) {
        int[][] axes = { { 1, 0 }, { 0, 1 } };
        // Check strictly largest -> smallest so a 3x3 wall never misfires as a T-shape or pillar.
        for (int[] axis : axes) {
            MatchResult large = matchLarge(level, headPos, axis[0], axis[1]);
            if (large != null) return large;
        }
        for (int[] axis : axes) {
            MatchResult big = matchBig(level, headPos, axis[0], axis[1]);
            if (big != null) return big;
        }
        for (int[] axis : axes) {
            MatchResult regular = matchRegular(level, headPos, axis[0], axis[1]);
            if (regular != null) return regular;
        }
        MatchResult small = matchSmall(level, headPos);
        if (small != null) return small;
        return matchBaby(level, headPos);
    }

    // LARGE (9 blocks): solid 3x3 ore wall under the carved pumpkin.
    private static MatchResult matchLarge(ServerLevel level, BlockPos headPos, int ax, int az) {
        BlockPos core = headPos.below();
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(core).getBlock());
        if (ore == null) return null;
        List<BlockPos> blocks = new ArrayList<>(9);
        for (int dy = 1; dy <= 3; dy++) {
            for (int d = -1; d <= 1; d++) {
                BlockPos pos = headPos.offset(ax * d, -dy, az * d);
                if (level.getBlockState(pos).getBlock() != ore.getSourceBlock()) return null;
                blocks.add(pos);
            }
        }
        return new MatchResult(GolemSize.LARGE, ore, ax, az, blocks, headPos.getY() - 3, GolemLifeStage.ADULT);
    }

    // BIG (6 blocks): reinforced twin-leg T — [O][O][O], [ ][O][ ], [O][ ][O].
    private static MatchResult matchBig(ServerLevel level, BlockPos headPos, int ax, int az) {
        BlockPos core = headPos.below();
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(core).getBlock());
        if (ore == null) return null;
        int[][] offsets = {
                { -1, -1 }, { 0, -1 }, { 1, -1 },
                { 0, -2 },
                { -1, -3 }, { 1, -3 }
        };
        List<BlockPos> blocks = new ArrayList<>(6);
        for (int[] o : offsets) {
            BlockPos pos = headPos.offset(ax * o[0], o[1], az * o[0]);
            if (level.getBlockState(pos).getBlock() != ore.sourceBlock) return null;
            blocks.add(pos);
        }
        return new MatchResult(GolemSize.BIG, ore, ax, az, blocks, headPos.getY() - 3, GolemLifeStage.ADULT);
    }

    // REGULAR (4 blocks): classic T-shape — [O][O][O], [ ][O][ ].
    private static MatchResult matchRegular(ServerLevel level, BlockPos headPos, int ax, int az) {
        BlockPos core = headPos.below();
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(core).getBlock());
        if (ore == null) return null;
        int[][] offsets = {
                { -1, -1 }, { 0, -1 }, { 1, -1 },
                { 0, -2 }
        };
        List<BlockPos> blocks = new ArrayList<>(4);
        for (int[] o : offsets) {
            BlockPos pos = headPos.offset(ax * o[0], o[1], az * o[0]);
            if (level.getBlockState(pos).getBlock() != ore.sourceBlock) return null;
            blocks.add(pos);
        }
        return new MatchResult(GolemSize.REGULAR, ore, ax, az, blocks, headPos.getY() - 2, GolemLifeStage.ADULT);
    }

    // SMALL (2 blocks): 1x2 ore pillar under the carved pumpkin.
    private static MatchResult matchSmall(ServerLevel level, BlockPos headPos) {
        BlockPos p1 = headPos.below(1);
        BlockPos p2 = headPos.below(2);
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(p1).getBlock());
        if (ore == null) return null;
        if (level.getBlockState(p2).getBlock() != ore.sourceBlock) return null;
        return new MatchResult(GolemSize.SMALL, ore, 1, 0, List.of(p1, p2), headPos.getY() - 2, GolemLifeStage.ADULT);
    }

    // BABY (1 block): single ore block under a carved pumpkin spawns a Baby Ore Golem.
    private static MatchResult matchBaby(ServerLevel level, BlockPos headPos) {
        BlockPos p1 = headPos.below(1);
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(p1).getBlock());
        if (ore == null) return null;
        return new MatchResult(GolemSize.REGULAR, ore, 1, 0, List.of(p1), headPos.getY() - 1, GolemLifeStage.BABY);
    }

    private static boolean hasClearance(ServerLevel level, BlockPos headPos, MatchResult match) {
        int heightAboveBase = match.size() == GolemSize.LARGE ? 4 : 3;
        // Require headroom above the pumpkin itself so tall golems never suffocate immediately.
        for (int y = headPos.getY() + 1; y <= match.bottomY() + heightAboveBase; y++) {
            BlockPos check = new BlockPos(headPos.getX(), y, headPos.getZ());
            if (!level.getBlockState(check).getCollisionShape(level, check).isEmpty()) {
                return false;
            }
        }
        // Require at least one perpendicular side open (allows building flush against a wall).
        int nx = -match.axisZ();
        int nz = match.axisX();
        return isSideClear(level, headPos, match, nx, nz) || isSideClear(level, headPos, match, -nx, -nz);
    }

    private static boolean isSideClear(ServerLevel level, BlockPos headPos, MatchResult match, int nx, int nz) {
        int halfSpan = match.size() == GolemSize.LARGE ? 1 : 0;
        for (int y = match.bottomY(); y <= headPos.getY(); y++) {
            for (int d = -halfSpan; d <= halfSpan; d++) {
                BlockPos check = new BlockPos(headPos.getX() + match.axisX() * d + nx, y, headPos.getZ() + match.axisZ() * d + nz);
                if (!level.getBlockState(check).getCollisionShape(level, check).isEmpty()) {
                    return false;
                }
            }
        }
        return true;
    }
}
