package com.example.grandarchitect;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class MonumentCatalog {
    private static final Map<String, MonumentBlueprint> REGISTRY = new LinkedHashMap<>();
    private static final Map<String, MonumentBlueprint> CUSTOM = new LinkedHashMap<>();

    private MonumentCatalog() {}

    public static void registerDefaults() {
        REGISTRY.clear();
        if (GrandArchitectMod.ENABLE_CASTLES) {
            register(buildKeep("stone_keep", "Stone Keep", "castles", 17, 17, 16));
            register(buildCurtainWall("curtain_wall", "Curtain Wall Segment", "castles", 18, 7, 10));
            register(buildGatehouse("gatehouse_bastion", "Gatehouse Bastion", "castles", 15, 11, 13));
        }
        if (GrandArchitectMod.ENABLE_CATHEDRALS) {
            register(buildCathedral("grand_cathedral", "Grand Cathedral", "cathedrals", 17, 25, 18));
            register(buildHall("guild_great_hall", "Guild Great Hall", "cathedrals", 15, 21, 12));
            register(buildArchive("royal_archive", "Royal Archive Library", "cathedrals", 15, 15, 13));
        }
        if (GrandArchitectMod.ENABLE_BRIDGES) {
            register(buildBridge("arched_bridge", "Arched River Bridge", "bridges", 9, 25, 9));
            register(buildAqueduct("stone_aqueduct", "Stone Aqueduct Span", "bridges", 7, 23, 12));
            register(buildLighthouse("coastal_lighthouse", "Coastal Lighthouse", "bridges", 11, 11, 24));
        }
        if (GrandArchitectMod.ENABLE_PLAZAS) {
            register(buildMarketPlaza("market_plaza", "Grand Market Plaza", "plazas", 19, 19, 8));
            register(buildTownQuarter("walled_town_quarter", "Walled Town Quarter", "plazas", 21, 21, 12));
        }
    }

    private static void register(MonumentBlueprint bp) {
        REGISTRY.put(bp.id, bp);
    }

    public static void replaceCustom(List<MonumentBlueprint> list) {
        CUSTOM.clear();
        for (MonumentBlueprint bp : list) CUSTOM.put(bp.id, bp);
    }

    public static MonumentBlueprint get(String id) {
        MonumentBlueprint custom = CUSTOM.get(id);
        if (custom != null) return custom;
        MonumentBlueprint builtIn = REGISTRY.get(id);
        if (builtIn != null) return builtIn;
        return REGISTRY.values().stream().findFirst().orElse(null);
    }

    public static Collection<MonumentBlueprint> all() {
        List<MonumentBlueprint> out = new ArrayList<>(REGISTRY.values());
        out.addAll(CUSTOM.values());
        return out;
    }

    public static List<BlueprintPhase> emptyFourPhases(String a, String b, String c, String d) {
        return List.of(
            new BlueprintPhase(0, a),
            new BlueprintPhase(1, b),
            new BlueprintPhase(2, c),
            new BlueprintPhase(3, d)
        );
    }

    private static int sector(int x, int z, int w, int l) {
        return (x >= w / 2 ? 1 : 0) + (z >= l / 2 ? 2 : 0);
    }

    private static MonumentBlueprint buildKeep(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Clearing & Plinth", "Curtain Walls & Towers", "Battlements & Roof", "Floors & Braziers");
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                p.get(0).add(x, 0, z, "minecraft:stone_bricks", sector(x, z, w, l));
                boolean outer = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                boolean corner = (x <= 3 || x >= w - 4) && (z <= 3 || z >= l - 4);
                for (int y = 1; y <= h - 3; y++) {
                    if (corner && (x == 0 || x == 3 || x == w - 4 || x == w - 1 || z == 0 || z == 3 || z == l - 4 || z == l - 1)) {
                        p.get(1).add(x, y, z, "minecraft:cobblestone", sector(x, z, w, l));
                    } else if (outer && !(z == 0 && x >= w / 2 - 1 && x <= w / 2 + 1 && y <= 4)) {
                        p.get(1).add(x, y, z, (y == 6 && (x + z) % 4 == 0) ? "minecraft:iron_bars" : "minecraft:stone_bricks", sector(x, z, w, l));
                    }
                }
                if (outer) {
                    p.get(2).add(x, h - 2, z, "minecraft:stone_brick_wall", sector(x, z, w, l));
                    if ((x + z) % 2 == 0) p.get(2).add(x, h - 1, z, "minecraft:stone_bricks", sector(x, z, w, l));
                } else {
                    p.get(2).add(x, h - 3, z, "minecraft:spruce_planks", sector(x, z, w, l));
                }
                if ((x == 4 || x == w - 5) && (z == 4 || z == l - 5)) {
                    p.get(3).add(x, 1, z, "minecraft:campfire", sector(x, z, w, l));
                    p.get(3).add(x, h - 2, z, "minecraft:lantern", sector(x, z, w, l));
                }
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildCurtainWall(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Foundation Trench", "Ashlar Wall Core", "Wallwalk & Merlons", "Torches & Slits");
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                p.get(0).add(x, 0, z, "minecraft:cobblestone", sector(x, z, w, l));
                boolean face = z == 0 || z == l - 1;
                for (int y = 1; y <= h - 3; y++) {
                    if (face) p.get(1).add(x, y, z, "minecraft:stone_bricks", sector(x, z, w, l));
                }
                p.get(2).add(x, h - 2, z, "minecraft:stone_bricks", sector(x, z, w, l));
                if (face && x % 2 == 0) p.get(2).add(x, h - 1, z, "minecraft:stone_brick_wall", sector(x, z, w, l));
                if (face && x % 5 == 2) p.get(3).add(x, h - 1, z, "minecraft:lantern", sector(x, z, w, l));
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildGatehouse(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Gate Roadbed", "Twin Flanking Towers", "Portcullis Arch", "Lanterns & Guard Walk");
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                boolean arch = x >= w / 2 - 2 && x <= w / 2 + 2;
                p.get(0).add(x, 0, z, arch ? "minecraft:cobblestone" : "minecraft:stone_bricks", sector(x, z, w, l));
                if (!arch && (x == 0 || x == 4 || x == w - 5 || x == w - 1 || z == 0 || z == l - 1)) {
                    for (int y = 1; y <= h - 2; y++) p.get(1).add(x, y, z, "minecraft:stone_bricks", sector(x, z, w, l));
                }
                if (arch && z == l / 2) {
                    p.get(2).add(x, 5, z, "minecraft:iron_bars", sector(x, z, w, l));
                    p.get(2).add(x, 6, z, "minecraft:stone_bricks", sector(x, z, w, l));
                }
                if (x == 0 || x == w - 1) p.get(2).add(x, h - 1, z, "minecraft:stone_brick_wall", sector(x, z, w, l));
                if ((x == w / 2 - 3 || x == w / 2 + 3) && (z == 0 || z == l - 1)) {
                    p.get(3).add(x, 4, z, "minecraft:lantern", sector(x, z, w, l));
                }
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildCathedral(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Cruciform Foundation", "Nave Pillars & Glass", "Vaulted Roof & Spire", "Pews & Chandeliers");
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                p.get(0).add(x, 0, z, "minecraft:polished_andesite", sector(x, z, w, l));
                boolean wall = x == 1 || x == w - 2 || z == 1 || z == l - 2;
                if (wall) {
                    for (int y = 1; y <= h - 6; y++) {
                        boolean window = y >= 4 && y <= 8 && (x + z) % 3 == 0;
                        p.get(1).add(x, y, z, window ? "minecraft:glass" : "minecraft:stone_bricks", sector(x, z, w, l));
                    }
                }
                int dist = Math.abs(x - w / 2);
                int roofY = h - 5 + Math.max(0, 4 - dist / 2);
                if (x >= 1 && x <= w - 2 && z >= 1 && z <= l - 2) {
                    p.get(2).add(x, roofY, z, "minecraft:deepslate_bricks", sector(x, z, w, l));
                }
                if (x == w / 2 && (z == 2 || z == l - 3)) {
                    for (int y = h - 4; y < h; y++) p.get(2).add(x, y, z, "minecraft:deepslate_brick_wall", sector(x, z, w, l));
                }
                if (z % 4 == 0 && z > 4 && z < l - 4 && (x == 4 || x == w - 5)) {
                    p.get(3).add(x, 1, z, "minecraft:oak_stairs", sector(x, z, w, l));
                    p.get(3).add(x, h - 7, z, "minecraft:lantern", sector(x, z, w, l));
                }
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildHall(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Stone Terrace", "Timber-Framed Walls", "Gabled Truss Roof", "Tables & Hearth");
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                p.get(0).add(x, 0, z, "minecraft:stone_bricks", sector(x, z, w, l));
                boolean wall = x == 1 || x == w - 2 || z == 1 || z == l - 2;
                if (wall) {
                    for (int y = 1; y <= h - 4; y++) {
                        boolean post = (x == 1 || x == w - 2) && z % 4 == 1;
                        p.get(1).add(x, y, z, post ? "minecraft:spruce_log" : "minecraft:oak_planks", sector(x, z, w, l));
                    }
                }
                int roofY = Math.min(h - 1, h - 3 + Math.max(0, 3 - Math.abs(x - w / 2) / 2));
                p.get(2).add(x, roofY, z, "minecraft:spruce_planks", sector(x, z, w, l));
                if (x == w / 2 && z > 4 && z < l - 4 && z % 3 == 0) {
                    p.get(3).add(x, 1, z, "minecraft:oak_fence", sector(x, z, w, l));
                    p.get(3).add(x, h - 4, z, "minecraft:lantern", sector(x, z, w, l));
                }
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildArchive(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Rotunda Floor", "Colonnade & Windows", "Dome Lantern Roof", "Shelves & Lamps");
        int cx = w / 2, cz = l / 2;
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                double d = Math.hypot(x - cx, z - cz);
                if (d > w / 2.0) continue;
                p.get(0).add(x, 0, z, "minecraft:quartz_block", sector(x, z, w, l));
                if (d >= w / 2.0 - 1.2) {
                    for (int y = 1; y <= h - 4; y++) {
                        p.get(1).add(x, y, z, (y % 2 == 0 && (x + z) % 3 == 0) ? "minecraft:glass" : "minecraft:stone_bricks", sector(x, z, w, l));
                    }
                }
                int domeY = Math.min(h - 1, h - 3 + (int) Math.max(0, 3 - d / 2.2));
                p.get(2).add(x, domeY, z, "minecraft:deepslate_tiles", sector(x, z, w, l));
                if (d >= 2.5 && d <= 3.5 && (x == cx || z == cz)) {
                    p.get(3).add(x, 1, z, "minecraft:bookshelf", sector(x, z, w, l));
                    p.get(3).add(x, 2, z, "minecraft:lantern", sector(x, z, w, l));
                }
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildBridge(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Pier Footings", "Stone Arches", "Parapet Balustrade", "Lamps & Paving");
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                boolean pier = z == 0 || z == l / 2 || z == l - 1;
                if (pier) {
                    for (int y = 0; y <= 4; y++) p.get(0).add(x, y, z, "minecraft:cobblestone", sector(x, z, w, l));
                }
                p.get(1).add(x, 5, z, "minecraft:stone_bricks", sector(x, z, w, l));
                if (x == 0 || x == w - 1) p.get(2).add(x, 6, z, "minecraft:stone_brick_wall", sector(x, z, w, l));
                if ((x == 0 || x == w - 1) && z % 6 == 0) {
                    p.get(3).add(x, 7, z, "minecraft:oak_fence", sector(x, z, w, l));
                    p.get(3).add(x, 8, z, "minecraft:lantern", sector(x, z, w, l));
                }
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildAqueduct(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Support Piers", "Arcade Arches", "Channel Trough", "Trim & Walk");
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                boolean pier = (x == 1 || x == w - 2) && z % 5 == 0;
                if (pier) {
                    for (int y = 0; y <= h - 3; y++) p.get(0).add(x, y, z, "minecraft:sandstone", sector(x, z, w, l));
                }
                p.get(1).add(x, h - 3, z, "minecraft:smooth_sandstone", sector(x, z, w, l));
                if (x == 1 || x == w - 2) p.get(2).add(x, h - 2, z, "minecraft:stone_bricks", sector(x, z, w, l));
                else if (x > 1 && x < w - 2) p.get(2).add(x, h - 2, z, "minecraft:water", sector(x, z, w, l));
                if ((x == 0 || x == w - 1) && z % 5 == 0) p.get(3).add(x, h - 1, z, "minecraft:lantern", sector(x, z, w, l));
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildLighthouse(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Breakwater Base", "Striped Tower", "Lantern Gallery", "Beacon & Stairs");
        int cx = w / 2, cz = l / 2;
        for (int y = 0; y < h; y++) {
            double r = Math.max(2.0, 4.5 - (y * 0.08));
            for (int x = 0; x < w; x++) {
                for (int z = 0; z < l; z++) {
                    double d = Math.hypot(x - cx, z - cz);
                    if (y <= 1 && d <= 5.0) p.get(0).add(x, y, z, "minecraft:cobblestone", sector(x, z, w, l));
                    else if (y > 1 && y < h - 4 && d >= r - 1.1 && d <= r) {
                        p.get(1).add(x, y, z, (y / 4) % 2 == 0 ? "minecraft:quartz_block" : "minecraft:terracotta", sector(x, z, w, l));
                    } else if (y == h - 4 && d <= 3.5) {
                        p.get(2).add(x, y, z, "minecraft:iron_block", sector(x, z, w, l));
                    } else if (y >= h - 3 && y < h - 1 && d >= 1.5 && d <= 2.3) {
                        p.get(2).add(x, y, z, "minecraft:glass", sector(x, z, w, l));
                    }
                }
            }
        }
        p.get(3).add(cx, h - 2, cz, "minecraft:glowstone", 0);
        p.get(3).add(cx, h - 1, cz, "minecraft:lantern", 0);
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildMarketPlaza(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Courtyard & Fountain", "Stall Pavilions", "Awnings & Pergolas", "Water & Lamps");
        int cx = w / 2, cz = l / 2;
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                p.get(0).add(x, 0, z, (x + z) % 2 == 0 ? "minecraft:cobblestone" : "minecraft:stone_bricks", sector(x, z, w, l));
                boolean corner = (x <= 3 || x >= w - 4) && (z <= 3 || z >= l - 4);
                if (corner && (x == 0 || x == 3 || x == w - 4 || x == w - 1) && (z == 0 || z == 3 || z == l - 4 || z == l - 1)) {
                    p.get(1).add(x, 1, z, "minecraft:oak_fence", sector(x, z, w, l));
                    p.get(1).add(x, 2, z, "minecraft:oak_fence", sector(x, z, w, l));
                }
                if (corner) p.get(2).add(x, 3, z, "minecraft:oak_slab", sector(x, z, w, l));
                if (Math.abs(x - cx) <= 1 && Math.abs(z - cz) <= 1) {
                    p.get(3).add(x, 1, z, (x == cx && z == cz) ? "minecraft:water" : "minecraft:stone_brick_wall", sector(x, z, w, l));
                }
                if ((x == 4 || x == w - 5) && (z == 4 || z == l - 5)) p.get(3).add(x, 1, z, "minecraft:lantern", sector(x, z, w, l));
            }
        }
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }

    private static MonumentBlueprint buildTownQuarter(String slug, String name, String cat, int w, int l, int h) {
        List<BlueprintPhase> p = emptyFourPhases("Street Grid", "Corner Townhouses", "Gable Roofs & Arch", "Courtyard Well & Lamps");
        int cx = w / 2, cz = l / 2;
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                p.get(0).add(x, 0, z, (x == cx || z == cz) ? "minecraft:dirt_path" : "minecraft:cobblestone", sector(x, z, w, l));
                boolean outerWall = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                if (outerWall && Math.abs(x - cx) > 1 && Math.abs(z - cz) > 1) {
                    for (int y = 1; y <= 4; y++) p.get(1).add(x, y, z, "minecraft:stone_bricks", sector(x, z, w, l));
                }
                boolean houseWall = ((x == 2 || x == 7 || x == w - 8 || x == w - 3) && (z >= 2 && z <= 7 || z >= l - 8 && z <= l - 3));
                if (houseWall) {
                    for (int y = 1; y <= 5; y++) p.get(1).add(x, y, z, "minecraft:oak_planks", sector(x, z, w, l));
                }
                if (((x >= 2 && x <= 7) || (x >= w - 8 && x <= w - 3)) && ((z >= 2 && z <= 7) || (z >= l - 8 && z <= l - 3))) {
                    p.get(2).add(x, 6, z, "minecraft:spruce_planks", sector(x, z, w, l));
                }
                if ((x == cx - 2 || x == cx + 2) && (z == cz - 2 || z == cz + 2)) {
                    p.get(3).add(x, 1, z, "minecraft:lantern", sector(x, z, w, l));
                }
            }
        }
        p.get(3).add(cx, 1, cz, "minecraft:water", 0);
        return new MonumentBlueprint(GrandArchitectMod.MOD_ID + ":" + slug, name, cat, w, l, h, p);
    }
}
