package com.example.golemfamily.data;

public enum GolemJobRole {
    GUARDIAN("guardian", "Guardian"),
    HAULER("hauler", "Hauler"),
    MASON("mason", "Road & Crater Mason"),
    LEVELER("leveler", "Village Leveler");

    public final String id;
    public final String displayName;

    GolemJobRole(String id, String displayName) {
        this.id = id;
        this.displayName = displayName;
    }

    public GolemJobRole next() {
        GolemJobRole[] vals = values();
        return vals[(this.ordinal() + 1) % vals.length];
    }

    public static GolemJobRole fromId(String raw) {
        if (raw == null) return GUARDIAN;
        for (GolemJobRole r : values()) {
            if (r.id.equalsIgnoreCase(raw) || r.name().equalsIgnoreCase(raw)) {
                return r;
            }
        }
        return GUARDIAN;
    }

    public static GolemJobRole fromOrdinalSafe(int ord) {
        GolemJobRole[] vals = values();
        return vals[Math.max(0, Math.min(vals.length - 1, ord))];
    }
}
