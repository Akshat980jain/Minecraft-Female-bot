package com.example.villagecharter;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.level.block.DoorBlock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class VillageCharterMod implements ModInitializer {
    public static final String MOD_ID = "villagecharter";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_TERRITORY_BORDERS = true;
    public static final boolean ENABLE_TOWN_PERKS = true;
    public static final int BASE_BORDER_RADIUS = 32;
    public static final int MAX_BORDER_RADIUS = 96;
    public static final boolean ENABLE_FAMILY_HOME_CLAIMS = true;
    public static final boolean ENABLE_DOOR_NAMEPLATES = true;
    public static final boolean ENABLE_FESTIVAL_DAYS = true;
    public static final int FESTIVAL_INTERVAL_DAYS = 7;
    public static final boolean ENABLE_FESTIVAL_FIREWORKS = true;
    public static final boolean ENABLE_MARKET_DISCOUNTS = true;

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC 26.2)", "Village Charter & Life", MOD_ID);
        ModBlocks.register();
        ModScreenHandlers.register();
        ModPayloads.registerServer();

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            if (level.getBlockState(pos).is(ModBlocks.CHARTER_LECTERN)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    ModBlocks.grantCharterBookOnce(sp);
                    VillageCharterService.registerTownHall(serverLevel, pos);
                    VillageCharterService.openCharterDashboard(serverLevel, sp, pos);
                }
                return InteractionResult.SUCCESS;
            }
            if (ENABLE_FAMILY_HOME_CLAIMS
                && player.getItemInHand(hand).is(ModBlocks.CLAIM_KEY)
                && level.getBlockState(pos).getBlock() instanceof DoorBlock) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    VillageCharterService.toggleDoorClaim(serverLevel, sp, pos);
                }
                return InteractionResult.SUCCESS;
            }
            if (level.getBlockState(pos).is(ModBlocks.FESTIVAL_POLE)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    VillageFestivalService.triggerFestival(serverLevel, pos, sp);
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long ticks = server.getTickCount();
            if (ticks % 40 != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                VillageCharterService.tickLevel(level, ticks);
                if (ENABLE_FESTIVAL_DAYS) {
                    VillageFestivalService.tickLevel(level, ticks);
                }
            }
        });

        net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents.SERVER_STARTED.register(VillageCharterService::loadState);
        net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents.SERVER_STOPPING.register(VillageCharterService::saveAndClearState);

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            VillageCharterCommand.register(dispatcher)
        );
    }
}
