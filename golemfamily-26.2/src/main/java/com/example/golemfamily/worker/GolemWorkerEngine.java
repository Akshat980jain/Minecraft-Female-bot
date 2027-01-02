package com.example.golemfamily.worker;

import com.example.golemfamily.data.GolemJobRole;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.NonNullList;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.ChestBlock;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.ChestBlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.ChestType;

import java.util.UUID;

/**
 * Physically animated worker AI engine for Hauler, Road & Crater Mason, and Village Leveler golems.
 * Every edit walks the golem within reach, faces the target block, swings its arm, plays real
 * Minecraft sounds & particles, and places/breaks strictly 1 block per paced cycle (no instant pop-in).
 */
public final class GolemWorkerEngine {
    public static final int HAUL_IDLE = 0;
    public static final int HAUL_TO_SOURCE = 1;
    public static final int HAUL_LIFTING = 2;
    public static final int HAUL_TO_DEST = 3;
    public static final int HAUL_PLACING = 4;

    private static final int WORK_SWING_TICKS = 12; // ~0.6s per block so players watch every block go in!
    private static final double REACH_SQ = 22.0;    // ~4.7 blocks

    private GolemWorkerEngine() {}

    public static void tickWorker(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data, int ageTicks) {
        GolemJobRole role = data.golemfamily$getJobRole();
        if (role == GolemJobRole.GUARDIAN) return;

        // Subtle role indicator shimmer every 40 ticks
        if (ageTicks % 40 == 0) {
            emitRoleShimmer(level, golem, role, data.golemfamily$getHaulPhase() >= HAUL_TO_DEST);
        }

        switch (role) {
            case HAULER -> tickHauler(level, golem, data, ageTicks);
            case MASON -> tickMason(level, golem, data);
            case LEVELER -> tickLeveler(level, golem, data);
            default -> {}
        }
    }

    private static void emitRoleShimmer(ServerLevel level, IronGolem golem, GolemJobRole role, boolean carrying) {
        double x = golem.getX();
        double y = golem.getY() + (carrying ? 2.6 : 1.7);
        double z = golem.getZ();
        switch (role) {
            case HAULER -> level.sendParticles(carrying ? ParticleTypes.WAX_ON : ParticleTypes.SMOKE, x, y, z, carrying ? 3 : 1, 0.25, 0.15, 0.25, 0.01);
            case MASON -> level.sendParticles(ParticleTypes.HAPPY_VILLAGER, x, y, z, 1, 0.25, 0.15, 0.25, 0.01);
            case LEVELER -> level.sendParticles(ParticleTypes.ENCHANT, x, y, z, 2, 0.3, 0.15, 0.3, 0.02);
            default -> {}
        }
    }

