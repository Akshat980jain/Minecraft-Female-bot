package com.yourname.villagerrelations.block;

import com.mojang.serialization.MapCodec;
import com.yourname.villagerrelations.network.VRPayloads;
import com.yourname.villagerrelations.screen.OfficiantScreenHandler;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;

/**
 * Officiant workstation & ceremony focal point (Specification Sec. 4.2 & Sec. 10.3).
 */
public class AltarStandBlock extends BaseEntityBlock {
    public static final MapCodec<AltarStandBlock> CODEC = simpleCodec(AltarStandBlock::new);

    public AltarStandBlock(Properties properties) {
        super(properties);
    }

    @Override
    protected MapCodec<? extends BaseEntityBlock> codec() {
        return CODEC;
    }

    @Override
    protected RenderShape getRenderShape(BlockState state) {
        return RenderShape.MODEL;
    }

    @Override
    public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        return new AltarStandBlockEntity(pos, state);
    }

    @Override
    protected InteractionResult useWithoutItem(BlockState state, Level level, BlockPos pos,
                                                 Player player, BlockHitResult hit) {
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer serverPlayer) {
            serverPlayer.openMenu(new ExtendedMenuProvider<BlockPos>() {
                @Override
                public BlockPos getScreenOpeningData(ServerPlayer p) {
                    return pos;
                }

                @Override
                public Component getDisplayName() {
                    return Component.translatable("block.villagerrelations.altar_stand");
                }

                @Override
                public AbstractContainerMenu createMenu(int containerId, Inventory inv, Player p) {
                    return new OfficiantScreenHandler(containerId, inv, pos);
                }
            });
            VRPayloads.sendOfficiantSync(serverPlayer, serverLevel, pos);
        }
        return InteractionResult.SUCCESS;
    }
}
