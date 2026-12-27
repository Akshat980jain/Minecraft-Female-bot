package com.example.grandarchitect;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class BlueprintPhase {
    public record BlockOp(int x, int y, int z, String blockId, int sector) {}

    public final int index;
    public final String label;
    public final List<BlockOp> ops = new ArrayList<>();
    public final Map<String, Integer> materials = new LinkedHashMap<>();

    public BlueprintPhase(int index, String label) {
        this.index = index;
        this.label = label;
    }

    public void add(int x, int y, int z, String blockId, int sector) {
        ops.add(new BlockOp(x, y, z, blockId, sector));
        materials.merge(blockId, 1, Integer::sum);
    }
}
