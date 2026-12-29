package com.yourname.villagerrelations.block;

import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.VillagerRelationsAccess;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.BedBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.VoxelShape;

import java.util.List;
import java.util.UUID;

/**
 * Full-width Double Bed block supporting shared sleeping by a confirmed married pair
 * and provisional home-point claiming (Specification Sec. 8).
 */
public class DoubleBedBlock extends BedBlock {
    private static final VoxelShape DOUBLE_SHAPE = Block.box(0.0, 0.0, 0.0, 16.0, 10.0, 16.0);

    public DoubleBedBlock(DyeColor color, Properties properties) {
        super(color, properties);
    }

    @Override
    protected VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
        return DOUBLE_SHAPE;
    }

    /**
     * Checks whether two villagers may share this DoubleBedBlock simultaneously (Sec. 8.1).
     */
    public boolean canSleepTwo(Villager a, Villager b) {
        UUID spouseOfA = RelationshipComponent.get(a).getSpouseUuid();
        UUID spouseOfB = RelationshipComponent.get(b).getSpouseUuid();
        return spouseOfA != null && spouseOfA.equals(b.getUUID())
                && spouseOfB != null && spouseOfB.equals(a.getUUID());
    }

    /**
     * Provisional claim helper to avoid softlocking when a spouse is still pathing in (Sec. 8.2).
     */
    public static boolean canClaimHome(Villager claimant, Villager currentOwner) {
        if (currentOwner == null) return true;
        if (currentOwner.getUUID().equals(claimant.getUUID())) return true;
        UUID spouse = RelationshipComponent.get(currentOwner).getSpouseUuid();
        return spouse != null && spouse.equals(claimant.getUUID());
    }

    /**
     * Provisionally claims this DoubleBedBlock for the villager and their confirmed spouse
     * so both share the same home POI cleanly without blocking each other.
     */
    public static boolean tryProvisionalClaim(ServerLevel level, BlockPos bedPos, Villager claimant) {
        List<Villager> nearby = level.getEntitiesOfClass(
                Villager.class,
                new AABB(bedPos).inflate(16.0, 6.0, 16.0),
                v -> !v.getUUID().equals(claimant.getUUID())
        );
        for (Villager other : nearby) {
            BlockPos otherBed = RelationshipComponent.get(other).getProvisionalDoubleBedPos();
            if (bedPos.equals(otherBed) && !canClaimHome(claimant, other)) {
                return false;
            }
        }
        RelationshipComponent rc = RelationshipComponent.get(claimant);
        rc.setProvisionalDoubleBedPos(bedPos);
        boolean hasSpouse = rc.getSpouseUuid() != null;
        if (claimant instanceof VillagerRelationsAccess access) {
            access.vr$setDoubleBedOccupant(hasSpouse);
        }

        if (hasSpouse && level.getEntity(rc.getSpouseUuid()) instanceof Villager spouse) {
            RelationshipComponent sc = RelationshipComponent.get(spouse);
            sc.setProvisionalDoubleBedPos(bedPos);
            if (spouse instanceof VillagerRelationsAccess spouseAccess) {
                spouseAccess.vr$setDoubleBedOccupant(true);
            }
        }
        return true;
    }
}
