package com.yourname.villagerrelations.block;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.core.UUIDUtil;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;

import java.util.UUID;

/**
 * Block entity storing cradle occupant growth ticks and parent links (Sec. 9.1).
 */
public class CradleBlockEntity extends BlockEntity {
    public int occupantAgeTicks = 0;
    public UUID babyUuid = null;
    public UUID motherUuid = null;
    public UUID fatherUuid = null;

    public CradleBlockEntity(BlockPos pos, BlockState state) {
        super(MRRegistries.CRADLE_BE, pos, state);
    }

    public void anchorBaby(UUID baby, UUID mother, UUID father) {
        this.babyUuid = baby;
        this.motherUuid = mother;
        this.fatherUuid = father;
        this.occupantAgeTicks = 0;
        setChanged();
    }

    public void clearBaby() {
        this.babyUuid = null;
        this.occupantAgeTicks = 0;
        setChanged();
    }

    public boolean isEmpty() {
        return babyUuid == null;
    }

    @Override
    protected void saveAdditional(ValueOutput output) {
        super.saveAdditional(output);
        output.putInt("occupantAgeTicks", occupantAgeTicks);
        if (babyUuid != null) output.store("babyUuid", UUIDUtil.CODEC, babyUuid);
        if (motherUuid != null) output.store("motherUuid", UUIDUtil.CODEC, motherUuid);
        if (fatherUuid != null) output.store("fatherUuid", UUIDUtil.CODEC, fatherUuid);
    }

    @Override
    protected void loadAdditional(ValueInput input) {
        super.loadAdditional(input);
        occupantAgeTicks = input.getIntOr("occupantAgeTicks", 0);
        babyUuid = input.read("babyUuid", UUIDUtil.CODEC).orElse(null);
        motherUuid = input.read("motherUuid", UUIDUtil.CODEC).orElse(null);
        fatherUuid = input.read("fatherUuid", UUIDUtil.CODEC).orElse(null);
    }
}
