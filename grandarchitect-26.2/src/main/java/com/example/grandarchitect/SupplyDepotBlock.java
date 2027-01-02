package com.example.grandarchitect;

import com.mojang.serialization.MapCodec;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;

public final class SupplyDepotBlock extends BaseEntityBlock {
    public static final MapCodec<SupplyDepotBlock> CODEC = simpleCodec(SupplyDepotBlock::new);

    public SupplyDepotBlock(Properties properties) {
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
        return new SupplyDepotBlockEntity(pos, state);
    }

    @Override
    protected InteractionResult useWithoutItem(
        BlockState state,
        Level level,
        BlockPos pos,
        Player player,
        BlockHitResult hit
    ) {
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            if (player.isShiftKeyDown()) {
                int linked = SupplyDepotScanner.countNearbyProjects(serverLevel, pos);
                sp.sendOverlayMessage(Component.literal(
                    linked > 0
                        ? "§bSupply Depot §flinked to §e" + linked + " §fDrafting Table(s) within §b" + GrandArchitectMod.SUPPLY_SCAN_RADIUS + "m"
                        : "§eSupply Depot: §fPlace within §b" + GrandArchitectMod.SUPPLY_SCAN_RADIUS + "m §fof a Drafting Table"
                ));
                return InteractionResult.SUCCESS;
            }

            SupplyDepotBlockEntity be = serverLevel.getBlockEntity(pos) instanceof SupplyDepotBlockEntity d
                ? d
                : null;
            sp.openMenu(new ExtendedMenuProvider<BlockPos>() {
                @Override
                public BlockPos getScreenOpeningData(ServerPlayer p) {
                    return pos;
                }

                @Override
                public Component getDisplayName() {
                    return Component.empty();
                }

                @Override
                public AbstractContainerMenu createMenu(int syncId, Inventory playerInv, Player p) {
                    return new SupplyDepotScreenHandler(
                        syncId,
                        playerInv,
                        be != null ? be : new SimpleContainer(SupplyDepotBlockEntity.SIZE),
                        pos
                    );
                }
            });
        }
        return InteractionResult.SUCCESS;
    }
}