    // =========================================================================
    // 1) HAULER GOLEM — Lossless Single & Double Chest Mover
    // =========================================================================
    private static void tickHauler(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data, int ageTicks) {
        int phase = data.golemfamily$getHaulPhase();
        if (phase == HAUL_IDLE) return;

        BlockPos src = data.golemfamily$getHaulSource();
        BlockPos dst = data.golemfamily$getHaulDest();
        if (src == null || dst == null) {
            data.golemfamily$clearHaulTask();
            return;
        }

        // Visual carried chest sparkle trail while walking with cargo
        if ((phase == HAUL_TO_DEST || phase == HAUL_PLACING) && ageTicks % 6 == 0) {
            level.sendParticles(ParticleTypes.WAX_ON, golem.getX(), golem.getY() + 2.45, golem.getZ(), 2, 0.2, 0.1, 0.2, 0.0);
        }

        if (phase == HAUL_TO_SOURCE) {
            if (!GolemWorkerTaskManager.isChestBlock(level.getBlockState(src))) {
                notifyOwner(level, data.golemfamily$getOwnerPlayer(), "Hauler: source chest is no longer there.");
                data.golemfamily$clearHaulTask();
                return;
            }
            if (golem.blockPosition().distSqr(src) > REACH_SQ) {
                golem.getNavigation().moveTo(src.getX() + 0.5, src.getY(), src.getZ() + 0.5, 1.05);
                return;
            }
            golem.getNavigation().stop();
            golem.getLookControl().setLookAt(src.getX() + 0.5, src.getY() + 0.5, src.getZ() + 0.5);
            golem.swing(InteractionHand.MAIN_HAND);
            data.golemfamily$setHaulPhase(HAUL_LIFTING);
            data.golemfamily$setWorkTimer(WORK_SWING_TICKS);
            return;
        }

        if (phase == HAUL_LIFTING) {
            int t = data.golemfamily$getWorkTimer() - 1;
            data.golemfamily$setWorkTimer(t);
            if (t > 0) return;

            if (!liftChestIntoCargo(level, golem, data, src)) {
                notifyOwner(level, data.golemfamily$getOwnerPlayer(), "Hauler: could not read chest safely — cancelled.");
                data.golemfamily$clearHaulTask();
                return;
            }
            level.playSound(null, src, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.9f, 0.8f);
            level.sendParticles(ParticleTypes.CLOUD, src.getX() + 0.5, src.getY() + 0.5, src.getZ() + 0.5, 10, 0.35, 0.3, 0.35, 0.03);
            data.golemfamily$setHaulPhase(HAUL_TO_DEST);
            notifyOwner(level, data.golemfamily$getOwnerPlayer(),
                    "Hauler lifted " + (data.golemfamily$isCargoDouble() ? "Double Chest" : "Single Chest") + " — moving to destination!");
            return;
        }

        if (phase == HAUL_TO_DEST) {
            if (golem.blockPosition().distSqr(dst) > REACH_SQ) {
                golem.getNavigation().moveTo(dst.getX() + 0.5, dst.getY(), dst.getZ() + 0.5, 1.0);
                return;
            }
            golem.getNavigation().stop();
            golem.getLookControl().setLookAt(dst.getX() + 0.5, dst.getY() + 0.5, dst.getZ() + 0.5);
            golem.swing(InteractionHand.MAIN_HAND);
            data.golemfamily$setHaulPhase(HAUL_PLACING);
            data.golemfamily$setWorkTimer(WORK_SWING_TICKS);
            return;
        }

        if (phase == HAUL_PLACING) {
            int t = data.golemfamily$getWorkTimer() - 1;
            data.golemfamily$setWorkTimer(t);
            if (t > 0) return;

            boolean isDouble = data.golemfamily$isCargoDouble();
            Direction facing = data.golemfamily$getCargoFacing();
            GolemWorkerTaskManager.ChestSpot spot = GolemWorkerTaskManager.findSafeChestSpot(level, dst, isDouble, facing);
            if (spot == null) {
                // Emergency safety: drop everything cleanly at golem feet instead of ever losing items!
                dropCargoAt(level, golem.blockPosition(), data);
                notifyOwner(level, data.golemfamily$getOwnerPlayer(),
                        "Hauler: destination area completely full — safely dropped chest contents beside the golem.");
                data.golemfamily$clearHaulTask();
                return;
            }

            placeCargoAtSpot(level, data, spot);
            level.playSound(null, spot.primaryPos(), SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 1.0f, 1.05f);
            level.sendParticles(ParticleTypes.HAPPY_VILLAGER, spot.primaryPos().getX() + 0.5, spot.primaryPos().getY() + 0.8, spot.primaryPos().getZ() + 0.5, 10, 0.35, 0.25, 0.35, 0.04);
            String msg = "Hauler placed " + (isDouble ? "Double Chest" : "Single Chest")
                    + " at (" + spot.primaryPos().getX() + ", " + spot.primaryPos().getY() + ", " + spot.primaryPos().getZ() + ")"
                    + (spot.usedFallback() ? " (nearest open spot)." : "!");
            notifyOwner(level, data.golemfamily$getOwnerPlayer(), msg);
            data.golemfamily$clearHaulTask();
        }
    }

