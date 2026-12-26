package net.buildermod.villager.state;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.UUIDUtil;
import net.minecraft.world.level.levelgen.structure.BoundingBox;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import org.jspecify.annotations.Nullable;
import net.buildermod.villager.blueprint.BlueprintRegistry;

import java.util.List;
import java.util.UUID;

public final class BuilderData {
    public final BuilderInventory inventory = new BuilderInventory();
    @Nullable public UUID linkedLeaderUuid = null;
    @Nullable public UUID assignedPlayerUuid = null;
    @Nullable public UUID activeOrderId = null;
    @Nullable public String blueprintId = null;
    @Nullable public BlockPos origin = null;
    public Direction facing = Direction.NORTH;
    @Nullable public BoundingBox assignedZone = null;
    @Nullable public BoundingBox fullBox = null;
    @Nullable public BlockPos targetCenter = null;
    public BuildStateMachine buildState = BuildStateMachine.IDLE;
    public int retryCount = 0;
    public int placedIndex = 0;
    public int travelTicks = 0;
    public long lastTickTime = -1L;
    @Nullable public transient List<BlueprintRegistry.BlockPlacement> cachedPlan = null;

    public boolean isIdle() {
        return buildState == BuildStateMachine.IDLE && activeOrderId == null;
    }

    public void resetOrder() {
        activeOrderId = null;
        blueprintId = null;
        origin = null;
        facing = Direction.NORTH;
        assignedZone = null;
        fullBox = null;
        targetCenter = null;
        assignedPlayerUuid = null;
        buildState = BuildStateMachine.IDLE;
        retryCount = 0;
        placedIndex = 0;
        travelTicks = 0;
        cachedPlan = null;
    }

    public void writeData(ValueOutput output) {
        ValueOutput tag = output.child("BuilderModData");
        if (linkedLeaderUuid != null) tag.store("LinkedLeader", UUIDUtil.CODEC, linkedLeaderUuid);
        if (assignedPlayerUuid != null) tag.store("AssignedPlayer", UUIDUtil.CODEC, assignedPlayerUuid);
        if (activeOrderId != null) tag.store("ActiveOrder", UUIDUtil.CODEC, activeOrderId);
        if (blueprintId != null) tag.putString("BlueprintId", blueprintId);
        if (origin != null) {
            tag.putInt("OriginX", origin.getX());
            tag.putInt("OriginY", origin.getY());
            tag.putInt("OriginZ", origin.getZ());
        }
        tag.putString("Facing", facing.getName());
        if (assignedZone != null) {
            tag.putInt("ZoneMinX", assignedZone.minX());
            tag.putInt("ZoneMinY", assignedZone.minY());
            tag.putInt("ZoneMinZ", assignedZone.minZ());
            tag.putInt("ZoneMaxX", assignedZone.maxX());
            tag.putInt("ZoneMaxY", assignedZone.maxY());
            tag.putInt("ZoneMaxZ", assignedZone.maxZ());
        }
        if (fullBox != null) {
            tag.putInt("FullMinX", fullBox.minX());
            tag.putInt("FullMinY", fullBox.minY());
            tag.putInt("FullMinZ", fullBox.minZ());
            tag.putInt("FullMaxX", fullBox.maxX());
            tag.putInt("FullMaxY", fullBox.maxY());
            tag.putInt("FullMaxZ", fullBox.maxZ());
        }
        tag.putString("BuildState", buildState.name());
        tag.putInt("RetryCount", retryCount);
        tag.putInt("PlacedIndex", placedIndex);
        tag.putInt("TravelTicks", travelTicks);
    }

    public void readData(ValueInput input) {
        input.child("BuilderModData").ifPresent(tag -> {
            linkedLeaderUuid = tag.read("LinkedLeader", UUIDUtil.CODEC).orElse(null);
            assignedPlayerUuid = tag.read("AssignedPlayer", UUIDUtil.CODEC).orElse(null);
            activeOrderId = tag.read("ActiveOrder", UUIDUtil.CODEC).orElse(null);
            String bp = tag.getStringOr("BlueprintId", "");
            blueprintId = bp.isEmpty() ? null : bp;
            int ox = tag.getIntOr("OriginX", Integer.MIN_VALUE);
            if (ox != Integer.MIN_VALUE) {
                origin = new BlockPos(ox, tag.getIntOr("OriginY", 0), tag.getIntOr("OriginZ", 0));
            } else {
                origin = null;
            }
            facing = switch (tag.getStringOr("Facing", "north")) {
                case "east" -> Direction.EAST;
                case "south" -> Direction.SOUTH;
                case "west" -> Direction.WEST;
                default -> Direction.NORTH;
            };
            int zMinX = tag.getIntOr("ZoneMinX", Integer.MIN_VALUE);
            if (zMinX != Integer.MIN_VALUE) {
                assignedZone = new BoundingBox(
                    zMinX, tag.getIntOr("ZoneMinY", 0), tag.getIntOr("ZoneMinZ", 0),
                    tag.getIntOr("ZoneMaxX", zMinX), tag.getIntOr("ZoneMaxY", 0), tag.getIntOr("ZoneMaxZ", 0)
                );
                targetCenter = assignedZone.getCenter();
            } else {
                assignedZone = null;
                targetCenter = null;
            }
            int fMinX = tag.getIntOr("FullMinX", Integer.MIN_VALUE);
            if (fMinX != Integer.MIN_VALUE) {
                fullBox = new BoundingBox(
                    fMinX, tag.getIntOr("FullMinY", 0), tag.getIntOr("FullMinZ", 0),
                    tag.getIntOr("FullMaxX", fMinX), tag.getIntOr("FullMaxY", 0), tag.getIntOr("FullMaxZ", 0)
                );
            } else {
                fullBox = null;
            }
            String rawState = tag.getStringOr("BuildState", "IDLE");
            try {
                buildState = BuildStateMachine.valueOf(rawState);
            } catch (IllegalArgumentException ex) {
                buildState = BuildStateMachine.IDLE;
            }
            retryCount = tag.getIntOr("RetryCount", 0);
            placedIndex = tag.getIntOr("PlacedIndex", 0);
            travelTicks = tag.getIntOr("TravelTicks", 0);
            cachedPlan = null;
            // Never stay wedged in a terminal state or an incomplete order missing its blueprint/origin
            if (buildState == BuildStateMachine.COMPLETE || buildState == BuildStateMachine.ABANDONED
                || (activeOrderId != null && (blueprintId == null || origin == null || assignedZone == null))) {
                resetOrder();
            }
        });
    }
}
