package com.example.villageworld;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.animal.Animal;
import net.minecraft.world.phys.AABB;
import java.util.List;

public final class BarnkeeperService {
    private static final String[] PET_NAMES = {
        "Milo", "Biscuit", "Clover", "Barnaby", "Daisy", "Pippin", "Willow", "Pepper"
    };

    private BarnkeeperService() {}

    public static int countNearbyLivestock(ServerLevel level, BlockPos target) {
        AABB box = new AABB(target).inflate(VillageWorldMod.HERD_RADIUS, 8, VillageWorldMod.HERD_RADIUS);
        int count = 0;
        for (Animal animal : level.getEntitiesOfClass(Animal.class, box)) {
            if (isFarmLivestock(animal)) count++;
        }
        return count;
    }

    public static void herdAnimalsToward(ServerLevel level, BlockPos target, ServerPlayer player) {
        AABB box = new AABB(target).inflate(VillageWorldMod.HERD_RADIUS, 8, VillageWorldMod.HERD_RADIUS);
        List<Animal> animals = level.getEntitiesOfClass(Animal.class, box);
        int herded = 0;
        int named = 0;
        for (Animal animal : animals) {
            if (isFarmLivestock(animal)) {
                animal.getNavigation().moveTo(target.getX() + 0.5, target.getY() + 0.2, target.getZ() + 0.5, 1.15);
                herded++;
            } else if (VillageWorldMod.ENABLE_NAMED_PETS && isVillagePet(animal) && !animal.hasCustomName()) {
                String name = PET_NAMES[Math.abs(animal.getUUID().hashCode()) % PET_NAMES.length];
                animal.setCustomName(Component.literal(name));
                animal.setCustomNameVisible(false);
                named++;
            }
        }
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, target.getX() + 0.5, target.getY() + 1.0, target.getZ() + 0.5, 8, 0.6, 0.3, 0.6, 0.02);
        if (player != null) {
            player.sendSystemMessage(Component.literal(
                "§a[Barnkeeper] §fGuided §e" + herded + "§f farm animals toward the Feed Trough"
                    + (named > 0 ? " and named §e" + named + "§f village pets!" : ".")
            ));
        }
    }

    public static void tickLevel(ServerLevel level, long ticks) {
        if (!VillageWorldMod.ENABLE_NAMED_PETS || ticks % 600 != 0) return;
        for (ServerPlayer player : level.players()) {
            AABB box = new AABB(player.blockPosition()).inflate(18, 6, 18);
            for (Animal animal : level.getEntitiesOfClass(Animal.class, box)) {
                if (isVillagePet(animal) && !animal.hasCustomName()) {
                    String name = PET_NAMES[Math.abs(animal.getUUID().hashCode()) % PET_NAMES.length];
                    animal.setCustomName(Component.literal(name));
                }
            }
        }
    }

    private static boolean isFarmLivestock(Animal a) {
        EntityType<?> t = a.getType();
        return t == EntityTypes.SHEEP || t == EntityTypes.COW || t == EntityTypes.CHICKEN || t == EntityTypes.PIG;
    }

    private static boolean isVillagePet(Animal a) {
        EntityType<?> t = a.getType();
        return t == EntityTypes.CAT || t == EntityTypes.WOLF;
    }
}
