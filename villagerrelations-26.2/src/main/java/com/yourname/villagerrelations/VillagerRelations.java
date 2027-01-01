package com.yourname.villagerrelations;

import com.yourname.villagerrelations.command.VillagerRelationsCommand;
import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.item.GuideBookItem;
import com.yourname.villagerrelations.network.VRPayloads;
import com.yourname.villagerrelations.registry.MRRegistries;
import com.yourname.villagerrelations.screen.GiftExchangeScreenHandler;
import com.yourname.villagerrelations.structure.WeddingHallBlueprint;
import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.entity.event.v1.ServerLivingEntityEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerEntityEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.player.UseEntityCallback;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.UUID;

/**
 * Main entrypoint for Villager Relations (villagerrelations-fabric-26_2).
 * Uses Fabric API 26.2 events and unobfuscated Mojang names.
 */
public class VillagerRelations implements ModInitializer {
    public static final String MOD_ID = "villagerrelations";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static boolean HAS_VILLAGER_GENDER;
    public static boolean HAS_GOLEM_FAMILY;
    public static boolean HAS_VILLAGER_BUILDER;
    public static boolean HAS_FESTIVAL_ORGANIZER;
    public static boolean HAS_TOWN_BANKER;
    public static boolean HAS_SIEGE_TINKER;

    @Override
    public void onInitialize() {
        VRConfig.load();

        FabricLoader loader = FabricLoader.getInstance();
        HAS_VILLAGER_GENDER = loader.isModLoaded("villagergender");
        HAS_GOLEM_FAMILY = loader.isModLoaded("golemfamily");
        HAS_VILLAGER_BUILDER = loader.isModLoaded("villagerbuilder") || loader.isModLoaded("builder_villager");
        HAS_FESTIVAL_ORGANIZER = loader.isModLoaded("villagecharter") || loader.isModLoaded("festivalorganizer");
        HAS_TOWN_BANKER = loader.isModLoaded("villageworkforce") || loader.isModLoaded("townbanker");
        HAS_SIEGE_TINKER = loader.isModLoaded("villageworkforce") || loader.isModLoaded("siegetinker");

        MRRegistries.registerAll();
        VRPayloads.register();
        WeddingHallBlueprint.registerIfPresent();

        // Prevent cache leaks across chunk unloads and world reloads
        ServerEntityEvents.ENTITY_UNLOAD.register((entity, level) -> {
            if (entity instanceof Villager villager) {
                RelationshipComponent.evict(villager.getUUID());
                com.yourname.villagerrelations.profession.OfficiantBrain.clearForOfficiant(villager.getUUID());
                com.yourname.villagerrelations.block.DoubleBedBlock.evictSleeper(villager.getUUID());
            }
        });
        ServerLifecycleEvents.SERVER_STOPPING.register(server -> {
            RelationshipComponent.clearCache();
            com.yourname.villagerrelations.profession.OfficiantBrain.clearAll();
            com.yourname.villagerrelations.block.DoubleBedBlock.clearAll();
        });

        CommandRegistrationCallback.EVENT.register((dispatcher, buildContext, selection) ->
                VillagerRelationsCommand.register(dispatcher));

        // Give the 7-page in-game guide book once on first world join (Sec. 22)
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) -> {
            if (VRConfig.get().guideBook.giveOnFirstJoin) {
                GuideBookItem.giveOnce(handler.getPlayer());
            }
        });

        // Player-initiated courtship gift giving & shift-right-click affection panel (Sec. 6)
        UseEntityCallback.EVENT.register((player, level, hand, entity, hitResult) -> {
            if (level.isClientSide() || hand != InteractionHand.MAIN_HAND || !(entity instanceof Villager target)) {
                return InteractionResult.PASS;
            }
            if (player.isSpectator()) {
                return InteractionResult.PASS;
            }

            if (player.isShiftKeyDown() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer serverPlayer) {
                serverPlayer.openMenu(new ExtendedMenuProvider<BlockPos>() {
                    @Override
                    public BlockPos getScreenOpeningData(ServerPlayer sp) {
                        return target.blockPosition();
                    }

                    @Override
                    public Component getDisplayName() {
                        return Component.translatable("screen.villagerrelations.gift_exchange");
                    }

                    @Override
                    public AbstractContainerMenu createMenu(int containerId, Inventory inv, Player p) {
                        return new GiftExchangeScreenHandler(containerId, inv, target.blockPosition());
                    }
                });
                VRPayloads.sendGiftSync(serverPlayer, serverLevel, target);
                return InteractionResult.SUCCESS;
            }

            ItemStack stack = player.getItemInHand(hand);
            if (stack.isEmpty()) {
                return InteractionResult.PASS;
            }
            Identifier itemId = BuiltInRegistries.ITEM.getKey(stack.getItem());
            if (VRConfig.get().gifts.containsKey(itemId.toString())) {
                long worldDay = (level instanceof ServerLevel sl ? sl.getOverworldClockTime() : 0L) / 24000L;
                boolean accepted = RelationshipComponent.get(target).giveGift(
                        target, null, player.getUUID(), player.getName().getString(), itemId, worldDay
                );
                if (accepted) {
                    if (!player.isCreative()) {
                        stack.shrink(1);
                    }
                    if (player instanceof ServerPlayer serverPlayer) {
                        serverPlayer.sendOverlayMessage(Component.literal("Gift accepted! Affection: "
                                + RelationshipComponent.get(target).getAffection() + "/100"));
                    }
                    return InteractionResult.SUCCESS;
                }
            }
            return InteractionResult.PASS;
        });

        // Mourning & Widow trigger on married spouse death (Sec. 14.1)
        ServerLivingEntityEvents.AFTER_DEATH.register((entity, damageSource) -> {
            if (!(entity instanceof Villager deceased)) {
                return;
            }
            if (!(deceased.level() instanceof ServerLevel serverLevel)) {
                return;
            }
            UUID spouseUuid = RelationshipComponent.get(deceased).getSpouseUuid();
            if (spouseUuid == null) {
                return;
            }
            Entity spouseEntity = serverLevel.getEntity(spouseUuid);
            if (spouseEntity instanceof Villager survivor) {
                long worldDay = serverLevel.getOverworldClockTime() / 24000L;
                RelationshipComponent.get(survivor).onSpouseDied(survivor, worldDay, deceased.blockPosition());
            }
        });

        LOGGER.info("Villager Relations initialized (villagergender={}, golemfamily={}, villagerbuilder={})",
                HAS_VILLAGER_GENDER, HAS_GOLEM_FAMILY, HAS_VILLAGER_BUILDER);
    }
}
