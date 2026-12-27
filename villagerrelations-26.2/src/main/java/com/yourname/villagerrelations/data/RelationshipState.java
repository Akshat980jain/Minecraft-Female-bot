package com.yourname.villagerrelations.data;

/**
 * Relationship lifecycle states (Specification Sec. 1, Sec. 3, Sec. 5.2).
 */
public enum RelationshipState {
    SINGLE(0, "", 0xFFFFFF, "Single"),
    COURTING(1, "\u2661", 0xF9A8D4, "Courting"),
    ENGAGED(2, "\u2661\u25CB", 0xF59E0B, "Engaged"),
    MARRIED(3, "\u2665", 0xDC2626, "Married"),
    WIDOWED(4, "\uD83D\uDC94", 0x64748B, "Widowed");

    private final int ordinalId;
    private final String glyph;
    private final int colorHex;
    private final String label;

    RelationshipState(int ordinalId, String glyph, int colorHex, String label) {
        this.ordinalId = ordinalId;
        this.glyph = glyph;
        this.colorHex = colorHex;
        this.label = label;
    }

    public int getOrdinalId() {
        return ordinalId;
    }

    public String getGlyph() {
        return glyph;
    }

    public int getColorHex() {
        return colorHex;
    }

    public String getLabel() {
        return label;
    }

    public static RelationshipState fromOrdinal(int ordinal) {
        RelationshipState[] values = values();
        if (ordinal < 0 || ordinal >= values.length) {
            return SINGLE;
        }
        return values[ordinal];
    }
}