    private static boolean liftChestIntoCargo(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data, BlockPos primary) {
        BlockState primaryState = level.getBlockState(primary);
        if (!GolemWorkerTaskManager.isChestBlock(primaryState)) return false;

        BlockEntity be1 = level.getBlockEntity(primary);
        if (!(be1 instanceof ChestBlockEntity chest1)) return false;

        boolean trapped = primaryState.is(Blocks.TRAPPED_CHEST);
        Direction facing = primaryState.hasProperty(ChestBlock.FACING) ? primaryState.getValue(ChestBlock.FACING) : Direction.NORTH;
        BlockPos partner = GolemWorkerTaskManager.getDoubleChestPartner(level, primary);
        boolean isDouble = partner != null;

        NonNullList<ItemStack> cargo = data.golemfamily$getCargoItems();
        for (int i = 0; i < cargo.size(); i++) cargo.set(i, ItemStack.EMPTY);

        if (isDouble && level.getBlockEntity(partner) instanceof ChestBlockEntity chest2) {
            ChestType t1 = primaryState.getValue(ChestBlock.TYPE);
            ChestBlockEntity leftChest = t1 == ChestType.LEFT ? chest1 : chest2;
            ChestBlockEntity rightChest = t1 == ChestType.LEFT ? chest2 : chest1;

            for (int i = 0; i < 27; i++) {
                cargo.set(i, leftChest.getItem(i).copy());
                cargo.set(27 + i, rightChest.getItem(i).copy());
            }
            leftChest.clearContent();
            rightChest.clearContent();
            level.removeBlockEntity(primary);
            level.removeBlockEntity(partner);
            level.setBlock(primary, Blocks.AIR.defaultBlockState(), 3);
            level.setBlock(partner, Blocks.AIR.defaultBlockState(), 3);
        } else {
            isDouble = false;
            for (int i = 0; i < 27; i++) {
                cargo.set(i, chest1.getItem(i).copy());
            }
            chest1.clearContent();
            level.removeBlockEntity(primary);
            level.setBlock(primary, Blocks.AIR.defaultBlockState(), 3);
        }

        data.golemfamily$setCargoMeta(isDouble, trapped, facing);
        return true;
    }

    private static void placeCargoAtSpot(ServerLevel level, IronGolemFamilyAccess data, GolemWorkerTaskManager.ChestSpot spot) {
        Block chestBlock = data.golemfamily$isCargoTrapped() ? Blocks.TRAPPED_CHEST : Blocks.CHEST;
        NonNullList<ItemStack> cargo = data.golemfamily$getCargoItems();

        if (spot.secondaryPos() != null) {
            BlockState leftState = chestBlock.defaultBlockState()
                    .setValue(ChestBlock.FACING, spot.facing())
                    .setValue(ChestBlock.TYPE, ChestType.LEFT);
            BlockState rightState = chestBlock.defaultBlockState()
                    .setValue(ChestBlock.FACING, spot.facing())
                    .setValue(ChestBlock.TYPE, ChestType.RIGHT);
            level.setBlock(spot.primaryPos(), leftState, 3);
            level.setBlock(spot.secondaryPos(), rightState, 3);

            if (level.getBlockEntity(spot.primaryPos()) instanceof ChestBlockEntity leftBe) {
                for (int i = 0; i < 27; i++) leftBe.setItem(i, cargo.get(i).copy());
                leftBe.setChanged();
            }
            if (level.getBlockEntity(spot.secondaryPos()) instanceof ChestBlockEntity rightBe) {
                for (int i = 0; i < 27; i++) rightBe.setItem(i, cargo.get(27 + i).copy());
                rightBe.setChanged();
            }
        } else {
            BlockState singleState = chestBlock.defaultBlockState()
                    .setValue(ChestBlock.FACING, spot.facing())
                    .setValue(ChestBlock.TYPE, ChestType.SINGLE);
            level.setBlock(spot.primaryPos(), singleState, 3);
            if (level.getBlockEntity(spot.primaryPos()) instanceof ChestBlockEntity be) {
                for (int i = 0; i < 27; i++) be.setItem(i, cargo.get(i).copy());
                be.setChanged();
            }
        }

        for (int i = 0; i < cargo.size(); i++) cargo.set(i, ItemStack.EMPTY);
    }

