package com.example.grandarchitect;

import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class BlueprintScrollItem extends Item {
    public BlueprintScrollItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            int loaded = GrandArchitectMod.ENABLE_CUSTOM_IMPORTER ? CustomBlueprintLoader.reloadAll() : 0;
            sp.sendOverlayMessage(Component.literal(
                "§bBlueprint Scroll: §e" + MonumentCatalog.all().size() + " §fmonument plans (§a" + loaded + " §fcustom JSON imported)"
            ));
        }
        return InteractionResult.SUCCESS;
    }
}
