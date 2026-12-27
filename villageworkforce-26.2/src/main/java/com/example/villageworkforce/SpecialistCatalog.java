package com.example.villageworkforce;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class SpecialistCatalog {
    public record ControlDef(
        String id,
        String label,
        String type,
        int min,
        int max,
        String unit,
        List<String> options,
        String defaultValue
    ) {}

    public record SpecialistDef(
        String id,
        String name,
        String subtitle,
        String guild,
        String workstationId,
        String workstationName,
        int accentArgb,
        int guildArgb,
        String primaryAction,
        String secondaryAction,
        String summary,
        List<ControlDef> controls
    ) {}

    private static final Map<String, SpecialistDef> BY_ID = new LinkedHashMap<>();
    private static final Map<String, SpecialistDef> BY_WORKSTATION = new LinkedHashMap<>();

    private SpecialistCatalog() {}

    static {
        register(new SpecialistDef(
            "master_miner", "Master Miner", "Quarry Foreman", "engineering",
            "quarry_bench", "Quarry Bench",
            0xFF9A6324, 0xFFB45309,
            "Excavate Cycle", "Place Support",
            "Digs phased strip mines, stair shafts, and ore tunnels with support beams, torches, and chest hauling.",
            List.of(
                new ControlDef("tunnel_depth", "Tunnel Depth", "slider", 8, 64, "blk", List.of(), "24"),
                new ControlDef("tunnel_width", "Tunnel Width", "slider", 2, 5, "blk", List.of(), "3"),
                new ControlDef("torch_spacing", "Torch Spacing", "slider", 4, 12, "blk", List.of(), "7"),
                new ControlDef("loot_filter", "Loot Filter", "select", 0, 0, "", List.of("All", "Ores Only", "Stone & Ores"), "Stone & Ores")
            )
        ));
        register(new SpecialistDef(
            "road_engineer", "Road & Rail Engineer", "Transit Builder", "engineering",
            "survey_desk", "Survey Desk",
            0xFFB45309, 0xFFB45309,
            "Lay Segment", "Check Materials",
            "Lays roads, bridges, streetlamps, and powered minecart rail lines between marked points.",
            List.of(
                new ControlDef("route_mode", "Route Selector", "select", 0, 0, "", List.of("North-South", "East-West", "Between Markers"), "Between Markers"),
                new ControlDef("style", "Style Picker", "select", 0, 0, "", List.of("Cobble Road", "Brick Walkway", "Powered Rail"), "Cobble Road"),
                new ControlDef("slope_mode", "Slope Mode", "toggle", 0, 0, "", List.of(), "true"),
                new ControlDef("segment_length", "Segment Length", "slider", 4, 24, "blk", List.of(), "12")
            )
        ));
        register(new SpecialistDef(
            "landscape_architect", "Landscape Architect", "Terraformer", "engineering",
            "grading_table", "Grading Table",
            0xFF65A30D, 0xFFB45309,
            "Grade Area", "Preview Bounds",
            "Levels hills, fills valleys, digs ponds or channels, and plants hedges or flower paths.",
            List.of(
                new ControlDef("target_y", "Target Y-Level", "slider", -32, 160, "Y", List.of(), "64"),
                new ControlDef("brush_shape", "Brush Shape", "select", 0, 0, "", List.of("Square", "Circle", "Path Ribbon"), "Circle"),
                new ControlDef("biome_palette", "Biome Palette", "select", 0, 0, "", List.of("Plains Grass", "Taiga Moss", "Desert Sand"), "Plains Grass"),
                new ControlDef("brush_radius", "Radius", "slider", 3, 16, "blk", List.of(), "7")
            )
        ));
        register(new SpecialistDef(
            "redstone_machinist", "Redstone Machinist", "Automation Tech", "engineering",
            "wiring_bench", "Wiring Bench",
            0xFFDC2626, 0xFFB45309,
            "Build Module", "Repair Scan",
            "Assembles auto-doors, item sorters, lighting sensors, and crop harvesters from staged chests.",
            List.of(
                new ControlDef("contraption", "Contraption", "select", 0, 0, "", List.of("Night Lamp Array", "Auto Iron Door", "Chest Sorter"), "Night Lamp Array"),
                new ControlDef("timing_ticks", "Timing Slider", "slider", 1, 20, "t", List.of(), "4"),
                new ControlDef("auto_repair", "Auto Repair Scan", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
        register(new SpecialistDef(
            "lumberjack", "Lumberjack", "Forester", "engineering",
            "chopping_block", "Chopping Block",
            0xFF78350F, 0xFFB45309,
            "Harvest Grove", "Replant Saplings",
            "Fells marked tree groves, collects logs, apples, and sticks, and replants saplings automatically.",
            List.of(
                new ControlDef("grove_radius", "Grove Radius", "slider", 6, 28, "blk", List.of(), "14"),
                new ControlDef("wood_filter", "Wood Type", "select", 0, 0, "", List.of("All Woods", "Oak", "Spruce", "Birch"), "All Woods"),
                new ControlDef("auto_replant", "Auto-Replant", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
        register(new SpecialistDef(
            "quartermaster", "Quartermaster", "Supply Courier", "logistics",
            "ledger_chest", "Ledger Chest",
            0xFF1D4ED8, 0xFF1D4ED8,
            "Run Transfer", "Audit Stock",
            "Transfers blocks and food automatically between farms, mines, and construction Supply Depots.",
            List.of(
                new ControlDef("whitelist", "Item Whitelist", "select", 0, 0, "", List.of("Building Blocks", "Food & Crops", "Ores & Ingots", "All Items"), "Building Blocks"),
                new ControlDef("priority", "Priority Order", "select", 0, 0, "", List.of("Depots First", "Ovens First", "Balanced"), "Depots First"),
                new ControlDef("stock_threshold", "Min Stock Reserve", "slider", 0, 128, "qty", List.of(), "32"),
                new ControlDef("routes_enabled", "Route Links Active", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
        register(new SpecialistDef(
            "shipwright", "Shipwright", "Harbor Master", "logistics",
            "drydock_table", "Drydock Table",
            0xFF0284C7, 0xFF1D4ED8,
            "Build Phase", "Inspect Hull",
            "Builds shoreline docks, piers, cargo barges, and fishing smacks in phased steps.",
            List.of(
                new ControlDef("blueprint", "Vessel/Dock Plan", "select", 0, 0, "", List.of("Timber Pier", "Fishing Smack", "Cargo Barge"), "Timber Pier"),
                new ControlDef("facing", "Facing", "select", 0, 0, "", List.of("N", "E", "S", "W"), "N"),
                new ControlDef("phased_build", "Phased Build Mode", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
        register(new SpecialistDef(
            "master_baker", "Master Baker", "Village Chef", "logistics",
            "brick_oven", "Brick Oven",
            0xFFC2410C, 0xFF1D4ED8,
            "Bake Batch", "Deliver Feast",
            "Cooks bread, pumpkin pie, and hearty stews from farm crops to feed workers and boost morale.",
            List.of(
                new ControlDef("recipe_queue", "Recipe Queue", "select", 0, 0, "", List.of("Bread", "Pumpkin Pie", "Mushroom Stew"), "Bread"),
                new ControlDef("banquet_goal", "Banquet Stock Goal", "slider", 8, 128, "qty", List.of(), "32"),
                new ControlDef("auto_deliver", "Deliver to Workers", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
        register(new SpecialistDef(
            "town_banker", "Town Banker", "Mintmaster", "logistics",
            "vault_counter", "Vault Counter",
            0xFF047857, 0xFF1D4ED8,
            "Settle Trades", "View Ledger",
            "Converts bulk village surplus into emeralds, tracks shared treasury balance, and manages orders.",
            List.of(
                new ControlDef("exchange_mode", "Exchange Rate", "select", 0, 0, "", List.of("Conservative (32:1)", "Balanced (20:1)", "Guild Discount (14:1)"), "Balanced (20:1)"),
                new ControlDef("order_type", "Order Queue", "select", 0, 0, "", List.of("Sell Surplus", "Buy Quartz/Glass", "Hold Treasury"), "Sell Surplus"),
                new ControlDef("reserve_goal", "Treasury Reserve", "slider", 4, 256, "em", List.of(), "32")
            )
        ));
        register(new SpecialistDef(
            "postal_carrier", "Postal Carrier", "Outpost Messenger", "logistics",
            "mail_rack", "Mail Rack",
            0xFF2563EB, 0xFF1D4ED8,
            "Dispatch Mail", "Check Route",
            "Delivers parcels, written orders, and coordinates between distant outposts and linked mailboxes.",
            List.of(
                new ControlDef("destination", "Outpost Address", "select", 0, 0, "", List.of("Town Square", "North Quarry", "Harbor Dock", "Watchtower"), "Town Square"),
                new ControlDef("priority_mail", "Express Dispatch", "toggle", 0, 0, "", List.of(), "false"),
                new ControlDef("max_stops", "Route Stops", "slider", 1, 8, "pts", List.of(), "4")
            )
        ));
        register(new SpecialistDef(
            "beekeeper", "Beekeeper", "Apiarist", "nature",
            "apiary_rack", "Apiary Rack",
            0xFFD97706, 0xFF15803D,
            "Harvest Hives", "Pollinate Crops",
            "Smokes hives safely, harvests honeycombs and honey bottles, and pollinates nearby crop rows.",
            List.of(
                new ControlDef("harvest_cap", "Harvest Cap", "slider", 4, 64, "qty", List.of(), "16"),
                new ControlDef("bottle_check", "Bottle Supply Check", "toggle", 0, 0, "", List.of(), "true"),
                new ControlDef("pollinate_radius", "Pollination Range", "slider", 4, 20, "blk", List.of(), "10")
            )
        ));
        register(new SpecialistDef(
            "fisherman_captain", "Fisherman Captain", "Master Angler", "nature",
            "tackle_bench", "Tackle Bench",
            0xFF0E7490, 0xFF15803D,
            "Cast Shift", "Repair Nets",
            "Works harbor shifts catching seafood and treasure into dockside barrels while maintaining nets.",
            List.of(
                new ControlDef("shift_mode", "Shift Schedule", "select", 0, 0, "", List.of("Daylight", "Dawn & Dusk", "Round-the-Clock"), "Daylight"),
                new ControlDef("bait_reserve", "Bait Stock Target", "slider", 4, 64, "qty", List.of(), "16"),
                new ControlDef("keep_treasure", "Keep Treasure Loot", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
        register(new SpecialistDef(
            "herbalist", "Herbalist", "Apothecary", "nature",
            "drying_rack", "Drying Rack",
            0xFF15803D, 0xFF15803D,
            "Brew Tonic", "Heal Nearby",
            "Brews healing, speed, and fire-resistance tonics to mend injured guards, golems, and players.",
            List.of(
                new ControlDef("potion_queue", "Potion Queue", "select", 0, 0, "", List.of("Healing Tonic", "Swiftness Draft", "Fire Ward"), "Healing Tonic"),
                new ControlDef("auto_heal", "Auto-Heal Priority", "toggle", 0, 0, "", List.of(), "true"),
                new ControlDef("heal_radius", "Clinic Radius", "slider", 6, 24, "blk", List.of(), "14")
            )
        ));
        register(new SpecialistDef(
            "master_gardener", "Master Gardener", "Botanist", "nature",
            "potting_bench", "Potting Bench",
            0xFF16A34A, 0xFF15803D,
            "Tend Beds", "Plant Blooms",
            "Tends greenhouses, cross-breeds flowers, trims hedges, and keeps decorative beds stocked.",
            List.of(
                new ControlDef("layout", "Greenhouse Layout", "select", 0, 0, "", List.of("Flower Borders", "Herb Rows", "Mixed Conservatory"), "Mixed Conservatory"),
                new ControlDef("seed_reserve", "Seed Reserve", "slider", 8, 64, "qty", List.of(), "24"),
                new ControlDef("seasonal_rotate", "Seasonal Rotation", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
        register(new SpecialistDef(
            "siege_tinker", "Siege Tinker", "Artificer", "defense",
            "ballista_anvil", "Ballista Anvil",
            0xFF475569, 0xFF6D28D9,
            "Reload Defenses", "Test Turrets",
            "Places and reloads wall torches, snow-golem turrets, and arrow dispensers on battlements.",
            List.of(
                new ControlDef("target_filter", "Target Filter", "select", 0, 0, "", List.of("Hostile Mobs", "Raiders Only", "Night Watch"), "Hostile Mobs"),
                new ControlDef("ammo_stock", "Ammo Stock Cap", "slider", 16, 256, "arr", List.of(), "64"),
                new ControlDef("auto_torches", "Maintain Wall Torches", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
        register(new SpecialistDef(
            "scout_guide", "Scout Guide", "Cartographer", "defense",
            "map_stand", "Map Stand",
            0xFF7C3AED, 0xFF6D28D9,
            "Log Patrol", "Mark Waypoint",
            "Patrols beyond village walls, flags structures, biomes, and danger zones, and logs waypoints.",
            List.of(
                new ControlDef("expedition_range", "Expedition Range", "slider", 32, 256, "blk", List.of(), "96"),
                new ControlDef("danger_alerts", "Danger Alerts", "toggle", 0, 0, "", List.of(), "true"),
                new ControlDef("biome_focus", "Scout Focus", "select", 0, 0, "", List.of("All Biomes", "Villages & Ruins", "Caves & Mines"), "Villages & Ruins")
            )
        ));
        register(new SpecialistDef(
            "archivist", "Archivist", "Town Scribe", "defense",
            "scriptorium_desk", "Scriptorium Desk",
            0xFF9333EA, 0xFF6D28D9,
            "Write Chronicle", "Sort Aisles",
            "Writes town chronicle books, duplicates maps and scrolls, and sorts chests into labeled aisles.",
            List.of(
                new ControlDef("label_rule", "Label Rules", "select", 0, 0, "", List.of("By Material", "By Guild", "Alphabetical"), "By Guild"),
                new ControlDef("auto_copy_scrolls", "Copy Scrolls", "toggle", 0, 0, "", List.of(), "true"),
                new ControlDef("aisle_radius", "Archive Radius", "slider", 6, 20, "blk", List.of(), "12")
            )
        ));
        register(new SpecialistDef(
            "alchemist", "Alchemist", "Enchanter", "defense",
            "arcane_lectern", "Arcane Lectern",
            0xFF4F46E5, 0xFF6D28D9,
            "Repair & Infuse", "Check Lapis",
            "Repairs worn worker gear, applies basic tool enchantments, and recharges village lamps.",
            List.of(
                new ControlDef("enchant_choice", "Enchantment", "select", 0, 0, "", List.of("Unbreaking I", "Efficiency I", "Mending Pulse"), "Unbreaking I"),
                new ControlDef("lapis_reserve", "Lapis Reserve", "slider", 4, 64, "qty", List.of(), "16"),
                new ControlDef("auto_recharge", "Recharge Beacons", "toggle", 0, 0, "", List.of(), "true")
            )
        ));
    }

    private static void register(SpecialistDef def) {
        BY_ID.put(def.id(), def);
        BY_WORKSTATION.put(def.workstationId(), def);
    }

    public static Collection<SpecialistDef> all() {
        return BY_ID.values();
    }

    public static SpecialistDef byId(String id) {
        return BY_ID.getOrDefault(id, BY_ID.values().iterator().next());
    }

    public static SpecialistDef byWorkstation(String workstationId) {
        return BY_WORKSTATION.get(workstationId);
    }

    public static List<SpecialistDef> byGuild(String guild) {
        List<SpecialistDef> out = new ArrayList<>();
        for (SpecialistDef def : BY_ID.values()) {
            if (def.guild().equals(guild)) out.add(def);
        }
        return out;
    }
}
