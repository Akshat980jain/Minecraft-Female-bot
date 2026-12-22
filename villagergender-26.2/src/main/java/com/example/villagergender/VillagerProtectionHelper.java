package com.example.villagergender;

import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

import java.util.List;

/**
 * Calls nearby Iron Golems toward attackers threatening a villager's family.
 */
public final class VillagerProtectionHelper {
    private VillagerProtectionHelper() {}

    public static void alertVillageDefenders(ServerLevel level, Villager victim, LivingEntity attacker) {
        if (attacker == null) return;
        AABB radius = AABB.ofSize(victim.position(), 32.0, 12.0, 32.0);
        List<IronGolem> golems = level.getEntitiesOfClass(IronGolem.class, radius);
        for (IronGolem golem : golems) {
            if (golem.getTarget() == null) {
                golem.setTarget(attacker);
            }
        }
    }
}
