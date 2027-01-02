package com.example.golemfamily;

import com.example.golemfamily.data.GolemJobRole;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import com.example.golemfamily.worker.GolemWorkerTaskManager;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

import java.util.Comparator;

/**
 * Golem Command Baton:
 * - Right-click any Golem -> cycle Guardian / Hauler / Mason / Leveler (or dispatch pending chest!).
 * - Right-click a Single or Double Chest -> link chest as Hauler pickup.
 * - Right-click a ground block with a linked chest -> dispatch nearest Hauler Golem to move it.
 * - Sneak + Right-click two ground blocks -> assign nearest Mason a road/bridge route.
 * - Sneak + Right-click a ground block twice near a Leveler -> anchor its leveling Y-level & center.
 */
public class GolemCommandBatonItem extends Item {
    public GolemCommandBatonItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        Level rawLevel = context.getLevel();
        if (rawLevel.isClientSide() || !(rawLevel instanceof ServerLevel level)) {
            return InteractionResult.SUCCESS;
        }
        Player player = context.getPlayer();
        if (player == null) return InteractionResult.PASS;

        BlockPos clicked = context.getClickedPos();
        BlockState state = level.getBlockState(clicked);

        // 1) Sneak + Right-click: set Road/Bridge route (2 clicks) OR anchor nearest Leveler
        if (player.isShiftKeyDown()) {
            GolemWorkerTaskManager.BatonSession session = GolemWorkerTaskManager.getSession(player);
            if (session == null || session.routeStart() == null) {
                GolemWorkerTaskManager.setPendingRouteStart(player, clicked);
                IronGolem leveler = findNearestByRole(level, clicked, GolemJobRole.LEVELER, 32.0);
                if (leveler != null) {
                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) leveler;
                    a.golemfamily$setWorkAnchor(clicked, clicked.getY(), a.golemfamily$getWorkRadius());
                    a.golemfamily$setWorkerActive(true);
                    level.sendParticles(ParticleTypes.ENCHANT, clicked.getX() + 0.5, clicked.getY() + 1.2, clicked.getZ() + 0.5, 10, 0.3, 0.3, 0.3, 0.05);
                    player.sendOverlayMessage(Component.literal(
                            "Leveler anchored at (" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + ") r=" + a.golemfamily$getWorkRadius()
                                    + " — Sneak+click a 2nd block for Mason road/bridge."
                    ));
                } else {
                    player.sendOverlayMessage(Component.literal(
                            "Route start marked (" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + ") — Sneak+click end block for Mason road/bridge."
                    ));
                }
                level.playSound(null, clicked, SoundEvents.EXPERIENCE_ORB_PICKUP, net.minecraft.sounds.SoundSource.PLAYERS, 0.7f, 1.3f);
                return InteractionResult.SUCCESS;
            }

            BlockPos start = session.routeStart();
            GolemWorkerTaskManager.clearSession(player);
            IronGolem mason = findNearestByRole(level, start, GolemJobRole.MASON, 48.0);
            if (mason == null) {
                player.sendOverlayMessage(Component.literal("No Mason Golem nearby (right-click a golem with this baton until Mason)."));
                return InteractionResult.SUCCESS;
            }
            IronGolemFamilyAccess ma = (IronGolemFamilyAccess) mason;
            ma.golemfamily$setMasonRoute(start, clicked);
            ma.golemfamily$setWorkerActive(true);
            level.sendParticles(ParticleTypes.HAPPY_VILLAGER, clicked.getX() + 0.5, clicked.getY() + 1.2, clicked.getZ() + 0.5, 10, 0.3, 0.3, 0.3, 0.04);
            level.playSound(null, clicked, SoundEvents.ANVIL_USE, net.minecraft.sounds.SoundSource.PLAYERS, 0.5f, 1.35f);
            player.sendOverlayMessage(Component.literal(
                    "Mason dispatched to build road/bridge from (" + start.getX() + "," + start.getZ() + ") to (" + clicked.getX() + "," + clicked.getZ() + ")."
            ));
            return InteractionResult.SUCCESS;
        }

        // 2) Normal Right-click on a Single or Double Chest -> link chest pickup
        if (GolemWorkerTaskManager.isChestBlock(state)) {
            BlockPos partner = GolemWorkerTaskManager.getDoubleChestPartner(level, clicked);
            boolean isDouble = partner != null;
            GolemWorkerTaskManager.setPendingChest(player, clicked, isDouble);
            level.sendParticles(ParticleTypes.WAX_ON, clicked.getX() + 0.5, clicked.getY() + 1.0, clicked.getZ() + 0.5, 10, 0.35, 0.25, 0.35, 0.02);
            level.playSound(null, clicked, SoundEvents.WOOD_PLACE, net.minecraft.sounds.SoundSource.PLAYERS, 0.8f, 1.25f);
            player.sendOverlayMessage(Component.literal(
                    (isDouble ? "Linked Double Chest" : "Linked Single Chest")
                            + " at (" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + ") — right-click destination block to haul!"
            ));
            return InteractionResult.SUCCESS;
        }

        // 3) Normal Right-click on ground with a pending linked chest -> dispatch nearest Hauler Golem
        GolemWorkerTaskManager.BatonSession session = GolemWorkerTaskManager.getSession(player);
        if (session != null && session.chestPos() != null) {
            BlockPos dest = clicked.relative(context.getClickedFace());
            IronGolem hauler = findNearestByRole(level, session.chestPos(), GolemJobRole.HAULER, 48.0);
            if (hauler == null) {
                hauler = findNearestByRole(level, dest, GolemJobRole.HAULER, 48.0);
            }
            if (hauler == null) {
                player.sendOverlayMessage(Component.literal("No Hauler Golem within 48 blocks! Right-click a golem with this baton to set it as Hauler."));
                return InteractionResult.SUCCESS;
            }
            IronGolemFamilyAccess ha = (IronGolemFamilyAccess) hauler;
            ha.golemfamily$assignHaulTask(session.chestPos(), dest, player.getUUID());
            GolemWorkerTaskManager.clearSession(player);
            level.sendParticles(ParticleTypes.HAPPY_VILLAGER, dest.getX() + 0.5, dest.getY() + 0.7, dest.getZ() + 0.5, 10, 0.3, 0.2, 0.3, 0.04);
            level.playSound(null, dest, SoundEvents.EXPERIENCE_ORB_PICKUP, net.minecraft.sounds.SoundSource.PLAYERS, 0.7f, 1.4f);
            player.sendOverlayMessage(Component.literal(
                    "Hauler dispatched to move " + (session.isDouble() ? "Double Chest" : "Chest")
                            + " to (" + dest.getX() + ", " + dest.getY() + ", " + dest.getZ() + ")!"
            ));
            return InteractionResult.SUCCESS;
        }

        player.sendOverlayMessage(Component.literal("Baton: Click a golem to change job · Click chest→spot to haul · Sneak+click 2 blocks for road/level."));
        return InteractionResult.SUCCESS;
    }

    public static IronGolem findNearestByRole(ServerLevel level, BlockPos near, GolemJobRole role, double radius) {
        Vec3 center = Vec3.atCenterOf(near);
        AABB box = AABB.ofSize(center, radius * 2, radius, radius * 2);
        return level.getEntitiesOfClass(IronGolem.class, box, g -> {
            if (!g.isAlive()) return false;
            IronGolemFamilyAccess a = (IronGolemFamilyAccess) g;
            return a.golemfamily$getJobRole() == role;
        }).stream().min(Comparator.comparingDouble(g -> g.distanceToSqr(center))).orElse(null);
    }
}