    /** Ensures zero item loss if a Hauler Golem dies while carrying a chest. */
    public static void dropCargoOnDeath(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data) {
        int phase = data.golemfamily$getHaulPhase();
        if (phase != HAUL_TO_DEST && phase != HAUL_PLACING) return;
        dropCargoAt(level, golem.blockPosition(), data);
    }

    private static void dropCargoAt(ServerLevel level, BlockPos pos, IronGolemFamilyAccess data) {
        NonNullList<ItemStack> cargo = data.golemfamily$getCargoItems();
        for (int i = 0; i < cargo.size(); i++) {
            ItemStack s = cargo.get(i);
            if (!s.isEmpty()) {
                level.addFreshEntity(new ItemEntity(level, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5, s.copy()));
                cargo.set(i, ItemStack.EMPTY);
            }
        }
        int chestCount = data.golemfamily$isCargoDouble() ? 2 : 1;
        ItemStack chestItem = new ItemStack(data.golemfamily$isCargoTrapped() ? Items.TRAPPED_CHEST : Items.CHEST, chestCount);
        level.addFreshEntity(new ItemEntity(level, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5, chestItem));
    }

    // =========================================================================
    // 2) ROAD & CRATER MASON GOLEM — Animated 1-Block Repair, Roads & Bridges
    // =========================================================================
    private static void tickMason(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data) {
        if (!data.golemfamily$isWorkerActive()) return;
        int timer = data.golemfamily$getWorkTimer();
        if (timer > 0) {
            data.golemfamily$setWorkTimer(timer - 1);
            return;
        }

        BlockPos target = null;
        BlockState placeState = null;

        // Priority A: explicit Road / Bridge route set by Command Baton or command
        BlockPos rStart = data.golemfamily$getRouteStart();
        BlockPos rEnd = data.golemfamily$getRouteEnd();
        if (rStart != null && rEnd != null) {
            BlockPos step = findNextRouteBlock(level, rStart, rEnd);
            if (step != null) {
                target = step;
                boolean bridging = GolemBlockSafety.isWaterOrGap(level, step.below());
                placeState = bridging ? Blocks.STONE_BRICKS.defaultBlockState() : Blocks.COBBLESTONE.defaultBlockState();
            } else {
                data.golemfamily$clearMasonRoute();
                notifyOwner(level, data.golemfamily$getOwnerPlayer(), "Mason finished road/bridge route!");
            }
        }

        // Priority B: scan nearby Creeper craters / potholes within 14 blocks
        if (target == null) {
            BlockPos center = data.golemfamily$getWorkAnchor() != null ? data.golemfamily$getWorkAnchor() : golem.blockPosition();
            int refY = data.golemfamily$getTargetY() != Integer.MIN_VALUE ? data.golemfamily$getTargetY() : center.getY();
            BlockPos hole = findNearestCraterBlock(level, center, refY, 14);
            if (hole != null) {
                target = hole;
                placeState = hole.getY() >= refY ? Blocks.GRASS_BLOCK.defaultBlockState() : Blocks.DIRT.defaultBlockState();
            }
        }

        if (target == null || placeState == null) {
            data.golemfamily$setWorkTimer(25);
            return;
        }

        if (golem.blockPosition().distSqr(target) > REACH_SQ) {
            golem.getNavigation().moveTo(target.getX() + 0.5, target.getY(), target.getZ() + 0.5, 1.0);
            return;
        }

        // Physical walk → face → swing → sound → dust → place 1 block!
        golem.getNavigation().stop();
        golem.getLookControl().setLookAt(target.getX() + 0.5, target.getY() + 0.5, target.getZ() + 0.5);
        golem.swing(InteractionHand.MAIN_HAND);
        if (!GolemBlockSafety.isProtectedBlock(level, target, level.getBlockState(target))) {
            level.setBlock(target, placeState, 3);
            boolean grass = placeState.is(Blocks.GRASS_BLOCK) || placeState.is(Blocks.DIRT);
            level.playSound(null, target, grass ? SoundEvents.GRASS_PLACE : SoundEvents.STONE_PLACE, SoundSource.BLOCKS, 0.85f, 1.0f + (level.getRandom().nextFloat() - 0.5f) * 0.15f);
            level.sendParticles(ParticleTypes.CLOUD, target.getX() + 0.5, target.getY() + 0.9, target.getZ() + 0.5, 4, 0.25, 0.15, 0.25, 0.01);
        }
        data.golemfamily$setWorkTimer(WORK_SWING_TICKS);
    }

