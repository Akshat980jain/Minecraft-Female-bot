package com.example.golemfamily.village;

import com.example.golemfamily.builder.BlueprintRegistry;
import com.example.golemfamily.builder.BuildReservationTable;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.phys.AABB;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Design Spec §2: Golem Village is placed on demand via NBT Structure Templates
 * (NOT baked into vanilla chunk/world generation) when golem population reaches 8.
 */
public final class GolemVillagePlacer {
    public static final int POPULATION_THRESHOLD = 8;
    private static final Set<String> PLACED_SECTORS = new HashSet<>();

    private GolemVillagePlacer() {}

    public static boolean tryTriggerNear(ServerLevel level, BlockPos villageCenter) {
        String sectorKey = (villageCenter.getX() >> 7) + ":" + (villageCenter.getZ() >> 7);
        if (PLACED_SECTORS.contains(sectorKey)) {
            return false;
        }
        AABB box = new AABB(villageCenter).inflate(64.0);
        int golemCount = level.getEntitiesOfClass(IronGolem.class, box).size();
        if (golemCount < POPULATION_THRESHOLD) {
            return false;
        }

        BlueprintRegistry.Blueprint hall = BlueprintRegistry.get("golem_village_hall");
        if (hall == null) return false;

        BlockPos origin = villageCenter.offset(16, 0, 16);
        UUID reserveId = UUID.randomUUID();
        if (!BuildReservationTable.tryReserve(reserveId, null, origin, hall, Direction.NORTH)) {
            return false;
        }
        PLACED_SECTORS.add(sectorKey);
        // Hook StructureTemplateManager load/place here using your saved golem_village_hall.nbt
        // reusing BuilderBuildEngine for progressive tick-batched placement.
        BuildReservationTable.release(reserveId);
        return true;
    }
}
