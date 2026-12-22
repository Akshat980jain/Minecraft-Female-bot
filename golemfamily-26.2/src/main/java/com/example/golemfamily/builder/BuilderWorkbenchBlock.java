package com.example.golemfamily.builder;

import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockBehaviour;

/**
 * Builder Profession Job Site Block (Design Spec §3.1).
 * Register this block + matching PoiType in com.example.golemfamily.GolemFamilyMod during startup.
 */
public class BuilderWorkbenchBlock extends Block {
    public static final String ID = "builder_workbench";

    public BuilderWorkbenchBlock(BlockBehaviour.Properties properties) {
        super(properties);
    }
}
