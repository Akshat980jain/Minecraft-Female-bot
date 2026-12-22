package com.example.golemfamily.data;

import com.example.golemfamily.GolemFamilyMod;
import java.util.Objects;
import java.util.Random;
import java.util.UUID;

public final class GolemFamilyData {
    private GolemFamilyData() {}

    public static GolemGender assignDeterministic(UUID entityId) {
        long hash = entityId.getMostSignificantBits() ^ entityId.getLeastSignificantBits();
        double norm = Math.floorMod(hash, 10000L) / 10000.0;
        return norm < GolemFamilyMod.FEMALE_CHANCE ? GolemGender.FEMALE : GolemGender.MALE;
    }

    public static boolean areCloseRelatives(IronGolemFamilyAccess a, UUID aId, IronGolemFamilyAccess b, UUID bId) {
        if (Objects.equals(aId, bId)) return true;
        if (Objects.equals(a.golemfamily$getParentA(), bId) || Objects.equals(a.golemfamily$getParentB(), bId)) return true;
        if (Objects.equals(b.golemfamily$getParentA(), aId) || Objects.equals(b.golemfamily$getParentB(), aId)) return true;
        return (a.golemfamily$getParentA() != null && (
                    Objects.equals(a.golemfamily$getParentA(), b.golemfamily$getParentA())
                    || Objects.equals(a.golemfamily$getParentA(), b.golemfamily$getParentB())
                ))
                || (a.golemfamily$getParentB() != null && (
                    Objects.equals(a.golemfamily$getParentB(), b.golemfamily$getParentA())
                    || Objects.equals(a.golemfamily$getParentB(), b.golemfamily$getParentB())
                ));
    }

    public static MutationTrait rollMutation(Random random) {
        if (!true) return MutationTrait.NONE;
        if (random.nextDouble() > 0.12) return MutationTrait.NONE;
        MutationTrait[] pool = MutationTrait.values();
        return pool[1 + random.nextInt(pool.length - 1)];
    }
}
