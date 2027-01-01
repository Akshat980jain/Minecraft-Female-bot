package com.example.grandarchitect;

import net.minecraft.core.BlockPos;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class ProjectState {
    public record RepairOp(BlockPos worldPos, String blockId) {}

    public final BlockPos tablePos;
    public String dimension = "minecraft:overworld";
    public boolean creativeMode = false;
    public String blueprintId = GrandArchitectMod.MOD_ID + ":stone_keep";
    public BlockPos origin;
    public String facing = "N";
    public int phaseIndex = 0;
    public int opCursor = 0;
    public String status = "PLANNING";
    public boolean sitePrepped = false;
    public final List<BlockPos> placedAnchorFlags = new ArrayList<>();
    public final List<BlockPos> placedScaffolding = new ArrayList<>();
    public final List<RepairOp> repairQueue = new ArrayList<>();
    public final List<UUID> crew = new ArrayList<>();

    public ProjectState(BlockPos tablePos) {
        this("minecraft:overworld", tablePos);
    }

    public ProjectState(String dimension, BlockPos tablePos) {
        this.dimension = dimension == null || dimension.isBlank() ? "minecraft:overworld" : dimension;
        this.tablePos = tablePos.immutable();
        this.origin = this.tablePos.offset(3, 0, 3);
    }
}
