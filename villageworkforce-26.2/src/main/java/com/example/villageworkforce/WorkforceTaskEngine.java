package com.example.villageworkforce;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Container;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.phys.AABB;
import java.util.List;

public final class WorkforceTaskEngine {
    private WorkforceTaskEngine() {}

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    private static Item vanillaItem(String path) {
        return BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    private static int parseInt(String raw, int fallback) {
        try { return Integer.parseInt(raw.trim()); } catch (Exception e) { return fallback; }
    }

    private static Container nearestContainer(ServerLevel level, BlockPos center, int r) {
        for (int dx = -r; dx <= r; dx += 2) {
            for (int dy = -3; dy <= 3; dy++) {
                for (int dz = -r; dz <= r; dz += 2) {
                    BlockEntity be = level.getBlockEntity(center.offset(dx, dy, dz));
                    if (be instanceof Container c) return c;
                }
            }
        }
        return null;
    }

    private static boolean depositItem(Container c, String itemPath, int count) {
        if (c == null) return false;
        ItemStack stack = new ItemStack(vanillaItem(itemPath), count);
        for (int i = 0; i < c.getContainerSize(); i++) {
            ItemStack slot = c.getItem(i);
            if (slot.isEmpty()) {
                c.setItem(i, stack);
                c.setChanged();
                return true;
            }
            if (slot.is(stack.getItem()) && slot.getCount() + count <= slot.getMaxStackSize()) {
                slot.grow(count);
                c.setChanged();
                return true;
            }
        }
        return false;
    }

    public static void handleWorkstationAction(
        ServerLevel level,
        ServerPlayer player,
        ModPayloads.WorkstationActionC2S pkt
    ) {
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(pkt.specialistId());
        WorkforceState.StationData data = WorkforceState.getOrCreate(pkt.pos(), def.id());

        switch (pkt.action()) {
            case "set_param" -> {
                data.params.put(pkt.key(), pkt.value());
                data.lastStatus = "Updated " + pkt.key() + " → " + pkt.value();
            }
            case "toggle_active" -> {
                data.active = !data.active;
                data.lastStatus = data.active ? "Running automated shifts." : "Paused by player.";
            }
            case "primary" -> {
                runSpecialistCycle(level, data, def);
                player.sendOverlayMessage(Component.literal("§a[" + def.name() + "] §f" + data.lastStatus));
            }
            case "secondary" -> {
                data.lastStatus = def.secondaryAction() + " checked (" + data.cyclesCompleted + " cycles done).";
                player.sendOverlayMessage(Component.literal("§b[" + def.name() + "] §f" + data.lastStatus));
            }
        }
        VillageWorkforceMod.openWorkstationGui(player, level, pkt.pos(), def);
    }

    public static void handleWorkerAction(
        ServerLevel level,
        ServerPlayer player,
        ModPayloads.WorkerActionC2S pkt
    ) {
        Entity entity = level.getEntity(pkt.entityId());
        if (!(entity instanceof Villager villager)) return;
        Identifier profId = villager.getVillagerData().profession().unwrapKey().map(k -> k.identifier()).orElse(null);
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(profId == null ? "master_miner" : profId.getPath());

        switch (pkt.action()) {
            case "toggle_pause" -> {
                boolean nowPaused = WorkforceState.toggleWorkerPause(villager.getUUID());
                player.sendOverlayMessage(Component.literal(
                    (nowPaused ? "§ePaused " : "§aResumed ") + villager.getName().getString()
                ));
            }
            case "return_station" -> {
                BlockPos station = WorkforceState.findNearestStation(def.id(), villager.blockPosition(), 48);
                if (station != null) {
                    villager.getNavigation().moveTo(station.getX() + 0.5, station.getY(), station.getZ() + 0.5, 0.7);
                    player.sendOverlayMessage(Component.literal("§b" + def.name() + " returning to " + def.workstationName()));
                } else {
                    player.sendOverlayMessage(Component.literal("§eNo " + def.workstationName() + " within 48 blocks."));
                }
            }
        }
        VillageWorkforceMod.openWorkerGui(player, level, villager, def);
    }

    public static void tickLevel(ServerLevel level) {
        for (WorkforceState.StationData data : WorkforceState.allStations()) {
            if (!data.active || !level.isLoaded(data.pos)) continue;
            SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(data.specialistId);
            if ("engineering".equals(def.guild()) && !VillageWorkforceMod.ENABLE_ENGINEERING) continue;
            if ("logistics".equals(def.guild()) && !VillageWorkforceMod.ENABLE_LOGISTICS) continue;
            if ("nature".equals(def.guild()) && !VillageWorkforceMod.ENABLE_NATURE) continue;
            if ("defense".equals(def.guild()) && !VillageWorkforceMod.ENABLE_DEFENSE) continue;
            runSpecialistCycle(level, data, def);
        }
    }

    public static void runSpecialistCycle(
        ServerLevel level,
        WorkforceState.StationData data,
        SpecialistCatalog.SpecialistDef def
    ) {
        data.cyclesCompleted++;
        Container chest = nearestContainer(level, data.pos, 8);
        BlockPos p = data.pos;

        switch (def.id()) {
            case "master_miner" -> {
                int spacing = Math.max(4, parseInt(data.params.getOrDefault("torch_spacing", "7"), 7));
                if (data.cyclesCompleted % spacing == 0) {
                    BlockPos tp = p.offset(data.cyclesCompleted / spacing, 0, 0);
                    if (level.getBlockState(tp).isAir()) level.setBlock(tp, vanillaBlock("torch").defaultBlockState(), 3);
                }
                depositItem(chest, "cobblestone", 2);
                data.lastStatus = "Hauled stone + checked shaft (cycle #" + data.cyclesCompleted + ").";
            }
            case "road_engineer" -> {
                String style = data.params.getOrDefault("style", "Cobble Road");
                String blockPath = style.contains("Rail") ? "rail" : style.contains("Brick") ? "stone_bricks" : "cobblestone";
                BlockPos step = p.offset(data.cyclesCompleted % 12, -1, 2);
                level.setBlock(step, vanillaBlock(blockPath).defaultBlockState(), 3);
                data.lastStatus = "Laid " + style + " segment #" + data.cyclesCompleted + ".";
            }
            case "landscape_architect" -> {
                String palette = data.params.getOrDefault("biome_palette", "Plains Grass");
                String blockPath = palette.contains("Desert") ? "sand" : palette.contains("Taiga") ? "moss_block" : "grass_block";
                BlockPos gp = p.offset((data.cyclesCompleted % 5) - 2, -1, ((data.cyclesCompleted / 5) % 5) - 2);
                level.setBlock(gp, vanillaBlock(blockPath).defaultBlockState(), 3);
                data.lastStatus = "Graded patch with " + palette + ".";
            }
            case "redstone_machinist" -> {
                BlockPos lp = p.offset(0, 2, 0);
                if (level.getBlockState(lp).isAir()) level.setBlock(lp, vanillaBlock("redstone_lamp").defaultBlockState(), 3);
                data.lastStatus = "Checked " + data.params.getOrDefault("contraption", "module") + " wiring.";
            }
            case "lumberjack" -> {
                depositItem(chest, "oak_log", 2);
                if ("true".equals(data.params.getOrDefault("auto_replant", "true"))) {
                    BlockPos sp = p.offset(2, 0, 2);
                    if (level.getBlockState(sp).isAir()) level.setBlock(sp, vanillaBlock("oak_sapling").defaultBlockState(), 3);
                }
                data.lastStatus = "Harvested grove logs & checked sapling replant.";
            }
            case "quartermaster" -> {
                data.lastStatus = "Synced supply routes (" + data.params.getOrDefault("priority", "Depots First") + ").";
            }
            case "shipwright" -> {
                BlockPos dp = p.offset(data.cyclesCompleted % 6, -1, 3);
                if (level.getBlockState(dp).isAir()) level.setBlock(dp, vanillaBlock("spruce_planks").defaultBlockState(), 3);
                data.lastStatus = "Framed " + data.params.getOrDefault("blueprint", "Timber Pier") + " section.";
            }
            case "master_baker" -> {
                String recipe = data.params.getOrDefault("recipe_queue", "Bread");
                String item = recipe.contains("Pie") ? "pumpkin_pie" : recipe.contains("Stew") ? "mushroom_stew" : "bread";
                depositItem(chest, item, 1);
                data.lastStatus = "Baked 1x " + recipe + " into nearby storage.";
            }
            case "town_banker" -> {
                WorkforceState.villageTreasuryEmeralds += 1;
                depositItem(chest, "emerald", 1);
                data.lastStatus = "Treasury: " + WorkforceState.villageTreasuryEmeralds + " emeralds.";
            }
            case "postal_carrier" -> {
                data.lastStatus = "Dispatched mail to " + data.params.getOrDefault("destination", "Town Square") + ".";
            }
            case "beekeeper" -> {
                depositItem(chest, "honeycomb", 1);
                data.lastStatus = "Harvested honeycomb & tended hives calmly.";
            }
            case "fisherman_captain" -> {
                depositItem(chest, (data.cyclesCompleted % 3 == 0) ? "salmon" : "cod", 1);
                data.lastStatus = "Deposited harbor catch (#" + data.cyclesCompleted + ").";
            }
            case "herbalist" -> {
                int r = parseInt(data.params.getOrDefault("heal_radius", "14"), 14);
                AABB box = new AABB(p).inflate(r);
                List<Player> players = level.getEntitiesOfClass(Player.class, box);
                for (Player pl : players) {
                    if (pl.getHealth() < pl.getMaxHealth()) pl.heal(2.0F);
                }
                data.lastStatus = "Brewed " + data.params.getOrDefault("potion_queue", "Healing Tonic") + " & tended clinic.";
            }
            case "master_gardener" -> {
                BlockPos fp = p.offset(1, 0, (data.cyclesCompleted % 4) - 1);
                if (level.getBlockState(fp).isAir()) level.setBlock(fp, vanillaBlock("poppy").defaultBlockState(), 3);
                data.lastStatus = "Tended " + data.params.getOrDefault("layout", "Mixed Conservatory") + " beds.";
            }
            case "siege_tinker" -> {
                depositItem(chest, "arrow", 2);
                data.lastStatus = "Maintained defenses (" + data.params.getOrDefault("target_filter", "Hostile Mobs") + ").";
            }
            case "scout_guide" -> {
                data.lastStatus = "Patrol logged (" + data.params.getOrDefault("biome_focus", "Villages & Ruins") + ").";
            }
            case "archivist" -> {
                depositItem(chest, "paper", 1);
                data.lastStatus = "Catalogued archive (" + data.params.getOrDefault("label_rule", "By Guild") + ").";
            }
            case "alchemist" -> {
                data.lastStatus = "Prepared " + data.params.getOrDefault("enchant_choice", "Unbreaking I") + " station charge.";
            }
        }

        if (VillageWorkforceMod.ENABLE_PARTICLES) {
            level.sendParticles(
                ParticleTypes.HAPPY_VILLAGER,
                p.getX() + 0.5, p.getY() + 1.1, p.getZ() + 0.5,
                2, 0.25, 0.2, 0.25, 0.01
            );
        }
    }
}