    private static BlockPos findNextRouteBlock(ServerLevel level, BlockPos start, BlockPos end) {
        int steps = Math.max(Math.abs(end.getX() - start.getX()), Math.abs(end.getZ() - start.getZ()));
        if (steps <= 0) return null;
        int y = Math.min(start.getY(), end.getY());
        for (int i = 0; i <= steps; i++) {
            double t = i / (double) steps;
            int bx = (int) Math.round(start.getX() + (end.getX() - start.getX()) * t);
            int bz = (int) Math.round(start.getZ() + (end.getZ() - start.getZ()) * t);
            BlockPos p = new BlockPos(bx, y, bz);
            BlockState s = level.getBlockState(p);
            if (GolemBlockSafety.isProtectedBlock(level, p, s)) continue;
            if (!s.is(Blocks.COBBLESTONE) && !s.is(Blocks.STONE_BRICKS)) {
                return p;
            }
        }
        return null;
    }

    private static BlockPos findNearestCraterBlock(ServerLevel level, BlockPos center, int refY, int radius) {
        BlockPos best = null;
        double bestDist = Double.MAX_VALUE;
        for (int dx = -radius; dx <= radius; dx += 1) {
            for (int dz = -radius; dz <= radius; dz += 1) {
                if (dx * dx + dz * dz > radius * radius) continue;
                int x = center.getX() + dx;
                int z = center.getZ() + dz;
                // Find lowest air gap right beneath refY down to refY-3
                for (int y = refY - 3; y <= refY; y++) {
                    BlockPos p = new BlockPos(x, y, z);
                    BlockState s = level.getBlockState(p);
                    if (!s.isAir()) continue;
                    // Only fill if bordered by solid ground or directly underneath ground level
                    BlockState below = level.getBlockState(p.below());
                    if (below.isAir() || below.is(Blocks.WATER)) continue;
                    if (hasSolidRimNeighbor(level, p, refY)) {
                        double d = center.distSqr(p);
                        if (d < bestDist) {
                            bestDist = d;
                            best = p;
                        }
                        break;
                    }
                }
            }
        }
        return best;
    }

    private static boolean hasSolidRimNeighbor(ServerLevel level, BlockPos p, int refY) {
        int solidNeighbors = 0;
        for (Direction d : Direction.Plane.HORIZONTAL) {
            BlockState ns = level.getBlockState(new BlockPos(p.getX() + d.getStepX(), refY, p.getZ() + d.getStepZ()));
            if (!ns.isAir() && !ns.is(Blocks.WATER)) solidNeighbors++;
        }
        return solidNeighbors >= 2;
    }

