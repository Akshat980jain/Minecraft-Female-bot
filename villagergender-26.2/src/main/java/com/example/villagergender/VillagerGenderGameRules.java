package com.example.villagergender;

/**
 * Server-friendly gamerule keys. Register against GameRules.register(...) in your target MC version
 * (see MC26_VERIFICATION.md for exact Fabric GameRuleRegistry helper signatures).
 */
public final class VillagerGenderGameRules {
    public static final String RULE_REQUIRE_OPPOSITE_GENDER = "villagergenderRequireOppositeGender";
    public static final String RULE_FEMALE_SPAWN_PERCENT = "villagergenderFemaleSpawnPercent";
    public static final String RULE_CUSTOM_NAMES = "villagergenderCustomNames";

    private VillagerGenderGameRules() {}
}
