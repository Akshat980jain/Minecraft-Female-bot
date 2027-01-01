package com.example.villagewatch;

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

public final class VillageWatchMod implements ModInitializer {
    public static final String MOD_ID = "villagewatch";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_GUARD_PROFESSION = true;
    public static boolean ENABLE_DUSK_PATROLS = true;
    public static final boolean ENABLE_RAID_HORN = true;
    public static boolean ENABLE_TRAINING_SPARRING = true;
    public static int PATROL_RADIUS = 28;
    public static final boolean ENABLE_INNKEEPER_PROFESSION = true;
    public static final boolean ENABLE_HEARTH_STEW_BUFFS = true;
    public static boolean ENABLE_EVENING_GATHERINGS = true;
    public static int STEW_WARMTH_SECONDS = 90;
    public static final boolean ENABLE_NOTICE_BOARD = true;
    public static final boolean ENABLE_MARKET_BELL = true;
    public static final boolean ENABLE_CARAVAN_RESTOCKS = true;

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    public static void openWatchCaptainPanel(ServerLevel level, ServerPlayer sp, BlockPos anchor, int entityId) {
        int garrison = WatchPatrolService.countNearbyGuards(level, anchor);
        var payload = new ModScreenHandlers.WatchCaptainPayload(
            anchor,
            entityId,
            garrison,
            PATROL_RADIUS,
            ENABLE_DUSK_PATROLS,
            ENABLE_TRAINING_SPARRING
        );
        sp.openMenu(new ExtendedMenuProvider<ModScreenHandlers.WatchCaptainPayload>() {
            @Override
            public ModScreenHandlers.WatchCaptainPayload getScreenOpeningData(ServerPlayer player) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal("Watch Captain Command");
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player player) {
                return new WatchCaptainScreenHandler(syncId, inv, payload);
            }
        });
    }

    public static void openInnkeeperPanel(ServerLevel level, ServerPlayer sp, BlockPos anchor, int entityId) {
        int warmed = TavernHearthService.countNearbyVillagers(level, anchor);
        String caravanStatus = ENABLE_CARAVAN_RESTOCKS ? "Active (Next restock at dusk)" : "Paused";
        var payload = new ModScreenHandlers.InnkeeperPayload(
            anchor,
            entityId,
            warmed,
            STEW_WARMTH_SECONDS,
            ENABLE_EVENING_GATHERINGS,
            caravanStatus
        );
        sp.openMenu(new ExtendedMenuProvider<ModScreenHandlers.InnkeeperPayload>() {
            @Override
            public ModScreenHandlers.InnkeeperPayload getScreenOpeningData(ServerPlayer player) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal("Tavern Innkeeper Pantry");
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player player) {
                return new InnkeeperScreenHandler(syncId, inv, payload);
            }
        });
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC 26.2)", "Village Watch & Hearth", MOD_ID);
        ModBlocks.register();
        if (ENABLE_GUARD_PROFESSION || ENABLE_INNKEEPER_PROFESSION) {
            ModProfessions.register();
        }
        ModScreenHandlers.register();
        ModPayloads.registerServer();

        UseEntityCallback.EVENT.register((player, level, hand, entity, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            if (!(entity instanceof Villager villager)) return InteractionResult.PASS;
            if (villager.getVillagerData().profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openWatchCaptainPanel(serverLevel, sp, villager.blockPosition(), villager.getId());
                }
                return InteractionResult.SUCCESS;
            }
            if (villager.getVillagerData().profession().is(ModProfessions.INNKEEPER_KEY)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openInnkeeperPanel(serverLevel, sp, villager.blockPosition(), villager.getId());
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            if (level.getBlockState(pos).is(ModBlocks.GUARD_POST)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openWatchCaptainPanel(serverLevel, sp, pos, -1);
                }
                return InteractionResult.SUCCESS;
            }
            if (level.getBlockState(pos).is(ModBlocks.HEARTH_KETTLE)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openInnkeeperPanel(serverLevel, sp, pos, -1);
                }
                return InteractionResult.SUCCESS;
            }
            if (ENABLE_NOTICE_BOARD && level.getBlockState(pos).is(ModBlocks.NOTICE_BOARD)) {
                if (!level.isClientSide() && player instanceof ServerPlayer sp) {
                    TavernHearthService.sendNoticeBoardDigest(sp, level.getOverworldClockTime());
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long ticks = server.getTickCount();
            if (ticks % 120 != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                WatchPatrolService.tickLevel(level, ticks);
                TavernHearthService.tickLevel(level, ticks);
            }
        });

        VillageWatchGuideBook.register();
        net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents.SERVER_STOPPING.register(server ->
            WatchPatrolService.clearState()
        );
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            VillageWatchCommand.register(dispatcher)
        );
    }
}