    // =========================================================================
    // 3) VILLAGE LEVELER GOLEM — Safe 16–32 Block Terrace Flattening (1 block/swing)
    // =========================================================================
    private static void tickLeveler(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data) {
        if (!data.golemfamily$isWorkerActive()) return;
        int timer = data.golemfamily$getWorkTimer();
        if (timer > 0) {
            data.golemfamily$setWorkTimer(timer - 1);
            return;
        }

        BlockPos anchor = data.golemfamily$getWorkAnchor();
        if (anchor == null) {
            anchor = golem.blockPosition();
            data.golemfamily$setWorkAnchor(anchor, anchor.getY(), data.golemfamily$getWorkRadius());
        }
        int targetY = data.golemfamily$getTargetY() != Integer.MIN_VALUE ? data.golemfamily$getTargetY() : anchor.getY();
        int radius = Math.max(16, Math.min(32, data.golemfamily$getWorkRadius()));

        LevelAction action = findNextLevelAction(level, golem.blockPosition(), anchor, targetY, radius);
        if (action == null) {
            data.golemfamily$setWorkTimer(40);
            return;
        }

        if (golem.blockPosition().distSqr(action.pos()) > REACH_SQ) {
            golem.getNavigation().moveTo(action.pos().getX() + 0.5, targetY + 1, action.pos().getZ() + 0.5, 1.0);
            return;
        }

        // Physical walk → face → swing → sound → dust → edit 1 block!
        golem.getNavigation().stop();
        golem.getLookControl().setLookAt(action.pos().getX() + 0.5, action.pos().getY() + 0.5, action.pos().getZ() + 0.5);
        golem.swing(InteractionHand.MAIN_HAND);
        if (!GolemBlockSafety.isProtectedBlock(level, action.pos(), level.getBlockState(action.pos()))) {
            level.setBlock(action.pos(), action.newState(), 3);
            boolean clearing = action.newState().isAir();
            level.playSound(null, action.pos(), clearing ? SoundEvents.GRAVEL_BREAK : SoundEvents.GRASS_PLACE, SoundSource.BLOCKS, 0.75f, 0.95f + level.getRandom().nextFloat() * 0.2f);
            level.sendParticles(ParticleTypes.CLOUD, action.pos().getX() + 0.5, action.pos().getY() + 0.6, action.pos().getZ() + 0.5, 4, 0.25, 0.2, 0.25, 0.02);
        }
        data.golemfamily$setWorkTimer(WORK_SWING_TICKS);
    }

    private record LevelAction(BlockPos pos, BlockState newState) {}

    private static LevelAction findNextLevelAction(ServerLevel level, BlockPos near, BlockPos anchor, int targetY, int radius) {
        LevelAction best = null;
        double bestDist = Double.MAX_VALUE;

        // Check inner ring outward up to configured radius (16–32)
        for (int dx = -radius; dx <= radius; dx += 1) {
            for (int dz = -radius; dz <= radius; dz += 1) {
                if (dx * dx + dz * dz > radius * radius) continue;
                int x = anchor.getX() + dx;
                int z = anchor.getZ() + dz;

                // Protect whole column if any protected block sits in [targetY - 2, targetY + 6]
                boolean colProtected = false;
                for (int cy = targetY - 2; cy <= targetY + 6; cy++) {
                    BlockPos cp = new BlockPos(x, cy, z);
                    if (GolemBlockSafety.isProtectedBlock(level, cp, level.getBlockState(cp))) {
                        colProtected = true;
                        break;
                    }
                }
                if (colProtected) continue;

                // 1) Shave natural terrain hills above targetY (top-down so gravity feels natural)
                for (int y = targetY + 5; y > targetY; y--) {
                    BlockPos p = new BlockPos(x, y, z);
                    BlockState s = level.getBlockState(p);
                    if (!s.isAir() && GolemBlockSafety.isNaturalTerrain(s)) {
                        double d = near.distSqr(p);
                        if (d < bestDist) {
                            bestDist = d;
                            best = new LevelAction(p, Blocks.AIR.defaultBlockState());
                        }
                        break;
                    }
                }
                if (best != null && bestDist <= 36.0) return best;

                // 2) Fill dips below targetY up to targetY (bottom-up: dirt under, grass on top)
                for (int y = targetY - 3; y <= targetY; y++) {
                    BlockPos p = new BlockPos(x, y, z);
                    BlockState s = level.getBlockState(p);
                    if (s.isAir() || s.is(Blocks.WATER)) {
                        double d = near.distSqr(p);
                        if (d < bestDist) {
                            bestDist = d;
                            BlockState fill = y == targetY ? Blocks.GRASS_BLOCK.defaultBlockState() : Blocks.DIRT.defaultBlockState();
                            best = new LevelAction(p, fill);
                        }
                        break;
                    }
                }
            }
        }
        return best;
    }

    private static void notifyOwner(ServerLevel level, UUID ownerId, String msg) {
        if (ownerId == null) return;
        ServerPlayer player = level.getServer().getPlayerList().getPlayer(ownerId);
        if (player != null) {
            player.sendOverlayMessage(Component.literal(msg));
        }
    }
}
