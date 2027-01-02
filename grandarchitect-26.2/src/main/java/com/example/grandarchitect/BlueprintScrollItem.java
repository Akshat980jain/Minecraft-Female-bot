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
            StringBuilder list = new StringBuilder();
            int count = 0;
            for (MonumentBlueprint bp : MonumentCatalog.all()) {
                if (count > 0) list.append(", ");
                list.append(bp.name);
                count++;
                if (count >= 6) {
                    list.append(" +").append(MonumentCatalog.all().size() - count).append(" more");
                    break;
                }
            }
            sp.sendOverlayMessage(Component.literal(
                "§bBlueprint Scroll: §e" + MonumentCatalog.all().size() + " §fplans (§a" + loaded + " §fcustom)"
            ));
            sp.sendSystemMessage(Component.literal("§b[Grand Architect Plans] §f" + list));
        }
        return InteractionResult.SUCCESS;
    }
}
