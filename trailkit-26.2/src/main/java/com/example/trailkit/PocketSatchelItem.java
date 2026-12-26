package com.example.trailkit;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

public final class PocketSatchelItem extends Item {
    private static final Set<UUID> MAGNET_ENABLED = ConcurrentHashMap.newKeySet();

    public PocketSatchelItem(Properties properties) {
        super(properties);
    }

    public static boolean toggleMagnet(ServerPlayer player) {
        UUID id = player.getUUID();
        if (MAGNET_ENABLED.remove(id)) {
            return false;
        }
        MAGNET_ENABLED.add(id);
        return true;
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_POCKET_SATCHEL && !TrailKitMod.ENABLE_MAGNET_RING) {
            return InteractionResult.PASS;
        }
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            boolean active = toggleMagnet(sp);
            level.playSound(null, sp.blockPosition(), SoundEvents.EXPERIENCE_ORB_PICKUP, SoundSource.PLAYERS, 0.7f, active ? 1.3f : 0.8f);
            sp.sendSystemMessage(Component.literal("§6[Pocket Satchel] §fMagnet ring " + (active ? "§aON" : "§7OFF") + " §f(radius §e" + TrailKitMod.MAGNET_RADIUS + "m§f)."));
        }
        return InteractionResult.SUCCESS;
    }

    public static void tickMagnet(ServerLevel level, ServerPlayer player) {
        if (!MAGNET_ENABLED.contains(player.getUUID()) || player.isSpectator()) return;
        double r = Math.max(2, Math.min(12, TrailKitMod.MAGNET_RADIUS));
        AABB box = player.getBoundingBox().inflate(r, 4.0, r);
        List<ItemEntity> items = level.getEntitiesOfClass(ItemEntity.class, box);
        for (ItemEntity item : items) {
            if (item.hasPickUpDelay()) continue;
            Vec3 delta = player.position().add(0, 0.5, 0).subtract(item.position());
            if (delta.lengthSqr() > 0.25) {
                item.setDeltaMovement(delta.normalize().scale(0.32));
            }
        }
    }
}
