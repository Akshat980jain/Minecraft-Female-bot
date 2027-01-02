package com.example.villageworkforce;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.core.BlockPos;
import net.minecraft.server.MinecraftServer;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class WorkforceState {
    public static final class StationData {
        public final BlockPos pos;
        public final String specialistId;
        public String dimension = "minecraft:overworld";
        public boolean active = false;
        public int cyclesCompleted = 0;
        public String lastStatus = "Ready — configure controls and press Start.";
        public final Map<String, String> params = new LinkedHashMap<>();
        public transient BlockPos currentWorkTarget = null;
        public transient long manualWorkUntilTick = 0L;

        public StationData(BlockPos pos, String specialistId) {
            this.pos = pos.immutable();
            this.specialistId = specialistId;
            SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(specialistId);
            for (SpecialistCatalog.ControlDef c : def.controls()) {
                this.params.put(c.id(), c.defaultValue());
            }
        }
    }

    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Map<BlockPos, StationData> STATIONS = new ConcurrentHashMap<>();
    private static final Set<UUID> PAUSED_WORKERS = ConcurrentHashMap.newKeySet();
    public static int villageTreasuryEmeralds = 0;

    private WorkforceState() {}

    public static Collection<StationData> allStations() {
        return STATIONS.values();
    }

    public static StationData getOrCreate(BlockPos pos, String specialistId) {
        return STATIONS.computeIfAbsent(pos.immutable(), p -> new StationData(p, specialistId));
    }

    public static boolean isWorkerPaused(UUID id) {
        return PAUSED_WORKERS.contains(id);
    }

    public static boolean toggleWorkerPause(UUID id) {
        if (PAUSED_WORKERS.contains(id)) {
            PAUSED_WORKERS.remove(id);
            return false;
        }
        PAUSED_WORKERS.add(id);
        return true;
    }

    public static BlockPos findNearestStation(String specialistId, BlockPos from, int radius) {
        BlockPos best = null;
        double bestDist = radius * radius;
        for (StationData data : STATIONS.values()) {
            if (!data.specialistId.equals(specialistId)) continue;
            double d = data.pos.distSqr(from);
            if (d <= bestDist) {
                bestDist = d;
                best = data.pos;
            }
        }
        return best;
    }

    public static String serializeParams(StationData data) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> e : data.params.entrySet()) {
            if (!sb.isEmpty()) sb.append(';');
            sb.append(e.getKey()).append('=').append(e.getValue());
        }
        return sb.toString();
    }

    public static Map<String, String> parseParams(String packed) {
        Map<String, String> out = new LinkedHashMap<>();
        if (packed == null || packed.isEmpty()) return out;
        for (String pair : packed.split(";")) {
            int eq = pair.indexOf('=');
            if (eq > 0) out.put(pair.substring(0, eq), pair.substring(eq + 1));
        }
        return out;
    }

    private static Path stateFile() {
        return FabricLoader.getInstance().getConfigDir().resolve(VillageWorkforceMod.MOD_ID).resolve("state.json");
    }

    public static void load(MinecraftServer server) {
        STATIONS.clear();
        PAUSED_WORKERS.clear();
        if (!VillageWorkforceMod.ENABLE_PERSISTENCE) return;
        Path file = stateFile();
        if (!Files.exists(file)) return;
        try {
            JsonObject root = JsonParser.parseString(Files.readString(file)).getAsJsonObject();
            villageTreasuryEmeralds = root.has("treasury") ? root.get("treasury").getAsInt() : 0;
            JsonArray pausedArr = root.getAsJsonArray("pausedWorkers");
            if (pausedArr != null) {
                for (JsonElement el : pausedArr) {
                    PAUSED_WORKERS.add(UUID.fromString(el.getAsString()));
                }
            }
            JsonArray arr = root.getAsJsonArray("stations");
            if (arr != null) {
                for (JsonElement el : arr) {
                    JsonObject o = el.getAsJsonObject();
                    BlockPos pos = new BlockPos(o.get("x").getAsInt(), o.get("y").getAsInt(), o.get("z").getAsInt());
                    StationData data = new StationData(pos, o.get("specialistId").getAsString());
                    if (o.has("dim")) data.dimension = o.get("dim").getAsString();
                    data.active = o.has("active") && o.get("active").getAsBoolean();
                    data.cyclesCompleted = o.has("cycles") ? o.get("cycles").getAsInt() : 0;
                    if (o.has("status")) data.lastStatus = o.get("status").getAsString();
                    if (o.has("params")) {
                        for (Map.Entry<String, JsonElement> e : o.getAsJsonObject("params").entrySet()) {
                            data.params.put(e.getKey(), e.getValue().getAsString());
                        }
                    }
                    STATIONS.put(pos, data);
                }
            }
        } catch (Exception ex) {
            VillageWorkforceMod.LOGGER.warn("Could not read workforce state.json: {}", ex.getMessage());
        }
    }

    public static void saveAndClear(MinecraftServer server) {
        if (VillageWorkforceMod.ENABLE_PERSISTENCE) {
            try {
                Path file = stateFile();
                Files.createDirectories(file.getParent());
                JsonObject root = new JsonObject();
                root.addProperty("treasury", villageTreasuryEmeralds);
                JsonArray pausedArr = new JsonArray();
                for (UUID id : PAUSED_WORKERS) pausedArr.add(id.toString());
                root.add("pausedWorkers", pausedArr);
                JsonArray arr = new JsonArray();
                for (StationData d : STATIONS.values()) {
                    JsonObject o = new JsonObject();
                    o.addProperty("x", d.pos.getX());
                    o.addProperty("y", d.pos.getY());
                    o.addProperty("z", d.pos.getZ());
                    o.addProperty("dim", d.dimension);
                    o.addProperty("specialistId", d.specialistId);
                    o.addProperty("active", d.active);
                    o.addProperty("cycles", d.cyclesCompleted);
                    o.addProperty("status", d.lastStatus);
                    JsonObject p = new JsonObject();
                    for (Map.Entry<String, String> e : d.params.entrySet()) p.addProperty(e.getKey(), e.getValue());
                    o.add("params", p);
                    arr.add(o);
                }
                root.add("stations", arr);
                Files.writeString(file, GSON.toJson(root));
            } catch (IOException ex) {
                VillageWorkforceMod.LOGGER.warn("Could not save workforce state.json: {}", ex.getMessage());
            }
        }
        STATIONS.clear();
        PAUSED_WORKERS.clear();
    }
}
