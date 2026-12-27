package com.yourname.villagerrelations.profession;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.npc.villager.VillagerProfession;

/**
 * Helper utilities for the Officiant (Wedding Priest) profession (Sec. 4.1).
 */
public final class OfficiantProfession {
    private OfficiantProfession() {}

    public static VillagerProfession get() {
        return MRRegistries.OFFICIANT;
    }

    public static boolean isOfficiant(Villager villager) {
        return villager.getVillagerData().profession().is(MRRegistries.OFFICIANT_KEY);
    }
}
