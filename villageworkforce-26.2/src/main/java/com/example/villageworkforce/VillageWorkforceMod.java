package com.example.villageworkforce;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.event.player.UseEntityCallback;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class VillageWorkforceMod implements ModInitializer {
    public static final String MOD_ID = "villageworkforce";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_ENGINEERING = true;
    public static final boolean ENABLE_LOGISTICS = true;
    public static final boolean ENABLE_NATURE = true;
    public static final boolean ENABLE_DEFENSE = true;
    public static final int TICK_INTERVAL_TICKS = 60;
    public static final int SCAN_RADIUS = 24;
    public static final boolean ENABLE_WORKER_GUI = true;
    public static final boolean ENABLE_PERSISTENCE = true;
    public static final boolean ENABLE_PARTICLES = true;

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        ModBlocks.registerAll();
        ModProfessions.registerAll();
        ModScreenHandlers.registerAll();
        ModPayloads.registerAll();

        ServerLifecycleEvents.SERVER_STARTED.register(WorkforceState::load);
        ServerLifecycleEvents.SERVER_STOPPING.register(WorkforceState::saveAndClear);

        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            ModBlocks.grantCodexOnce(handler.getPlayer())
        );

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            WorkforceCommand.register(dispatcher)
        );

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            String blockPath = BuiltInRegistries.BLOCK.getKey(level.getBlockState(pos).getBlock()).getPath();
            String blockNs = BuiltInRegistries.BLOCK.getKey(level.getBlockState(pos).getBlock()).getNamespace();
            if (!MOD_ID.equals(blockNs)) return InteractionResult.PASS;
            SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byWorkstation(blockPath);
            if (def == null) return InteractionResult.PASS;
            if (!level.isClientSide() && player instanceof ServerPlayer sp && level instanceof ServerLevel sl) {
                ModBlocks.grantCodexOnce(sp);
                openWorkstationGui(sp, sl, pos, def);
            }
            return InteractionResult.SUCCESS;
        });

        UseEntityCallback.EVENT.register((player, level, hand, entity, hitResult) -> {
            if (!ENABLE_WORKER_GUI || hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            if (!(entity instanceof Villager villager)) return InteractionResult.PASS;
            Identifier profId = villager.getVillagerData().profession().unwrapKey()
                .map(k -> k.identifier())
                .orElse(null);
            if (profId == null || !MOD_ID.equals(profId.getNamespace())) return InteractionResult.PASS;
            SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(profId.getPath());
            if (!level.isClientSide() && player instanceof ServerPlayer sp && level instanceof ServerLevel sl) {
                openWorkerGui(sp, sl, villager, def);
            }
            return InteractionResult.SUCCESS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            int ticks = server.getTickCount();
            if (ticks % 4 == 0) {
                for (ServerLevel level : server.getAllLevels()) {
                    WorkforceTaskEngine.tickWorkerActivity(level);
                }
            }
            if (ticks % TICK_INTERVAL_TICKS == 0) {
                for (ServerLevel level : server.getAllLevels()) {
                    WorkforceTaskEngine.tickLevel(level);
                }
            }
        });

        LOGGER.info("Loaded {} with {} specialist professions.", MOD_ID, SpecialistCatalog.all().size());
    }

    public static ModScreenHandlers.WorkstationOpenPayload buildWorkstationPayload(
        BlockPos pos,
        SpecialistCatalog.SpecialistDef def
    ) {
        WorkforceState.StationData data = WorkforceState.getOrCreate(pos, def.id());
        return new ModScreenHandlers.WorkstationOpenPayload(
            pos,
            def.id(),
            data.active,
            data.cyclesCompleted,
            data.lastStatus,
            WorkforceState.serializeParams(data)
        );
    }

    public static ModScreenHandlers.WorkerOpenPayload buildWorkerPayload(
        Villager villager,
        SpecialistCatalog.SpecialistDef def
    ) {
        boolean paused = WorkforceState.isWorkerPaused(villager.getUUID());
        BlockPos station = WorkforceState.findNearestStation(def.id(), villager.blockPosition(), 48);
        String stationLabel = station == null ? "Unlinked" : station.toShortString();
        String status = paused
            ? "Paused — click Resume to return to active shift."
            : (station == null
                ? "Idle — place " + def.workstationName() + " within 48 blocks."
                : WorkforceState.getOrCreate(station, def.id()).lastStatus);
        return new ModScreenHandlers.WorkerOpenPayload(
            villager.getId(),
            villager.getName().getString(),
            def.id(),
            paused,
            stationLabel,
            status
        );
    }

    public static void syncWorkstationGui(
        ServerPlayer player,
        BlockPos pos,
        SpecialistCatalog.SpecialistDef def
    ) {
        ServerPlayNetworking.send(player, new ModPayloads.WorkstationSyncS2C(buildWorkstationPayload(pos, def)));
    }

    public static void syncWorkerGui(
        ServerPlayer player,
        Villager villager,
        SpecialistCatalog.SpecialistDef def
    ) {
        ServerPlayNetworking.send(player, new ModPayloads.WorkerSyncS2C(buildWorkerPayload(villager, def)));
    }

    public static void syncOpenScreensForStation(
        ServerLevel level,
        BlockPos pos,
        SpecialistCatalog.SpecialistDef def
    ) {
        for (ServerPlayer player : level.players()) {
            if (player.containerMenu instanceof SpecialistWorkstationScreenHandler h && h.pos.equals(pos)) {
                syncWorkstationGui(player, pos, def);
            } else if (player.containerMenu instanceof SpecialistWorkerScreenHandler w) {
                Entity entity = level.getEntity(w.snapshot.entityId());
                if (entity instanceof Villager villager) {
                    syncWorkerGui(player, villager, def);
                }
            }
        }
    }

    public static void openWorkstationGui(
        ServerPlayer player,
        ServerLevel level,
        BlockPos pos,
        SpecialistCatalog.SpecialistDef def
    ) {
        ModScreenHandlers.WorkstationOpenPayload payload = buildWorkstationPayload(pos, def);
        player.openMenu(new ExtendedMenuProvider<ModScreenHandlers.WorkstationOpenPayload>() {
            @Override
            public ModScreenHandlers.WorkstationOpenPayload getScreenOpeningData(ServerPlayer p) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.empty();
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player p) {
                return new SpecialistWorkstationScreenHandler(syncId, inv, pos, payload);
            }
        });
    }

    public static void openWorkerGui(
        ServerPlayer player,
        ServerLevel level,
        Villager villager,
        SpecialistCatalog.SpecialistDef def
    ) {
        ModScreenHandlers.WorkerOpenPayload payload = buildWorkerPayload(villager, def);
        player.openMenu(new ExtendedMenuProvider<ModScreenHandlers.WorkerOpenPayload>() {
            @Override
            public ModScreenHandlers.WorkerOpenPayload getScreenOpeningData(ServerPlayer p) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.empty();
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player p) {
                return new SpecialistWorkerScreenHandler(syncId, inv, payload);
            }
        });
    }
}
