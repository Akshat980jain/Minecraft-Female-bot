package com.example.grandarchitect;

import net.minecraft.core.BlockPos;
import java.util.List;

public final class MonumentBlueprint {
    public final String id;
    public final String name;
    public final String category;
    public final int width;
    public final int length;
    public final int height;
    public final List<BlueprintPhase> phases;

    public MonumentBlueprint(
        String id,
        String name,
        String category,
        int width,
        int length,
        int height,
        List<BlueprintPhase> phases
    ) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.width = width;
        this.length = length;
        this.height = height;
        this.phases = phases;
    }

    public int totalBlocks() {
        int sum = 0;
        for (BlueprintPhase phase : phases) sum += phase.ops.size();
        return sum;
    }

    public BlockPos toWorldPos(BlockPos origin, int lx, int ly, int lz, String facing) {
        return switch (facing) {
            case "E" -> origin.offset(length - 1 - lz, ly, lx);
            case "S" -> origin.offset(width - 1 - lx, ly, length - 1 - lz);
            case "W" -> origin.offset(lz, ly, width - 1 - lx);
            default -> origin.offset(lx, ly, lz);
        };
    }
}
