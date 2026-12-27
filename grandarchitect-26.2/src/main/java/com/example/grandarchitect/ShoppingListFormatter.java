package com.example.grandarchitect;

import java.util.Map;

public final class ShoppingListFormatter {
    private ShoppingListFormatter() {}

    public static String formatStacks(int count) {
        int n = Math.max(0, count);
        if (n < 64) return String.valueOf(n);
        int stacks = n / 64;
        int rem = n % 64;
        String unit = stacks == 1 ? "stack" : "stacks";
        return rem == 0 ? stacks + " " + unit : stacks + " " + unit + " + " + rem;
    }

    public static String summarizePhase(BlueprintPhase phase) {
        if (phase == null || phase.materials.isEmpty()) return "No blocks required.";
        StringBuilder sb = new StringBuilder("§b" + phase.label + "§r: ");
        int idx = 0;
        for (Map.Entry<String, Integer> e : phase.materials.entrySet()) {
            if ("minecraft:water".equals(e.getKey())) continue;
            if (idx++ > 0) sb.append(", ");
            String clean = e.getKey().replace("minecraft:", "").replace('_', ' ');
            sb.append(clean).append(" §e").append(e.getValue()).append("§r (").append(formatStacks(e.getValue())).append(")");
        }
        return sb.toString();
    }
}
