package com.example.golemfamily.data;

public enum GolemSize {
    SMALL("small", "Small", 0.70f, 0.70, 0.78, 1.16, 2),
    REGULAR("regular", "Regular", 1.00f, 1.00, 1.00, 1.00, 4),
    BIG("big", "Big", 1.25f, 1.55, 1.28, 0.90, 6),
    LARGE("large", "Large", 1.55f, 2.20, 1.55, 0.80, 9);

    public final String id;
    public final String displayName;
    public final float renderScale;
    public final double healthMult;
    public final double damageMult;
    public final double speedMult;
    public final int oreBlockCost;

    GolemSize(String id, String displayName, float renderScale, double healthMult, double damageMult, double speedMult, int oreBlockCost) {
        this.id = id;
        this.displayName = displayName;
        this.renderScale = renderScale;
        this.healthMult = healthMult;
        this.damageMult = damageMult;
        this.speedMult = speedMult;
        this.oreBlockCost = oreBlockCost;
    }

    public static GolemSize fromId(String raw) {
        if (raw == null) return REGULAR;
        for (GolemSize s : values()) {
            if (s.id.equalsIgnoreCase(raw) || s.name().equalsIgnoreCase(raw)) {
                return s;
            }
        }
        return REGULAR;
    }

    public static GolemSize fromOrdinalSafe(int ord) {
        GolemSize[] values = values();
        return values[Math.max(0, Math.min(values.length - 1, ord))];
    }
}
