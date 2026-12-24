package com.example.villagergender;

import net.minecraft.world.entity.AgeableMob;
import net.minecraft.world.entity.npc.villager.Villager;

/**
 * Breeding pipeline helpers cleanly separated into:
 *   1) lazy-init gender resolution (resolveGender)
 *   2) pairing eligibility check (getBreedBlockReason / canPairBreed)
 *   3) baby appearance/identity roll (assignBabyAppearance)
 *   4) family-tree UUID bookkeeping (linkFamilyTree)
 */
public final class VillagerGenderBreeding {
    private VillagerGenderBreeding() {}

    /** Ensures lazy UUID-hash/random initialization has run before trusting a villager's synced gender. */
    public static Gender resolveGender(Villager villager) {
        if (villager instanceof VillagerGenderAccess access) {
            if (!access.villagergender$isGenderInitialized()) {
                access.villagergender$ensureGenderInitialized();
            }
            return access.villagergender$getGender();
        }
        return Gender.MALE;
    }

    public static boolean canPairBreed(Villager first, Villager second) {
        return getBreedBlockReason(first, second) == null;
    }

    /** Returns null when allowed, or a human-readable reason explaining why breeding was blocked. */
    public static String getBreedBlockReason(Villager first, Villager second) {
        if (first == null || second == null) {
            return "Missing villager partner";
        }
        if (first == second) {
            return "Same villager cannot breed with itself";
        }
        if (first instanceof VillagerGenderAccess a && second instanceof VillagerGenderAccess b) {
            // Ensure /summon'd or backfilled villagers never stay stuck at default MALE
            Gender genderA = resolveGender(first);
            Gender genderB = resolveGender(second);

            boolean requireOpposite = VillagerGenderConfig.get().requireOppositeGenderToBreed;
            if (requireOpposite && genderA == genderB) {
                return "Same gender (both " + genderA.name() + ")";
            }
            boolean avoidInbreeding = VillagerGenderConfig.get().avoidCloseRelativeBreeding;
            if (avoidInbreeding && a.villagergender$getFamilyData().isCloseRelative(first.getUUID(), second.getUUID(), b.villagergender$getFamilyData())) {
                return "Close relatives (parent/child/sibling)";
            }
            return null;
        }
        return null;
    }

    /** Normalizes a block reason into a stable debug outcome tag. */
    public static String classifyOutcome(String blockReason) {
        if (blockReason == null) return "allowed";
        if (blockReason.startsWith("Same gender")) return "blocked-same-gender";
        if (blockReason.startsWith("Close relatives")) return "blocked-relative";
        return "blocked-other";
    }

    /** Rolls baby gender/first name (only if not already initialized) and always inherits parent surname. */
    public static void assignBabyAppearance(Villager self, AgeableMob otherParent, Villager baby) {
        if (!(baby instanceof VillagerGenderAccess access)) return;

        if (!access.villagergender$isGenderInitialized()) {
            boolean isFemale = baby.getRandom().nextDouble() < VillagerGenderMod.FEMALE_SPAWN_CHANCE;
            Gender assigned = isFemale ? Gender.FEMALE : Gender.MALE;
            access.villagergender$setGender(assigned);
            access.villagergender$setFirstName(VillagerGenderNames.pickName(assigned, baby.getRandom()));
        }
        if (self instanceof VillagerGenderAccess pA && !pA.villagergender$getSurname().isEmpty()) {
            access.villagergender$setSurname(pA.villagergender$getSurname());
        } else if (otherParent instanceof VillagerGenderAccess pB && !pB.villagergender$getSurname().isEmpty()) {
            access.villagergender$setSurname(pB.villagergender$getSurname());
        } else if (access.villagergender$getSurname().isEmpty()) {
            access.villagergender$setSurname(VillagerGenderNames.pickSurname(baby.getRandom()));
        }
    }

    /** Always records Parent/Child/Spouse UUID links independently of appearance initialization. */
    public static void linkFamilyTree(Villager self, AgeableMob otherParent, Villager baby) {
        if (!(baby instanceof VillagerGenderAccess access)) return;
        if (otherParent instanceof Villager partner && self instanceof VillagerGenderAccess pA && partner instanceof VillagerGenderAccess pB) {
            access.villagergender$getFamilyData().setParents(self.getUUID(), partner.getUUID());
            pA.villagergender$getFamilyData().addChild(baby.getUUID());
            pB.villagergender$getFamilyData().addChild(baby.getUUID());
            pA.villagergender$getFamilyData().setSpouse(partner.getUUID());
            pB.villagergender$getFamilyData().setSpouse(self.getUUID());
        }
    }
}
