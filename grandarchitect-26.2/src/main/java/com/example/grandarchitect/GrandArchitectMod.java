package com.example.grandarchitect;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.PlayerBlockBreakEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.event.player.UseEntityCallback;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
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

public final class GrandArchitectMod implements ModInitializer {
    public static final String MOD_ID = "grandarchitect";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_CASTLES = true;
    public static final boolean ENABLE_CATHEDRALS = true;
    public static final boolean ENABLE_BRIDGES = true;
    public static final boolean ENABLE_PLAZAS = true;
    public static final boolean ENABLE_CUSTOM_IMPORTER = true;
    public static final boolean ENABLE_AUTO_TERRAIN_PREP = true;
    public static final boolean ENABLE_SCAFFOLDING_AND_CRANES = true;
    public static final boolean ENABLE_SITE_ANCHOR_FLAGS = true;
    public static final boolean ENABLE_PHASE_REPAIR = true;

    public static final int MAX_CREW_SIZE = 16;
    public static final int SUPPLY_SCAN_RADIUS = 24;
    public static final int BLOCKS_PER_TICK = 4;
    public static final int MAX_CUSTOM_DIM = 64;
    public static final boolean ENABLE_PHASE_PARTICLES = true;

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC 26.2)", "Grand Architect", MOD_ID);
        ModBlocks.register();
        ModProfessions.register();
        ModScreenHandlers.register();
        ModPayloads.registerServer();
        MonumentCatalog.registerDefaults();
        if (ENABLE_CUSTOM_IMPORTER) {
            CustomBlueprintLoader.reloadAll();
        }

        ServerLifecycleEvents.SERVER_STARTED.register(ProjectScheduler::loadAll);
        ServerLifecycleEvents.SERVER_STOPPING.register(ProjectScheduler::saveAndClear);

        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            ModBlocks.grantCodexOnce(handler.getPlayer())
        );

        PlayerBlockBreakEvents.BEFORE.register((level, player, pos, state, blockEntity) -> {
            if (!level.isClientSide() && level instanceof ServerLevel serverLevel) {
                if (blockEntity instanceof SupplyDepotBlockEntity depot) {
                    depot.dropAll(serverLevel, pos);
                }
                if (state.is(ModBlocks.DRAFTING_TABLE)) {
                    ProjectScheduler.removeProject(serverLevel, pos);
                }
            }
            return true;
        });

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (player.isSpectator() || hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            if (level.getBlockState(pos).is(ModBlocks.DRAFTING_TABLE)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    ModBlocks.grantCodexOnce(sp);
                    openArchitectPanel(sp, serverLevel, pos);
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        UseEntityCallback.EVENT.register((player, level, hand, entity, hitResult) -> {
            if (player.isSpectator() || hand != InteractionHand.MAIN_HAND || !(entity instanceof Villager villager)) {
                return InteractionResult.PASS;
            }
            boolean isArchitect = villager.getVillagerData().profession().is(ModProfessions.ARCHITECT_KEY);
            boolean isMason = villager.getVillagerData().profession().is(ModProfessions.MASON_KEY);
            if (!isArchitect && !isMason) return InteractionResult.PASS;

            if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                if (isArchitect) {
                    ModBlocks.grantCodexOnce(sp);
                    BlockPos tablePos = ProjectScheduler.nearestTable(serverLevel, villager.blockPosition(), 32);
                    if (tablePos == null) {
                        sp.sendOverlayMessage(Component.literal("§ePlace a Drafting Table nearby to open Grand Architect plans."));
                    } else {
                        openArchitectPanel(sp, serverLevel, tablePos);
                    }
                } else {
                    openMasonPanel(sp, villager);
                }
            }
            return InteractionResult.SUCCESS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long tick = server.getTickCount();
            for (ServerLevel level : server.getAllLevels()) {
                if (tick % 4 == 0) {
                    ProjectScheduler.tickWorkerActivity(level, tick);
                }
                ProjectScheduler.tickLevel(level, tick);
            }
        });

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            GrandArchitectCommand.register(dispatcher)
        );
    }

    public static void openArchitectPanel(ServerPlayer sp, ServerLevel level, BlockPos tablePos) {
        ProjectState state = ProjectScheduler.getOrCreate(level, tablePos);
        ModScreenHandlers.ArchitectOpenPayload payload = ProjectScheduler.snapshot(level, state);
        sp.openMenu(new ExtendedMenuProvider<ModScreenHandlers.ArchitectOpenPayload>() {
            @Override
            public ModScreenHandlers.ArchitectOpenPayload getScreenOpeningData(ServerPlayer player) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.empty();
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory playerInv, Player player) {
                return new ArchitectCommandScreenHandler(syncId, playerInv, tablePos, payload);
            }
        });
    }

    public static void openMasonPanel(ServerPlayer sp, Villager mason) {
        ModScreenHandlers.MasonOpenPayload payload = ProjectScheduler.masonSnapshot(mason);
        sp.openMenu(new ExtendedMenuProvider<ModScreenHandlers.MasonOpenPayload>() {
            @Override
            public ModScreenHandlers.MasonOpenPayload getScreenOpeningData(ServerPlayer player) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.empty();
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory playerInv, Player player) {
                return new MasonStatusScreenHandler(syncId, playerInv, payload);
            }
        });
    }

    public static void syncArchitectPanel(ServerPlayer sp, ServerLevel level, BlockPos tablePos) {
        ProjectState state = ProjectScheduler.getOrCreate(level, tablePos);
        ModScreenHandlers.ArchitectOpenPayload payload = ProjectScheduler.snapshot(level, state);
        if (sp.containerMenu instanceof ArchitectCommandScreenHandler handler && handler.tablePos.equals(tablePos)) {
            handler.snapshot = payload;
            ServerPlayNetworking.send(sp, new ModPayloads.ArchitectSyncS2C(payload));
        }
    }

    public static void syncMasonPanel(ServerPlayer sp, Villager mason) {
        ModScreenHandlers.MasonOpenPayload payload = ProjectScheduler.masonSnapshot(mason);
        if (sp.containerMenu instanceof MasonStatusScreenHandler handler && handler.snapshot.entityId() == mason.getId()) {
            handler.snapshot = payload;
            ServerPlayNetworking.send(sp, new ModPayloads.MasonSyncS2C(payload));
        }
    }

    public static void syncOpenScreensForTable(ServerLevel level, BlockPos tablePos) {
        for (ServerPlayer sp : level.players()) {
            if (sp.containerMenu instanceof ArchitectCommandScreenHandler handler && handler.tablePos.equals(tablePos)) {
                syncArchitectPanel(sp, level, tablePos);
            }
        }
    }
}
