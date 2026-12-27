package com.example.villagecharter;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BedBlock;
import net.minecraft.world.phys.AABB;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public final class VillageCharterService {
    private static final Map<ResourceKey<Level>, Set<BlockPos>> TOWN_HALLS = new ConcurrentHashMap<>();
    private static final Map<ResourceKey<Level>, Map<BlockPos, String>> DOOR_CLAIMS = new ConcurrentHashMap<>();
    private static final String[] HOUSEHOLD_NAMES = {
        "Oakridge", "Meadowbrook", "Sunhearth", "Cobblecrest", "Pinegate", "Honeywell"
    };

    private VillageCharterService() {}

    public static void registerTownHall(ServerLevel level, BlockPos pos) {
        TOWN_HALLS.computeIfAbsent(level.dimension(), k -> ConcurrentHashMap.newKeySet()).add(pos.immutable());
    }

    public static String evaluateTierName(int population, int beds) {
        if (population >= 26 && beds >= 26) return "City";
        if (population >= 14 && beds >= 14) return "Town";
        if (population >= 6 && beds >= 6) return "Village";
        return "Hamlet";
    }

    public static int computeBorderRadius(int population, int beds) {
        int bonus = 0;
        if (population >= 26 && beds >= 26) bonus = 64;
        else if (population >= 14 && beds >= 14) bonus = 36;
        else if (population >= 6 && beds >= 6) bonus = 16;
        return Math.min(VillageCharterMod.MAX_BORDER_RADIUS, VillageCharterMod.BASE_BORDER_RADIUS + bonus);
    }

    public static int countNearbyBeds(ServerLevel level, BlockPos center, int radius) {
        int count = 0;
        int step = 2;
        for (int dx = -radius; dx <= radius; dx += step) {
            for (int dz = -radius; dz <= radius; dz += step) {
                for (int dy = -6; dy <= 6; dy++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    if (level.getBlockState(p).getBlock() instanceof BedBlock) {
                        count++;
                    }
                }
            }
        }
        return Math.max(0, count / 2);
    }

    public static void sendCharterReport(ServerLevel level, ServerPlayer player, BlockPos center) {
        int scan = 48;
        AABB box = new AABB(center).inflate(scan, 16, scan);
        List<Villager> villagers = level.getEntitiesOfClass(Villager.class, box);
        int population = villagers.size();
        int jobs = 0;
        int babies = 0;
        for (Villager v : villagers) {
            if (v.isBaby()) babies++;
            if (!v.getVillagerData().profession().is(net.minecraft.world.entity.npc.villager.VillagerProfession.NONE)) {
                jobs++;
            }
        }
        int beds = countNearbyBeds(level, center, 24);
        String tier = evaluateTierName(population, beds);
        int border = computeBorderRadius(population, beds);
        int claims = DOOR_CLAIMS.getOrDefault(level.dimension(), Map.of()).size();
        int happiness = Math.min(100, 45 + (beds >= population ? 25 : 0) + (jobs * 4) + (babies * 3));

        player.sendSystemMessage(Component.literal(
            "§6[Village Charter] §fTier: §e" + tier
                + " §7| Pop: §a" + population + " §7(" + babies + " babies)"
                + " §7| Jobs: §b" + jobs
                + " §7| Beds: §f" + beds
                + " §7| Happiness: §d" + happiness + "%"
                + " §7| Border: §6" + border + "m"
                + " §7| Claimed Homes: §f" + claims
        ));
    }

    public static void openCharterDashboard(ServerLevel level, ServerPlayer player, BlockPos center) {
        int scan = 48;
        AABB box = new AABB(center).inflate(scan, 16, scan);
        List<Villager> villagers = level.getEntitiesOfClass(Villager.class, box);
        int population = villagers.size();
        int jobs = 0;
        int babies = 0;
        for (Villager v : villagers) {
            if (v.isBaby()) babies++;
            if (!v.getVillagerData().profession().is(net.minecraft.world.entity.npc.villager.VillagerProfession.NONE)) {
                jobs++;
            }
        }
        int beds = countNearbyBeds(level, center, 24);
        String tier = evaluateTierName(population, beds);
        int border = computeBorderRadius(population, beds);
        int claims = DOOR_CLAIMS.getOrDefault(level.dimension(), Map.of()).size();
        int happiness = Math.min(100, 45 + (beds >= population ? 25 : 0) + (jobs * 4) + (babies * 3));
        ModScreenHandlers.DashboardPayload payload = new ModScreenHandlers.DashboardPayload(
            center.immutable(), tier, population, babies, jobs, beds, happiness, border, claims
        );
        player.openMenu(new net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider<ModScreenHandlers.DashboardPayload>() {
            @Override
            public ModScreenHandlers.DashboardPayload getScreenOpeningData(ServerPlayer sp) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal("Town Charter Dashboard");
            }

            @Override
            public net.minecraft.world.inventory.AbstractContainerMenu createMenu(int syncId, net.minecraft.world.entity.player.Inventory playerInv, net.minecraft.world.entity.player.Player p) {
                return new CharterDashboardScreenHandler(syncId, playerInv, payload);
            }
        });
    }

    public static void toggleDoorClaim(ServerLevel level, ServerPlayer player, BlockPos pos) {
        Map<BlockPos, String> claims = DOOR_CLAIMS.computeIfAbsent(level.dimension(), k -> new ConcurrentHashMap<>());
        BlockPos key = pos.immutable();
        if (claims.containsKey(key)) {
            String removed = claims.remove(key);
            player.sendSystemMessage(Component.literal("§e[Homes] §fReleased door claim for §6" + removed + " Household§f."));
            return;
        }
        int idx = Math.abs(key.hashCode()) % HOUSEHOLD_NAMES.length;
        String household = HOUSEHOLD_NAMES[idx];
        claims.put(key, household);
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, key.getX() + 0.5, key.getY() + 1.2, key.getZ() + 0.5, 6, 0.3, 0.3, 0.3, 0.02);
        player.sendSystemMessage(Component.literal("§a[Homes] §fClaimed door for the §6" + household + " Household§f!"));
    }

    public static int getClaimCount(ServerLevel level) {
        return DOOR_CLAIMS.getOrDefault(level.dimension(), Map.of()).size();
    }

    public static void pulseBorders(ServerLevel level, BlockPos center, int radius) {
        int points = 24;
        for (int i = 0; i < points; i++) {
            double angle = (Math.PI * 2.0 * i) / points;
            double x = center.getX() + 0.5 + Math.cos(angle) * radius;
            double z = center.getZ() + 0.5 + Math.sin(angle) * radius;
            double y = center.getY() + 1.5;
            level.sendParticles(ParticleTypes.END_ROD, x, y, z, 2, 0.1, 0.6, 0.1, 0.01);
        }
    }

    public static void tickLevel(ServerLevel level, long serverTicks) {
        if (!VillageCharterMod.ENABLE_TERRITORY_BORDERS) return;
        Set<BlockPos> halls = TOWN_HALLS.get(level.dimension());
        if (halls == null || halls.isEmpty()) return;
        if (serverTicks % 160 != 0) return;
        for (BlockPos pos : halls) {
            if (!level.isLoaded(pos)) continue;
            level.sendParticles(ParticleTypes.WAX_ON, pos.getX() + 0.5, pos.getY() + 1.3, pos.getZ() + 0.5, 3, 0.3, 0.2, 0.3, 0.01);
        }
    }
}
