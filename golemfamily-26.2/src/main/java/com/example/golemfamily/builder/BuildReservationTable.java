package com.example.golemfamily.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Known Flaw #3 & #7 fix: prevents overlapping Builder orders and on-demand Golem Village spawns.
 */
public final class BuildReservationTable {
    public record Reservation(
            UUID orderId,
            UUID ownerPlayerUuid,
            String blueprintId,
            int minX,
            int minZ,
            int maxX,
            int maxZ
    ) {
        public boolean overlaps(int otherMinX, int otherMinZ, int otherMaxX, int otherMaxZ) {
            return minX <= otherMaxX && maxX >= otherMinX && minZ <= otherMaxZ && maxZ >= otherMinZ;
        }
    }

    private static final Map<UUID, Reservation> ACTIVE = new ConcurrentHashMap<>();

    private BuildReservationTable() {}

    public static Optional<Reservation> findOverlap(
            BlockPos origin,
            BlueprintRegistry.Blueprint blueprint,
            Direction facing
    ) {
        int minX = origin.getX();
        int minZ = origin.getZ();
        int maxX = minX + blueprint.rotatedWidth(facing) - 1;
        int maxZ = minZ + blueprint.rotatedLength(facing) - 1;
        for (Reservation r : ACTIVE.values()) {
            if (r.overlaps(minX, minZ, maxX, maxZ)) {
                return Optional.of(r);
            }
        }
        return Optional.empty();
    }

    public static boolean tryReserve(
            UUID orderId,
            UUID ownerPlayerUuid,
            BlockPos origin,
            BlueprintRegistry.Blueprint blueprint,
            Direction facing
    ) {
        if (findOverlap(origin, blueprint, facing).isPresent()) {
            return false;
        }
        int minX = origin.getX();
        int minZ = origin.getZ();
        ACTIVE.put(orderId, new Reservation(
                orderId,
                ownerPlayerUuid,
                blueprint.id(),
                minX,
                minZ,
                minX + blueprint.rotatedWidth(facing) - 1,
                minZ + blueprint.rotatedLength(facing) - 1
        ));
        return true;
    }

    /** Called on completion, Cancel before Start, or Builder death mid-build. */
    public static void release(UUID orderId) {
        ACTIVE.remove(orderId);
    }
}
