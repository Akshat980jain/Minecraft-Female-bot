package com.yourname.villagerrelations.block;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.core.UUIDUtil;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;

import java.util.UUID;

public class AltarStandBlockEntity extends BlockEntity {
    private UUID assignedOfficiantUuid = null;
    private int pendingCeremonies = 0;

    public AltarStandBlockEntity(BlockPos pos, BlockState state) {
        super(MRRegistries.ALTAR_STAND_BE, pos, state);
    }

    public UUID getAssignedOfficiantUuid() { return assignedOfficiantUuid; }
    public void setAssignedOfficiantUuid(UUID uuid) {
        this.assignedOfficiantUuid = uuid;
        setChanged();
    }

    public int getPendingCeremonies() { return pendingCeremonies; }
    public void incrementPending() {
        this.pendingCeremonies++;
        setChanged();
    }

    @Override
    protected void saveAdditional(ValueOutput output) {
        super.saveAdditional(output);
        if (assignedOfficiantUuid != null) {
            output.store("officiantUuid", UUIDUtil.CODEC, assignedOfficiantUuid);
        }
        output.putInt("pendingCeremonies", pendingCeremonies);
    }

    @Override
    protected void loadAdditional(ValueInput input) {
        super.loadAdditional(input);
        assignedOfficiantUuid = input.read("officiantUuid", UUIDUtil.CODEC).orElse(null);
        pendingCeremonies = input.getIntOr("pendingCeremonies", 0);
    }
}
