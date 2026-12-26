package com.example.villagewatch;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.minecraft.core.BlockPos;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class VillageWatchMod implements ModInitializer {
    public static final String MOD_ID = "villagewatch";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_GUARD_PROFESSION = true;
    public static final boolean ENABLE_DUSK_PATROLS = true;
    public static final boolean ENABLE_RAID_HORN = true;
    public static final boolean ENABLE_TRAINING_SPARRING = true;
    public static final int PATROL_RADIUS = 28;
    public static final boolean ENABLE_INNKEEPER_PROFESSION = true;
    public static final boolean ENABLE_HEARTH_STEW_BUFFS = true;
    public static final boolean ENABLE_EVENING_GATHERINGS = true;
    public static final int STEW_WARMTH_SECONDS = 90;
    public static final boolean ENABLE_NOTICE_BOARD = true;
    public static final boolean ENABLE_MARKET_BELL = true;
    public static final boolean ENABLE_CARAVAN_RESTOCKS = true;

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC 26.2)", "Village Watch & Hearth", MOD_ID);
        ModBlocks.register();
        if (ENABLE_GUARD_PROFESSION || ENABLE_INNKEEPER_PROFESSION) {
            ModProfessions.register();
        }

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            if (level.getBlockState(pos).is(ModBlocks.GUARD_POST)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    WatchPatrolService.rallyGuardsNear(serverLevel, pos, sp, false);
                }
                return InteractionResult.SUCCESS;
            }
            if (level.getBlockState(pos).is(ModBlocks.HEARTH_KETTLE)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    TavernHearthService.serveWarmthAround(serverLevel, pos, sp);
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

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            VillageWatchCommand.register(dispatcher)
        );
    }
}
