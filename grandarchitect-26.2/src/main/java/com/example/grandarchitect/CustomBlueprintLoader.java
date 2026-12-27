package com.example.grandarchitect;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

public final class CustomBlueprintLoader {
    private CustomBlueprintLoader() {}

    public static Path blueprintsDir() {
        return FabricLoader.getInstance().getConfigDir().resolve(GrandArchitectMod.MOD_ID).resolve("blueprints");
    }

    public static int reloadAll() {
        Path dir = blueprintsDir();
        try {
            Files.createDirectories(dir);
        } catch (IOException ex) {
            GrandArchitectMod.LOGGER.warn("Could not create blueprints dir: {}", ex.getMessage());
            return 0;
        }
        List<MonumentBlueprint> loaded = new ArrayList<>();
        try (Stream<Path> stream = Files.list(dir)) {
            stream.filter(p -> p.toString().endsWith(".json")).forEach(path -> {
                try {
                    MonumentBlueprint bp = parseFile(path);
                    if (bp != null) loaded.add(bp);
                } catch (Exception ex) {
                    GrandArchitectMod.LOGGER.warn("Skipped invalid blueprint {}: {}", path.getFileName(), ex.getMessage());
                }
            });
        } catch (IOException ex) {
            GrandArchitectMod.LOGGER.warn("Failed reading blueprints dir: {}", ex.getMessage());
        }
        MonumentCatalog.replaceCustom(loaded);
        return loaded.size();
    }

    private static MonumentBlueprint parseFile(Path path) throws IOException {
        String raw = Files.readString(path);
        JsonObject root = JsonParser.parseString(raw).getAsJsonObject();
        String name = root.get("name").getAsString().trim();
        int width = root.get("width").getAsInt();
        int length = root.get("length").getAsInt();
        int height = root.get("height").getAsInt();
        int max = GrandArchitectMod.MAX_CUSTOM_DIM;
        if (width < 1 || length < 1 || height < 1 || width > max || length > max || height > max) {
            throw new IllegalArgumentException("Dimensions out of bounds (max " + max + ")");
        }
        Map<String, String> palette = new LinkedHashMap<>();
        for (Map.Entry<String, JsonElement> e : root.getAsJsonObject("palette").entrySet()) {
            String blockId = e.getValue().getAsString();
            Identifier parsed = Identifier.tryParse(blockId);
            if (parsed == null || !BuiltInRegistries.BLOCK.containsKey(parsed)) {
                throw new IllegalArgumentException("Unknown block ID: " + blockId);
            }
            palette.put(e.getKey(), blockId);
        }
        List<BlueprintPhase> phases = MonumentCatalog.emptyFourPhases("Phase 1: Foundation", "Phase 2: Structure", "Phase 3: Roofing", "Phase 4: Finishing");
        JsonArray blocks = root.getAsJsonArray("blocks");
        for (JsonElement el : blocks) {
            JsonObject b = el.getAsJsonObject();
            int x = b.get("x").getAsInt();
            int y = b.get("y").getAsInt();
            int z = b.get("z").getAsInt();
            if (x < 0 || x >= width || y < 0 || y >= height || z < 0 || z >= length) continue;
            String blockId = palette.get(b.get("key").getAsString());
            if (blockId == null) continue;
            int pIdx = b.has("phase") ? Math.clamp(b.get("phase").getAsInt(), 0, 3) : 0;
            int sector = (x >= width / 2 ? 1 : 0) + (z >= length / 2 ? 2 : 0);
            phases.get(pIdx).add(x, y, z, blockId, sector);
        }
        String slug = path.getFileName().toString().replace(".json", "").toLowerCase().replaceAll("[^a-z0-9_]", "_");
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":custom_" + slug, name, "custom", width, length, height, phases);
    }
}
