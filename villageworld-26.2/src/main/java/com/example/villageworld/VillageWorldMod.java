package com.example.villageworld;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.event.player.UseEntityCallback;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class VillageWorldMod implements ModInitializer {
    public static final String MOD_ID = "villageworld";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_ROAD_UPGRADES = true;
    public static final boolean ENABLE_RIVER_BRIDGES = true;
    public static final boolean ENABLE_STREET_LANTERNS = true;
    public static final int LANTERN_SPACING = 6;
    public static final boolean ENABLE_BARNKEEPER = true;
    public static final boolean ENABLE_ANIMAL_HERDING = true;
    public static boolean ENABLE_NAMED_PETS = true;
    public static int HERD_RADIUS = 20;
    public static final boolean ENABLE_WEATHER_OUTFITS = true;
    public static final boolean ENABLE_STORM_UMBRELLAS = true;
    public static final boolean ENABLE_DUSK_LANTERNS = true;
    public static final boolean ENABLE_FIREPLACE_HUDDLING = true;

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    public static void openBarnkeeperPanel(ServerLevel level, ServerPlayer sp, BlockPos anchor, int entityId) {
        int animals = BarnkeeperService.countNearbyLivestock(level, anchor);
        String weather = level.isThundering() ? "Thunderstorm" : (level.isRaining() ? "Rain" : "Clear");
        String umbrella = ENABLE_STORM_UMBRELLAS ? "Umbrella ON" : "Umbrella OFF";
        var payload = new ModScreenHandlers.BarnkeeperPayload(
            anchor,
            entityId,
            animals,
            HERD_RADIUS,
            ENABLE_NAMED_PETS,
            weather + " / " + umbrella
        );
        sp.openMenu(new ExtendedMenuProvider<ModScreenHandlers.BarnkeeperPayload>() {
            @Override
            public ModScreenHandlers.BarnkeeperPayload getScreenOpeningData(ServerPlayer player) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal("Barnkeeper Field Desk");
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player player) {
                return new BarnkeeperScreenHandler(syncId, inv, payload);
            }
        });
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC 26.2)", "Village World & Weather", MOD_ID);
        ModBlocks.register();
        if (ENABLE_BARNKEEPER) {
            ModProfessions.register();
        }
        ModScreenHandlers.register();
        ModPayloads.registerServer();

        UseEntityCallback.EVENT.register((player, level, hand, entity, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            if (!(entity instanceof Villager villager)) return InteractionResult.PASS;
            if (villager.getVillagerData().profession().is(ModProfessions.BARNKEEPER_KEY)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openBarnkeeperPanel(serverLevel, sp, villager.blockPosition(), villager.getId());
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            if (ENABLE_ROAD_UPGRADES && level.getBlockState(pos).is(ModBlocks.SURVEYORS_POST)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    RoadPlannerService.planRoadsAround(serverLevel, pos, sp);
                }
                return InteractionResult.SUCCESS;
            }
            if (ENABLE_ANIMAL_HERDING && level.getBlockState(pos).is(ModBlocks.FEED_TROUGH)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openBarnkeeperPanel(serverLevel, sp, pos, -1);
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long ticks = server.getTickCount();
            if (ticks % 100 != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                BarnkeeperService.tickLevel(level, ticks);
                WeatherLifeService.tickLevel(level, ticks);
            }
        });

        VillageWorldGuideBook.register();
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            VillageWorldCommand.register(dispatcher)
        );
    }
}
