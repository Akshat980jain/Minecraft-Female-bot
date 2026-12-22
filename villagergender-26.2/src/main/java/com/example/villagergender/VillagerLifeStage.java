package com.example.villagergender;

/**
 * Splits vanilla baby growth (-24000..0 ticks) into 4 realistic visual/social stages.
 */
public enum VillagerLifeStage {
    NEWBORN(0.45F),
    CHILD(0.62F),
    TEEN(0.84F),
    ADULT(1.00F);

    private final float visualScale;

    VillagerLifeStage(float visualScale) {
        this.visualScale = visualScale;
    }

    public float visualScale() {
        return this.visualScale;
    }

    public static VillagerLifeStage fromAge(int ageTicks) {
        if (ageTicks >= 0) return ADULT;
        if (ageTicks > -6000) return TEEN;
        if (ageTicks > -16000) return CHILD;
        return NEWBORN;
    }
}
