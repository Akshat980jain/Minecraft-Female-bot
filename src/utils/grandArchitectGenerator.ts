import type { GeneratedFile } from '../types/mod';
import {
  sanitizeGrandArchitectModId,
  sanitizeGrandArchitectPackage,
  type GrandArchitectConfig,
} from '../types/grandArchitect';
import {
  buildGitAttributes,
  buildModGitIgnore,
  buildSingleModWorkflowYaml,
} from './githubCiGenerator';

/**
 * Generates the complete standalone Fabric 26.2 project for
 * **Grand Architect** (`grandarchitect`):
 * - Drafting Table & Supply Depot workstations
 * - Grand Architect & Architect Mason custom villager professions
 * - 11 large monument blueprints across Castles, Cathedrals, Bridges, and Plazas
 * - Validated JSON custom blueprint importer (config/grandarchitect/blueprints)
 * - 4-phase crew construction scheduler drawing from linked Supply Depot chests
 * - Tabbed Architect Command Panel, Mason Status Panel, and Architect's Codex Guide
 */
export function generateGrandArchitectFiles(config: GrandArchitectConfig): GeneratedFile[] {
  const modId = sanitizeGrandArchitectModId(config.modId);
  const pkg = sanitizeGrandArchitectPackage(config.packageName);
  const pkgPath = pkg.replace(/\./g, '/');
  const javaBase = `src/main/java/${pkgPath}`;
  const resBase = 'src/main/resources';
  const assetsBase = `${resBase}/assets/${modId}`;
  const dataBase = `${resBase}/data/${modId}`;
  const files: GeneratedFile[] = [];

  const add = (
    path: string,
    language: GeneratedFile['language'],
    category: GeneratedFile['category'],
    description: string,
    content: string,
  ) => {
    const name = path.split('/').pop() ?? path;
    files.push({ path, name, language, category, content, description });
  };

  // --- Gradle, Git & CI ---
  add(
    'gradle.properties',
    'properties',
    'build',
    'Minecraft 26.2 / Java 25 / Fabric Loom 1.17.1 version matrix.',
    `# Gradle & Toolchain
org.gradle.jvmargs=-Xmx2G
org.gradle.parallel=true
org.gradle.caching=true

# Minecraft 26.2 (unobfuscated official names)
minecraft_version=${config.minecraftVersion}
loader_version=${config.fabricLoaderVersion}
fabric_api_version=${config.fabricApiVersion}
loom_version=${config.loomVersion}
java_version=${config.javaTarget}

# Mod Metadata (Standalone — zero cross-mod dependencies)
mod_version=${config.modVersion}
maven_group=${pkg}
archives_base_name=${modId}
`,
  );

  add(
    'settings.gradle',
    'groovy',
    'build',
    'Declares Fabric Maven plugin repository.',
    `pluginManagement {
    repositories {
        maven {
            name = 'Fabric'
            url = 'https://maven.fabricmc.net/'
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

rootProject.name = '${modId}'
`,
  );

  add(
    'build.gradle',
    'groovy',
    'build',
    'Unobfuscated Fabric Loom Gradle script for Minecraft 26.2.',
    `plugins {
    id 'net.fabricmc.fabric-loom' version "\${loom_version}"
    id 'maven-publish'
}

version = project.mod_version
group = project.maven_group

base {
    archivesName = project.archives_base_name
}

repositories {
    maven {
        name = 'Fabric'
        url = 'https://maven.fabricmc.net/'
    }
    mavenCentral()
}

dependencies {
    minecraft "com.mojang:minecraft:\${project.minecraft_version}"
    // MC 26.2 ships unobfuscated official Mojang names — do NOT add a mappings dependency line here.
    implementation "net.fabricmc:fabric-loader:\${project.loader_version}"
    implementation "net.fabricmc.fabric-api:fabric-api:\${project.fabric_api_version}"
}

processResources {
    inputs.property "version", project.version
    filesMatching("fabric.mod.json") {
        expand "version": project.version
    }
}

tasks.withType(JavaCompile).configureEach {
    it.options.release = Integer.parseInt(project.java_version)
    it.options.encoding = "UTF-8"
}

java {
    withSourcesJar()
    sourceCompatibility = JavaVersion.toVersion(Integer.parseInt(project.java_version))
    targetCompatibility = JavaVersion.toVersion(Integer.parseInt(project.java_version))
}
`,
  );

  add('.gitignore', 'text', 'config', 'Gradle ignore rules.', buildModGitIgnore());
  add('.gitattributes', 'text', 'config', 'LF line endings.', buildGitAttributes());
  add(
    '.github/workflows/build.yml',
    'text',
    'config',
    'Standalone GitHub Actions build workflow.',
    buildSingleModWorkflowYaml({
      modId,
      minecraftVersion: config.minecraftVersion,
      targetMcVersion: config.targetMcVersion,
      javaTarget: config.javaTarget,
    }),
  );

  // --- Mod Metadata & Mixins ---
  add(
    `${resBase}/fabric.mod.json`,
    'json',
    'config',
    'Fabric metadata registering Grand Architect main, client, and mixin entrypoints.',
    JSON.stringify(
      {
        schemaVersion: 1,
        id: modId,
        version: '${version}',
        name: config.modName,
        description:
          'Standalone megastructure mod featuring castles, cathedrals, bridges, market plazas, custom JSON blueprint imports, phased Mason crews, and staged Supply Depot chests for Minecraft 26.2.',
        authors: ['VillagerMod Studio'],
        license: 'MIT',
        icon: `assets/${modId}/icon.png`,
        environment: '*',
        entrypoints: {
          main: [`${pkg}.GrandArchitectMod`],
          client: [`${pkg}.GrandArchitectClient`],
        },
        mixins: [`${modId}.mixins.json`],
        depends: {
          fabricloader: `>=${config.fabricLoaderVersion}`,
          minecraft: `~${config.minecraftVersion}`,
          java: `>=${config.javaTarget}`,
          'fabric-api': '*',
        },
      },
      null,
      2,
    ),
  );

  add(
    `${resBase}/${modId}.mixins.json`,
    'json',
    'config',
    'Client mixin config for Architect & Mason profession overlays.',
    JSON.stringify(
      {
        required: true,
        minVersion: '0.8',
        package: `${pkg}.mixin`,
        compatibilityLevel: 'JAVA_25',
        client: ['ArchitectVillagerOverlayMixin'],
        injectors: { defaultRequire: 1 },
      },
      null,
      2,
    ),
  );

  // --- Main & Client Entrypoints ---
  add(
    `${javaBase}/GrandArchitectMod.java`,
    'java',
    'common',
    'Main entrypoint registering blocks, professions, menus, payloads, ticks, and interactions.',
    `package ${pkg};

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.event.player.UseEntityCallback;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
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
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_CASTLES = ${config.enableCastles};
    public static final boolean ENABLE_CATHEDRALS = ${config.enableCathedrals};
    public static final boolean ENABLE_BRIDGES = ${config.enableBridges};
    public static final boolean ENABLE_PLAZAS = ${config.enablePlazas};
    public static final boolean ENABLE_CUSTOM_IMPORTER = ${config.enableCustomImporter};
    public static final boolean ENABLE_AUTO_TERRAIN_PREP = ${config.enableAutoTerrainPrep};
    public static final boolean ENABLE_SCAFFOLDING_AND_CRANES = ${config.enableScaffoldingAndCranes};
    public static final boolean ENABLE_SITE_ANCHOR_FLAGS = ${config.enableSiteAnchorFlags};
    public static final boolean ENABLE_PHASE_REPAIR = ${config.enablePhaseRepair};

    public static final int MAX_CREW_SIZE = ${config.maxCrewSize};
    public static final int SUPPLY_SCAN_RADIUS = ${config.supplyScanRadius};
    public static final int BLOCKS_PER_TICK = ${config.blocksPerTick};
    public static final int MAX_CUSTOM_DIM = ${config.maxCustomDimension};
    public static final boolean ENABLE_PHASE_PARTICLES = ${config.enablePhaseParticles};

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC 26.2)", "${config.modName}", MOD_ID);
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
            if (level.getBlockState(pos).is(ModBlocks.SUPPLY_DEPOT)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    int linked = SupplyDepotScanner.countNearbyProjects(serverLevel, pos);
                    sp.sendOverlayMessage(Component.literal(
                        linked > 0
                            ? "§bSupply Depot §flinked to §e" + linked + " §fDrafting Table(s) within §b" + SUPPLY_SCAN_RADIUS + "m"
                            : "§eSupply Depot: §fPlace within §b" + SUPPLY_SCAN_RADIUS + "m §fof a Drafting Table"
                    ));
                }
                return InteractionResult.PASS;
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
                    BlockPos tablePos = ProjectScheduler.nearestTable(serverLevel, villager.blockPosition(), 20);
                    openArchitectPanel(sp, serverLevel, tablePos != null ? tablePos : villager.blockPosition());
                } else {
                    openMasonPanel(sp, villager);
                }
            }
            return InteractionResult.SUCCESS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long tick = server.getTickCount();
            for (ServerLevel level : server.getAllLevels()) {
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
                return Component.literal("Grand Architect's Drafting Table");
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
                return Component.literal("Mason Engineer Status");
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory playerInv, Player player) {
                return new MasonStatusScreenHandler(syncId, playerInv, payload);
            }
        });
    }
}
`,
  );

  add(
    `${javaBase}/GrandArchitectClient.java`,
    'java',
    'client',
    'Client entrypoint registering Architect, Mason, and Codex screens.',
    `package ${pkg};

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class GrandArchitectClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.ARCHITECT_HANDLER, ArchitectCommandScreen::new);
        MenuScreens.register(ModScreenHandlers.MASON_HANDLER, MasonStatusScreen::new);
        ArchitectCodexItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new ArchitectCodexScreen());
        ModPayloads.registerClient();
    }
}
`,
  );

  // --- Blocks & Items ---
  add(
    `${javaBase}/ModBlocks.java`,
    'java',
    'common',
    'Registers Drafting Table, Supply Depot, Architect Codex, and Blueprint Scroll with safe MC 26.2 descriptions.',
    `package ${pkg};

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;

public final class ModBlocks {
    public static final ResourceKey<Block> DRAFTING_TABLE_KEY = ResourceKey.create(Registries.BLOCK, GrandArchitectMod.id("drafting_table"));
    public static final ResourceKey<Block> SUPPLY_DEPOT_KEY = ResourceKey.create(Registries.BLOCK, GrandArchitectMod.id("supply_depot"));
    public static final ResourceKey<Item> ARCHITECT_CODEX_KEY = ResourceKey.create(Registries.ITEM, GrandArchitectMod.id("architect_codex"));
    public static final ResourceKey<Item> BLUEPRINT_SCROLL_KEY = ResourceKey.create(Registries.ITEM, GrandArchitectMod.id("blueprint_scroll"));

    public static Block DRAFTING_TABLE;
    public static Block SUPPLY_DEPOT;
    public static Item ARCHITECT_CODEX;
    public static Item BLUEPRINT_SCROLL;

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        DRAFTING_TABLE = Registry.register(
            BuiltInRegistries.BLOCK,
            DRAFTING_TABLE_KEY,
            new Block(BlockBehaviour.Properties.of()
                .setId(DRAFTING_TABLE_KEY)
                .mapColor(MapColor.WOOD)
                .strength(2.5f)
                .sound(SoundType.WOOD))
        );
        registerBlockItem("drafting_table", DRAFTING_TABLE);

        SUPPLY_DEPOT = Registry.register(
            BuiltInRegistries.BLOCK,
            SUPPLY_DEPOT_KEY,
            new Block(BlockBehaviour.Properties.of()
                .setId(SUPPLY_DEPOT_KEY)
                .mapColor(MapColor.WOOD)
                .strength(2.5f)
                .sound(SoundType.WOOD))
        );
        registerBlockItem("supply_depot", SUPPLY_DEPOT);

        ARCHITECT_CODEX = Registry.register(
            BuiltInRegistries.ITEM,
            ARCHITECT_CODEX_KEY,
            new ArchitectCodexItem(new Item.Properties().setId(ARCHITECT_CODEX_KEY).stacksTo(1))
        );

        BLUEPRINT_SCROLL = Registry.register(
            BuiltInRegistries.ITEM,
            BLUEPRINT_SCROLL_KEY,
            new BlueprintScrollItem(new Item.Properties().setId(BLUEPRINT_SCROLL_KEY).stacksTo(16))
        );

        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            GrandArchitectMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + GrandArchitectMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(DRAFTING_TABLE))
                .displayItems((parameters, output) -> {
                    output.accept(DRAFTING_TABLE);
                    output.accept(SUPPLY_DEPOT);
                    output.accept(ARCHITECT_CODEX);
                    output.accept(BLUEPRINT_SCROLL);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(DRAFTING_TABLE);
            entries.accept(SUPPLY_DEPOT);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(ARCHITECT_CODEX);
            entries.accept(BLUEPRINT_SCROLL);
        });
    }

    private static void registerBlockItem(String name, Block block) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, GrandArchitectMod.id(name));
        Registry.register(
            BuiltInRegistries.ITEM,
            key,
            new BlockItem(block, new Item.Properties().setId(key).useBlockDescriptionPrefix())
        );
    }

    public static void grantCodexOnce(Player player) {
        if (player.addTag(GrandArchitectMod.MOD_ID + "_codex_granted")) {
            ItemStack book = new ItemStack(ARCHITECT_CODEX);
            if (!player.getInventory().add(book)) {
                player.drop(book, false);
            }
            player.sendOverlayMessage(Component.literal("§bGrand Architect's Codex §fadded to your inventory."));
        }
    }
}
`,
  );

  add(
    `${javaBase}/ArchitectCodexItem.java`,
    'java',
    'common',
    'Item opening the Grand Architect Codex guidebook screen.',
    `package ${pkg};

import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class ArchitectCodexItem extends Item {
    public static Runnable clientOpener = () -> {};

    public ArchitectCodexItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (level.isClientSide()) {
            clientOpener.run();
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  add(
    `${javaBase}/BlueprintScrollItem.java`,
    'java',
    'common',
    'Blueprint Scroll item reloading custom JSON schematics and reporting count.',
    `package ${pkg};

import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class BlueprintScrollItem extends Item {
    public BlueprintScrollItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            int loaded = GrandArchitectMod.ENABLE_CUSTOM_IMPORTER ? CustomBlueprintLoader.reloadAll() : 0;
            sp.sendOverlayMessage(Component.literal(
                "§bBlueprint Scroll: §e" + MonumentCatalog.all().size() + " §fmonument plans (§a" + loaded + " §fcustom JSON imported)"
            ));
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  // --- Professions ---
  add(
    `${javaBase}/ModProfessions.java`,
    'java',
    'common',
    'Registers Grand Architect and Architect Mason professions and Drafting Table POI.',
    `package ${pkg};

import com.google.common.collect.ImmutableSet;
import it.unimi.dsi.fastutil.ints.Int2ObjectMaps;
import net.fabricmc.fabric.api.object.builder.v1.world.poi.PoiHelper;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.entity.ai.village.poi.PoiType;
import net.minecraft.world.entity.npc.villager.VillagerProfession;

public final class ModProfessions {
    public static final ResourceKey<PoiType> ARCHITECT_POI_KEY =
        ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, GrandArchitectMod.id("architect_poi"));
    public static final ResourceKey<VillagerProfession> ARCHITECT_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, GrandArchitectMod.id("grand_architect"));
    public static final ResourceKey<VillagerProfession> MASON_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, GrandArchitectMod.id("architect_mason"));

    public static VillagerProfession GRAND_ARCHITECT;
    public static VillagerProfession ARCHITECT_MASON;

    private ModProfessions() {}

    public static void register() {
        PoiHelper.register(GrandArchitectMod.id("architect_poi"), 1, 1, ModBlocks.DRAFTING_TABLE);

        GRAND_ARCHITECT = Registry.register(
            BuiltInRegistries.VILLAGER_PROFESSION,
            ARCHITECT_KEY,
            new VillagerProfession(
                Component.translatable("entity.minecraft.villager." + GrandArchitectMod.MOD_ID + ".grand_architect"),
                holder -> holder.is(ARCHITECT_POI_KEY),
                holder -> holder.is(ARCHITECT_POI_KEY),
                ImmutableSet.of(),
                ImmutableSet.of(),
                SoundEvents.VILLAGER_WORK_CARTOGRAPHER,
                Int2ObjectMaps.emptyMap()
            )
        );

        ARCHITECT_MASON = Registry.register(
            BuiltInRegistries.VILLAGER_PROFESSION,
            MASON_KEY,
            new VillagerProfession(
                Component.translatable("entity.minecraft.villager." + GrandArchitectMod.MOD_ID + ".architect_mason"),
                holder -> false,
                holder -> false,
                ImmutableSet.of(),
                ImmutableSet.of(),
                SoundEvents.VILLAGER_WORK_MASON,
                Int2ObjectMaps.emptyMap()
            )
        );
    }
}
`,
  );

  // --- Screen Handlers & Networking Payloads ---
  add(
    `${javaBase}/ModScreenHandlers.java`,
    'java',
    'common',
    'Registers ExtendedMenuTypes and network stream codecs for Architect & Mason panels.',
    `package ${pkg};

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public static MenuType<ArchitectCommandScreenHandler> ARCHITECT_HANDLER;
    public static MenuType<MasonStatusScreenHandler> MASON_HANDLER;

    private ModScreenHandlers() {}

    public static void register() {
        ARCHITECT_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            GrandArchitectMod.id("architect_panel"),
            new ExtendedMenuType<>(ArchitectCommandScreenHandler::new, ArchitectOpenPayload.STREAM_CODEC)
        );
        MASON_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            GrandArchitectMod.id("mason_panel"),
            new ExtendedMenuType<>(MasonStatusScreenHandler::new, MasonOpenPayload.STREAM_CODEC)
        );
    }

    public record ArchitectOpenPayload(
        BlockPos tablePos,
        String blueprintId,
        int originX,
        int originY,
        int originZ,
        String facing,
        int phaseIndex,
        int phasePlaced,
        int phaseTotal,
        int crewCount,
        int linkedDepots,
        int readyPct,
        String status,
        String missingSummary
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, ArchitectOpenPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.tablePos);
                    buf.writeUtf(p.blueprintId, 128);
                    buf.writeInt(p.originX);
                    buf.writeInt(p.originY);
                    buf.writeInt(p.originZ);
                    buf.writeUtf(p.facing, 4);
                    buf.writeInt(p.phaseIndex);
                    buf.writeInt(p.phasePlaced);
                    buf.writeInt(p.phaseTotal);
                    buf.writeInt(p.crewCount);
                    buf.writeInt(p.linkedDepots);
                    buf.writeInt(p.readyPct);
                    buf.writeUtf(p.status, 32);
                    buf.writeUtf(p.missingSummary, 256);
                },
                buf -> new ArchitectOpenPayload(
                    buf.readBlockPos(),
                    buf.readUtf(128),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readUtf(4),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readUtf(32),
                    buf.readUtf(256)
                )
            );
    }

    public record MasonOpenPayload(
        int entityId,
        String masonName,
        String role,
        String assignedProject,
        int phaseNumber,
        int sector,
        boolean paused,
        String carriedBlock
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, MasonOpenPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeInt(p.entityId);
                    buf.writeUtf(p.masonName, 64);
                    buf.writeUtf(p.role, 32);
                    buf.writeUtf(p.assignedProject, 64);
                    buf.writeInt(p.phaseNumber);
                    buf.writeInt(p.sector);
                    buf.writeBoolean(p.paused);
                    buf.writeUtf(p.carriedBlock, 64);
                },
                buf -> new MasonOpenPayload(
                    buf.readInt(),
                    buf.readUtf(64),
                    buf.readUtf(32),
                    buf.readUtf(64),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readBoolean(),
                    buf.readUtf(64)
                )
            );
    }
}
`,
  );

  add(
    `${javaBase}/ModPayloads.java`,
    'java',
    'common',
    'Server-validated networking payloads for every Grand Architect & Mason button action.',
    `package ${pkg};

import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.core.BlockPos;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class ModPayloads {
    private ModPayloads() {}

    public record ArchitectActionC2S(
        BlockPos tablePos,
        String action,
        String blueprintId,
        int originX,
        int originY,
        int originZ,
        String facing
    ) implements CustomPacketPayload {
        public static final Type<ArchitectActionC2S> TYPE = new Type<>(GrandArchitectMod.id("architect_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, ArchitectActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.tablePos);
                    buf.writeUtf(p.action, 32);
                    buf.writeUtf(p.blueprintId, 128);
                    buf.writeInt(p.originX);
                    buf.writeInt(p.originY);
                    buf.writeInt(p.originZ);
                    buf.writeUtf(p.facing, 4);
                },
                buf -> new ArchitectActionC2S(
                    buf.readBlockPos(),
                    buf.readUtf(32),
                    buf.readUtf(128),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readUtf(4)
                )
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record MasonActionC2S(int entityId, String action) implements CustomPacketPayload {
        public static final Type<MasonActionC2S> TYPE = new Type<>(GrandArchitectMod.id("mason_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, MasonActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeInt(p.entityId);
                    buf.writeUtf(p.action, 32);
                },
                buf -> new MasonActionC2S(buf.readInt(), buf.readUtf(32))
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(ArchitectActionC2S.TYPE, ArchitectActionC2S.CODEC);
        PayloadTypeRegistry.serverboundPlay().register(MasonActionC2S.TYPE, MasonActionC2S.CODEC);

        ServerPlayNetworking.registerGlobalReceiver(ArchitectActionC2S.TYPE, (payload, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel serverLevel)) return;
            context.server().execute(() -> ProjectScheduler.handleAction(serverLevel, player, payload));
        });

        ServerPlayNetworking.registerGlobalReceiver(MasonActionC2S.TYPE, (payload, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel serverLevel)) return;
            context.server().execute(() -> ProjectScheduler.handleMasonAction(serverLevel, player, payload));
        });
    }

    public static void registerClient() {
        // Reserved for future live telemetry pushes
    }
}
`,
  );

  // --- Blueprint Engine ---
  add(
    `${javaBase}/BlueprintPhase.java`,
    'java',
    'common',
    'Represents a single phase slice with positioned block ops and material totals.',
    `package ${pkg};

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class BlueprintPhase {
    public record BlockOp(int x, int y, int z, String blockId, int sector) {}

    public final int index;
    public final String label;
    public final List<BlockOp> ops = new ArrayList<>();
    public final Map<String, Integer> materials = new LinkedHashMap<>();

    public BlueprintPhase(int index, String label) {
        this.index = index;
        this.label = label;
    }

    public void add(int x, int y, int z, String blockId, int sector) {
        ops.add(new BlockOp(x, y, z, blockId, sector));
        materials.merge(blockId, 1, Integer::sum);
    }
}
`,
  );

  add(
    `${javaBase}/MonumentBlueprint.java`,
    'java',
    'common',
    'Monument blueprint holding 4 phases, bounds, and rotation transforms.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import java.util.List;

public final class MonumentBlueprint {
    public final String id;
    public final String name;
    public final String category;
    public final int width;
    public final int length;
    public final int height;
    public final List<BlueprintPhase> phases;

    public MonumentBlueprint(
        String id,
        String name,
        String category,
        int width,
        int length,
        int height,
        List<BlueprintPhase> phases
    ) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.width = width;
        this.length = length;
        this.height = height;
        this.phases = phases;
    }

    public int totalBlocks() {
        int sum = 0;
        for (BlueprintPhase phase : phases) sum += phase.ops.size();
        return sum;
    }

    public BlockPos toWorldPos(BlockPos origin, int lx, int ly, int lz, String facing) {
        return switch (facing) {
            case "E" -> origin.offset(length - 1 - lz, ly, lx);
            case "S" -> origin.offset(width - 1 - lx, ly, length - 1 - lz);
            case "W" -> origin.offset(lz, ly, width - 1 - lx);
            default -> origin.offset(lx, ly, lz);
        };
    }
}
`,
  );

  add(
    `${javaBase}/MonumentCatalog.java`,
    'java',
    'common',
    'Procedural catalog generating 11 multi-phase monuments across all 4 built-in categories.',
    `package ${pkg};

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
`,
  );

  add(
    `${javaBase}/CustomBlueprintLoader.java`,
    'java',
    'common',
    'Safely loads and validates custom JSON schematics from config/grandarchitect/blueprints.',
    `package ${pkg};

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
`,
  );

  // --- Project State, Supply Scanner & Scheduler ---
  add(
    `${javaBase}/ProjectState.java`,
    'java',
    'common',
    'Holds active monument project origin, phase progress, crew IDs, and status.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class ProjectState {
    public record RepairOp(BlockPos worldPos, String blockId) {}

    public final BlockPos tablePos;
    public String blueprintId = GrandArchitectMod.MOD_ID + ":stone_keep";
    public BlockPos origin;
    public String facing = "N";
    public int phaseIndex = 0;
    public int opCursor = 0;
    public String status = "PLANNING";
    public boolean sitePrepped = false;
    public final List<BlockPos> placedAnchorFlags = new ArrayList<>();
    public final List<BlockPos> placedScaffolding = new ArrayList<>();
    public final List<RepairOp> repairQueue = new ArrayList<>();
    public final List<UUID> crew = new ArrayList<>();

    public ProjectState(BlockPos tablePos) {
        this.tablePos = tablePos;
        this.origin = tablePos.offset(3, 0, 3);
    }
}
`,
  );

  add(
    `${javaBase}/SupplyDepotScanner.java`,
    'java',
    'common',
    'Scans linked Supply Depot chests and vanilla chests nearby to verify and consume phase blocks.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.Container;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.entity.BlockEntity;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class SupplyDepotScanner {
    private SupplyDepotScanner() {}

    public record ScanReport(int depotCount, int readyPct, boolean ready, String missingSummary) {}

    public static List<BlockPos> findDepots(ServerLevel level, BlockPos tablePos) {
        int r = GrandArchitectMod.SUPPLY_SCAN_RADIUS;
        List<BlockPos> out = new ArrayList<>();
        BlockPos.MutableBlockPos m = new BlockPos.MutableBlockPos();
        for (int dx = -r; dx <= r; dx += 2) {
            for (int dy = -6; dy <= 6; dy += 2) {
                for (int dz = -r; dz <= r; dz += 2) {
                    m.set(tablePos.getX() + dx, tablePos.getY() + dy, tablePos.getZ() + dz);
                    if (level.getBlockState(m).is(ModBlocks.SUPPLY_DEPOT) || level.getBlockEntity(m) instanceof Container) {
                        out.add(m.immutable());
                    }
                }
            }
        }
        return out;
    }

    public static int countNearbyProjects(ServerLevel level, BlockPos depotPos) {
        int r = GrandArchitectMod.SUPPLY_SCAN_RADIUS;
        int count = 0;
        for (BlockPos table : ProjectScheduler.activeTables(level)) {
            if (table.closerThan(depotPos, r)) count++;
        }
        return count;
    }

    public static ScanReport evaluatePhase(ServerLevel level, BlockPos tablePos, BlueprintPhase phase) {
        List<BlockPos> depots = findDepots(level, tablePos);
        Map<String, Integer> stock = new LinkedHashMap<>();
        for (BlockPos pos : depots) {
            BlockEntity be = level.getBlockEntity(pos);
            if (!(be instanceof Container container)) continue;
            for (int i = 0; i < container.getContainerSize(); i++) {
                ItemStack stack = container.getItem(i);
                if (stack.isEmpty()) continue;
                String id = BuiltInRegistries.ITEM.getKey(stack.getItem()).toString();
                stock.merge(id, stack.getCount(), Integer::sum);
            }
        }
        int needed = 0, avail = 0;
        StringBuilder missing = new StringBuilder();
        for (Map.Entry<String, Integer> e : phase.materials.entrySet()) {
            if ("minecraft:water".equals(e.getKey())) continue;
            int need = e.getValue();
            int have = stock.getOrDefault(e.getKey(), 0);
            needed += need;
            avail += Math.min(need, have);
            if (have < need) {
                if (!missing.isEmpty()) missing.append(", ");
                missing.append(e.getKey().replace("minecraft:", "")).append(":-").append(need - have);
            }
        }
        int pct = needed == 0 ? 100 : Math.round((avail * 100f) / needed);
        return new ScanReport(depots.size(), pct, missing.isEmpty(), missing.isEmpty() ? "Ready" : missing.toString());
    }

    public static boolean consumeOne(ServerLevel level, BlockPos tablePos, String blockId) {
        if ("minecraft:water".equals(blockId)) return true;
        Identifier parsed = Identifier.tryParse(blockId);
        if (parsed == null) return false;
        Item target = BuiltInRegistries.ITEM.getValue(parsed);
        for (BlockPos pos : findDepots(level, tablePos)) {
            BlockEntity be = level.getBlockEntity(pos);
            if (!(be instanceof Container container)) continue;
            for (int i = 0; i < container.getContainerSize(); i++) {
                ItemStack stack = container.getItem(i);
                if (!stack.isEmpty() && stack.is(target)) {
                    stack.shrink(1);
                    container.setChanged();
                    return true;
                }
            }
        }
        return false;
    }
}
`,
  );

  add(
    `${javaBase}/SitePrepEngine.java`,
    'java',
    'common',
    'Clears soft clutter and fills cobblestone foundation pads prior to Phase 1.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import java.util.Set;

public final class SitePrepEngine {
    private static final Set<String> SOFT_CLUTTER = Set.of(
        "short_grass", "tall_grass", "fern", "large_fern", "dead_bush",
        "snow", "dandelion", "poppy", "blue_orchid", "allium", "azure_bluet",
        "oxeye_daisy", "cornflower", "lily_of_the_valley", "oak_leaves",
        "spruce_leaves", "birch_leaves", "jungle_leaves", "acacia_leaves", "dark_oak_leaves"
    );

    private SitePrepEngine() {}

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    public static int prepareSite(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_AUTO_TERRAIN_PREP || bp == null) return 0;
        Block air = vanillaBlock("air");
        Block cobble = vanillaBlock("cobblestone");
        int changed = 0;
        for (int x = -1; x <= bp.width; x++) {
            for (int z = -1; z <= bp.length; z++) {
                // Fill foundation pad dips under Y=0
                BlockPos floorPos = bp.toWorldPos(state.origin, x, -1, z, state.facing);
                BlockState under = level.getBlockState(floorPos);
                if (under.isAir() || under.canBeReplaced()) {
                    level.setBlock(floorPos, cobble.defaultBlockState(), 3);
                    changed++;
                }
                // Clear soft clutter inside footprint
                for (int y = 0; y <= Math.min(8, bp.height); y++) {
                    BlockPos p = bp.toWorldPos(state.origin, x, y, z, state.facing);
                    String path = BuiltInRegistries.BLOCK.getKey(level.getBlockState(p).getBlock()).getPath();
                    if (SOFT_CLUTTER.contains(path)) {
                        level.setBlock(p, air.defaultBlockState(), 3);
                        changed++;
                    }
                }
            }
        }
        state.sitePrepped = true;
        return changed;
    }
}
`,
  );

  add(
    `${javaBase}/SitePropsManager.java`,
    'java',
    'common',
    'Places and cleans up temporary site anchor flags, scaffolding, and timber crane props.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;

public final class SitePropsManager {
    private SitePropsManager() {}

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    public static void placeAnchorFlags(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_SITE_ANCHOR_FLAGS || bp == null || !state.placedAnchorFlags.isEmpty()) return;
        Block marker = vanillaBlock("gold_block");
        Block post = vanillaBlock("oak_fence");
        Block flag = vanillaBlock("blue_wool");
        int[][] corners = { { -1, -1 }, { bp.width, -1 }, { -1, bp.length }, { bp.width, bp.length } };
        for (int[] c : corners) {
            BlockPos base = bp.toWorldPos(state.origin, c[0], 0, c[1], state.facing);
            BlockPos mid = bp.toWorldPos(state.origin, c[0], 1, c[1], state.facing);
            BlockPos top = bp.toWorldPos(state.origin, c[0], 2, c[1], state.facing);
            setTracked(level, base, marker, state.placedAnchorFlags);
            setTracked(level, mid, post, state.placedAnchorFlags);
            setTracked(level, top, flag, state.placedAnchorFlags);
        }
    }

    public static void placeConstructionProps(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_SCAFFOLDING_AND_CRANES || bp == null || !state.placedScaffolding.isEmpty()) return;
        Block scaff = vanillaBlock("scaffolding");
        Block mast = vanillaBlock("spruce_log");
        Block jib = vanillaBlock("oak_planks");
        Block chain = vanillaBlock("chain");

        int midZ = bp.length / 2;
        int sh = Math.max(2, bp.height - 1);
        for (int y = 0; y < sh; y++) {
            setTracked(level, bp.toWorldPos(state.origin, -1, y, midZ, state.facing), scaff, state.placedScaffolding);
            setTracked(level, bp.toWorldPos(state.origin, bp.width, y, midZ, state.facing), scaff, state.placedScaffolding);
        }
        int craneH = bp.height + 2;
        for (int y = 0; y <= craneH; y++) {
            setTracked(level, bp.toWorldPos(state.origin, -2, y, 0, state.facing), mast, state.placedScaffolding);
        }
        int arm = Math.min(6, Math.max(3, bp.width / 2));
        for (int ax = 1; ax <= arm; ax++) {
            setTracked(level, bp.toWorldPos(state.origin, -2 + ax, craneH, 0, state.facing), jib, state.placedScaffolding);
        }
        for (int cy = craneH - 1; cy >= Math.max(2, craneH - 4); cy--) {
            setTracked(level, bp.toWorldPos(state.origin, -2 + arm, cy, 0, state.facing), chain, state.placedScaffolding);
        }
    }

    public static void cleanupProps(ServerLevel level, ProjectState state) {
        Block air = vanillaBlock("air");
        for (BlockPos p : state.placedScaffolding) {
            level.setBlock(p, air.defaultBlockState(), 3);
        }
        state.placedScaffolding.clear();
        for (BlockPos p : state.placedAnchorFlags) {
            level.setBlock(p, air.defaultBlockState(), 3);
        }
        state.placedAnchorFlags.clear();
    }

    private static void setTracked(ServerLevel level, BlockPos pos, Block block, java.util.List<BlockPos> bucket) {
        if (level.getBlockState(pos).isAir()) {
            level.setBlock(pos, block.defaultBlockState(), 3);
            bucket.add(pos.immutable());
        }
    }
}
`,
  );

  add(
    `${javaBase}/ShoppingListFormatter.java`,
    'java',
    'common',
    'Formats stack-based phase shopping lists for chat and command output.',
    `package ${pkg};

import java.util.Map;

public final class ShoppingListFormatter {
    private ShoppingListFormatter() {}

    public static String formatStacks(int count) {
        int n = Math.max(0, count);
        if (n < 64) return String.valueOf(n);
        int stacks = n / 64;
        int rem = n % 64;
        String unit = stacks == 1 ? "stack" : "stacks";
        return rem == 0 ? stacks + " " + unit : stacks + " " + unit + " + " + rem;
    }

    public static String summarizePhase(BlueprintPhase phase) {
        if (phase == null || phase.materials.isEmpty()) return "No blocks required.";
        StringBuilder sb = new StringBuilder("§b" + phase.label + "§r: ");
        int idx = 0;
        for (Map.Entry<String, Integer> e : phase.materials.entrySet()) {
            if ("minecraft:water".equals(e.getKey())) continue;
            if (idx++ > 0) sb.append(", ");
            String clean = e.getKey().replace("minecraft:", "").replace('_', ' ');
            sb.append(clean).append(" §e").append(e.getValue()).append("§r (").append(formatStacks(e.getValue())).append(")");
        }
        return sb.toString();
    }
}
`,
  );

  add(
    `${javaBase}/SitePrepEngine.java`,
    'java',
    'common',
    'Clears soft clutter and fills cobblestone foundation pads prior to Phase 1.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import java.util.Set;

public final class SitePrepEngine {
    private static final Set<String> SOFT_CLUTTER = Set.of(
        "short_grass", "tall_grass", "fern", "large_fern", "dead_bush",
        "snow", "dandelion", "poppy", "blue_orchid", "allium", "azure_bluet",
        "oxeye_daisy", "cornflower", "lily_of_the_valley", "oak_leaves",
        "spruce_leaves", "birch_leaves", "jungle_leaves", "acacia_leaves", "dark_oak_leaves"
    );

    private SitePrepEngine() {}

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    public static int prepareSite(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_AUTO_TERRAIN_PREP || bp == null) return 0;
        Block air = vanillaBlock("air");
        Block cobble = vanillaBlock("cobblestone");
        int changed = 0;
        for (int x = -1; x <= bp.width; x++) {
            for (int z = -1; z <= bp.length; z++) {
                // Fill foundation pad dips under Y=0
                BlockPos floorPos = bp.toWorldPos(state.origin, x, -1, z, state.facing);
                BlockState under = level.getBlockState(floorPos);
                if (under.isAir() || under.canBeReplaced()) {
                    level.setBlock(floorPos, cobble.defaultBlockState(), 3);
                    changed++;
                }
                // Clear soft clutter inside footprint
                for (int y = 0; y <= Math.min(8, bp.height); y++) {
                    BlockPos p = bp.toWorldPos(state.origin, x, y, z, state.facing);
                    String path = BuiltInRegistries.BLOCK.getKey(level.getBlockState(p).getBlock()).getPath();
                    if (SOFT_CLUTTER.contains(path)) {
                        level.setBlock(p, air.defaultBlockState(), 3);
                        changed++;
                    }
                }
            }
        }
        state.sitePrepped = true;
        return changed;
    }
}
`,
  );

  add(
    `${javaBase}/SitePropsManager.java`,
    'java',
    'common',
    'Places and cleans up temporary site anchor flags, scaffolding, and timber crane props.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;

public final class SitePropsManager {
    private SitePropsManager() {}

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    public static void placeAnchorFlags(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_SITE_ANCHOR_FLAGS || bp == null || !state.placedAnchorFlags.isEmpty()) return;
        Block marker = vanillaBlock("gold_block");
        Block post = vanillaBlock("oak_fence");
        Block flag = vanillaBlock("blue_wool");
        int[][] corners = { { -1, -1 }, { bp.width, -1 }, { -1, bp.length }, { bp.width, bp.length } };
        for (int[] c : corners) {
            BlockPos base = bp.toWorldPos(state.origin, c[0], 0, c[1], state.facing);
            BlockPos mid = bp.toWorldPos(state.origin, c[0], 1, c[1], state.facing);
            BlockPos top = bp.toWorldPos(state.origin, c[0], 2, c[1], state.facing);
            setTracked(level, base, marker, state.placedAnchorFlags);
            setTracked(level, mid, post, state.placedAnchorFlags);
            setTracked(level, top, flag, state.placedAnchorFlags);
        }
    }

    public static void placeConstructionProps(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_SCAFFOLDING_AND_CRANES || bp == null || !state.placedScaffolding.isEmpty()) return;
        Block scaff = vanillaBlock("scaffolding");
        Block mast = vanillaBlock("spruce_log");
        Block jib = vanillaBlock("oak_planks");
        Block chain = vanillaBlock("chain");

        int midZ = bp.length / 2;
        int sh = Math.max(2, bp.height - 1);
        for (int y = 0; y < sh; y++) {
            setTracked(level, bp.toWorldPos(state.origin, -1, y, midZ, state.facing), scaff, state.placedScaffolding);
            setTracked(level, bp.toWorldPos(state.origin, bp.width, y, midZ, state.facing), scaff, state.placedScaffolding);
        }
        int craneH = bp.height + 2;
        for (int y = 0; y <= craneH; y++) {
            setTracked(level, bp.toWorldPos(state.origin, -2, y, 0, state.facing), mast, state.placedScaffolding);
        }
        int arm = Math.min(6, Math.max(3, bp.width / 2));
        for (int ax = 1; ax <= arm; ax++) {
            setTracked(level, bp.toWorldPos(state.origin, -2 + ax, craneH, 0, state.facing), jib, state.placedScaffolding);
        }
        for (int cy = craneH - 1; cy >= Math.max(2, craneH - 4); cy--) {
            setTracked(level, bp.toWorldPos(state.origin, -2 + arm, cy, 0, state.facing), chain, state.placedScaffolding);
        }
    }

    public static void cleanupProps(ServerLevel level, ProjectState state) {
        Block air = vanillaBlock("air");
        for (BlockPos p : state.placedScaffolding) {
            level.setBlock(p, air.defaultBlockState(), 3);
        }
        state.placedScaffolding.clear();
        for (BlockPos p : state.placedAnchorFlags) {
            level.setBlock(p, air.defaultBlockState(), 3);
        }
        state.placedAnchorFlags.clear();
    }

    private static void setTracked(ServerLevel level, BlockPos pos, Block block, java.util.List<BlockPos> bucket) {
        if (level.getBlockState(pos).isAir()) {
            level.setBlock(pos, block.defaultBlockState(), 3);
            bucket.add(pos.immutable());
        }
    }
}
`,
  );

  add(
    `${javaBase}/ShoppingListFormatter.java`,
    'java',
    'common',
    'Formats stack-based phase shopping lists for chat and command output.',
    `package ${pkg};

import java.util.Map;

public final class ShoppingListFormatter {
    private ShoppingListFormatter() {}

    public static String formatStacks(int count) {
        int n = Math.max(0, count);
        if (n < 64) return String.valueOf(n);
        int stacks = n / 64;
        int rem = n % 64;
        String unit = stacks == 1 ? "stack" : "stacks";
        return rem == 0 ? stacks + " " + unit : stacks + " " + unit + " + " + rem;
    }

    public static String summarizePhase(BlueprintPhase phase) {
        if (phase == null || phase.materials.isEmpty()) return "No blocks required.";
        StringBuilder sb = new StringBuilder("§b" + phase.label + "§r: ");
        int idx = 0;
        for (Map.Entry<String, Integer> e : phase.materials.entrySet()) {
            if ("minecraft:water".equals(e.getKey())) continue;
            if (idx++ > 0) sb.append(", ");
            String clean = e.getKey().replace("minecraft:", "").replace('_', ' ');
            sb.append(clean).append(" §e").append(e.getValue()).append("§r (").append(formatStacks(e.getValue())).append(")");
        }
        return sb.toString();
    }
}
`,
  );

  add(
    `${javaBase}/ProjectScheduler.java`,
    'java',
    'common',
    'Runs phased monument construction, crew recruitment, particle bounds, and GUI action handling.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.npc.villager.VillagerProfession;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.phys.AABB;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public final class ProjectScheduler {
    private static final Map<BlockPos, ProjectState> PROJECTS = new HashMap<>();
    private static final Set<UUID> PAUSED_MASONS = java.util.concurrent.ConcurrentHashMap.newKeySet();

    private ProjectScheduler() {}

    public static void loadAll(MinecraftServer server) { PROJECTS.clear(); PAUSED_MASONS.clear(); }
    public static void saveAndClear(MinecraftServer server) { PROJECTS.clear(); PAUSED_MASONS.clear(); }

    public static Collection<BlockPos> activeTables(ServerLevel level) {
        return PROJECTS.keySet();
    }

    public static ProjectState getOrCreate(ServerLevel level, BlockPos tablePos) {
        return PROJECTS.computeIfAbsent(tablePos.immutable(), ProjectState::new);
    }

    public static BlockPos nearestTable(ServerLevel level, BlockPos from, int radius) {
        BlockPos best = null;
        double bestDist = radius * radius;
        for (BlockPos pos : PROJECTS.keySet()) {
            double d = pos.distSqr(from);
            if (d <= bestDist) {
                bestDist = d;
                best = pos;
            }
        }
        return best;
    }

    public static ModScreenHandlers.ArchitectOpenPayload snapshot(ServerLevel level, ProjectState state) {
        MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
        int pIdx = bp == null ? 0 : Math.min(state.phaseIndex, bp.phases.size() - 1);
        BlueprintPhase phase = bp == null ? null : bp.phases.get(pIdx);
        SupplyDepotScanner.ScanReport report = phase == null
            ? new SupplyDepotScanner.ScanReport(0, 100, true, "None")
            : SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
        return new ModScreenHandlers.ArchitectOpenPayload(
            state.tablePos,
            state.blueprintId,
            state.origin.getX(),
            state.origin.getY(),
            state.origin.getZ(),
            state.facing,
            pIdx,
            state.opCursor,
            phase == null ? 0 : phase.ops.size(),
            state.crew.size(),
            report.depotCount(),
            report.readyPct(),
            state.status,
            report.missingSummary()
        );
    }

    public static ModScreenHandlers.MasonOpenPayload masonSnapshot(Villager mason) {
        String assigned = "Unassigned";
        int phaseNum = 1;
        int sector = 0;
        for (ProjectState state : PROJECTS.values()) {
            int idx = state.crew.indexOf(mason.getUUID());
            if (idx >= 0) {
                MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
                assigned = bp != null ? bp.name : state.blueprintId;
                phaseNum = state.phaseIndex + 1;
                sector = idx % 4;
                break;
            }
        }
        boolean paused = PAUSED_MASONS.contains(mason.getUUID());
        return new ModScreenHandlers.MasonOpenPayload(
            mason.getId(),
            mason.getName().getString(),
            "MASON",
            assigned,
            phaseNum,
            sector,
            paused,
            "Stone / Timber"
        );
    }

    public static void handleAction(ServerLevel level, ServerPlayer player, ModPayloads.ArchitectActionC2S pkt) {
        ProjectState state = getOrCreate(level, pkt.tablePos());
        state.blueprintId = pkt.blueprintId();
        state.origin = new BlockPos(pkt.originX(), pkt.originY(), pkt.originZ());
        state.facing = pkt.facing();
        MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);

        switch (pkt.action()) {
            case "check_site" -> {
                if (bp != null) drawBoundsParticles(level, bp, state);
                player.sendOverlayMessage(Component.literal("§bSite Preview: §e" + (bp != null ? bp.name : state.blueprintId) + " §fprojected in world."));
            }
            case "scan_chests" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    SupplyDepotScanner.ScanReport report = SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
                    player.sendOverlayMessage(Component.literal("§bSupply Scan: §e" + report.readyPct() + "% §fready across §b" + report.depotCount() + " §fchest(s)."));
                }
            }
            case "recruit" -> {
                if (state.crew.size() >= GrandArchitectMod.MAX_CREW_SIZE) {
                    player.sendOverlayMessage(Component.literal("§eCrew cap reached (" + GrandArchitectMod.MAX_CREW_SIZE + ")."));
                } else {
                    AABB box = new AABB(state.tablePos).inflate(20);
                    List<Villager> candidates = level.getEntitiesOfClass(Villager.class, box, v -> v.getVillagerData().profession().is(VillagerProfession.NONE));
                    if (candidates.isEmpty()) {
                        player.sendOverlayMessage(Component.literal("§eNo unemployed villager within 20 blocks."));
                    } else {
                        Villager recruit = candidates.getFirst();
                        recruit.setVillagerData(recruit.getVillagerData().withProfession(
                            BuiltInRegistries.VILLAGER_PROFESSION.wrapAsHolder(ModProfessions.ARCHITECT_MASON)
                        ));
                        state.crew.add(recruit.getUUID());
                        player.sendOverlayMessage(Component.literal("§aRecruited Mason §f(" + state.crew.size() + "/" + GrandArchitectMod.MAX_CREW_SIZE + ")"));
                    }
                }
            }
            case "dismiss" -> {
                state.crew.clear();
                player.sendOverlayMessage(Component.literal("§eDismissed Mason crew from project."));
            }
            case "prep_site" -> {
                if (bp != null) {
                    int n = SitePrepEngine.prepareSite(level, bp, state);
                    SitePropsManager.placeAnchorFlags(level, bp, state);
                    player.sendOverlayMessage(Component.literal("§aSite prepped: §e" + n + " §fblock(s) adjusted + anchor flags placed."));
                }
            }
            case "shopping" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    player.sendSystemMessage(Component.literal(ShoppingListFormatter.summarizePhase(phase)));
                }
            }
            case "start_phase" -> {
                if (bp == null) break;
                BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                SupplyDepotScanner.ScanReport report = SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
                if (!player.isCreative() && !report.ready()) {
                    state.status = "WAITING_MATERIALS";
                    player.sendOverlayMessage(Component.literal("§cMissing supplies for Phase " + (state.phaseIndex + 1) + ": §f" + report.missingSummary()));
                } else {
                    if (!state.sitePrepped) SitePrepEngine.prepareSite(level, bp, state);
                    SitePropsManager.placeAnchorFlags(level, bp, state);
                    if (state.phaseIndex < 3) SitePropsManager.placeConstructionProps(level, bp, state);
                    state.status = "BUILDING";
                    player.sendOverlayMessage(Component.literal("§aStarted Phase " + (state.phaseIndex + 1) + ": §f" + phase.label));
                }
            }
            case "pause" -> {
                state.status = "PAUSED";
                player.sendOverlayMessage(Component.literal("§eProject paused cleanly."));
            }
            case "resume" -> {
                if ("PAUSED".equals(state.status) || "WAITING_MATERIALS".equals(state.status)) {
                    state.status = "BUILDING";
                    player.sendOverlayMessage(Component.literal("§aProject resumed at Phase " + (state.phaseIndex + 1) + "."));
                }
            }
            case "repair" -> {
                if (bp != null && GrandArchitectMod.ENABLE_PHASE_REPAIR) {
                    int queued = queueDamagedBlocks(level, bp, state);
                    if (queued > 0) {
                        state.status = "BUILDING";
                        player.sendOverlayMessage(Component.literal("§aRepair queued: §e" + queued + " §fdamaged/missing block(s)."));
                    } else {
                        player.sendOverlayMessage(Component.literal("§aStructure intact — zero blocks need repair."));
                    }
                }
            }
            case "cancel" -> {
                SitePropsManager.cleanupProps(level, state);
                state.repairQueue.clear();
                state.sitePrepped = false;
                state.status = "PLANNING";
                state.phaseIndex = 0;
                state.opCursor = 0;
                player.sendOverlayMessage(Component.literal("§cProject reset to Planning."));
            }
            case "reload_custom" -> {
                int count = CustomBlueprintLoader.reloadAll();
                player.sendOverlayMessage(Component.literal("§bReloaded §e" + count + " §fcustom blueprint(s)."));
            }
        }
        GrandArchitectMod.openArchitectPanel(player, level, state.tablePos);
    }

    public static int queueDamagedBlocks(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        int added = 0;
        int limit = Math.min(state.phaseIndex + 1, bp.phases.size());
        for (int p = 0; p < limit; p++) {
            for (BlueprintPhase.BlockOp op : bp.phases.get(p).ops) {
                BlockPos target = bp.toWorldPos(state.origin, op.x(), op.y(), op.z(), state.facing);
                String actual = BuiltInRegistries.BLOCK.getKey(level.getBlockState(target).getBlock()).toString();
                if (!actual.equals(op.blockId())) {
                    state.repairQueue.add(new ProjectState.RepairOp(target, op.blockId()));
                    added++;
                }
            }
        }
        return added;
    }

    public static void handleCommandControl(ServerLevel level, ServerPlayer player, String action) {
        BlockPos table = nearestTable(level, player.blockPosition(), 64);
        if (table == null) {
            player.sendSystemMessage(Component.literal("§eNo active Drafting Table within 64 blocks."));
            return;
        }
        ProjectState state = getOrCreate(level, table);
        MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
        switch (action) {
            case "prep" -> {
                int n = bp == null ? 0 : SitePrepEngine.prepareSite(level, bp, state);
                SitePropsManager.placeAnchorFlags(level, bp, state);
                player.sendSystemMessage(Component.literal("§aPrepared site: §e" + n + " §fblock(s) adjusted."));
            }
            case "shopping" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    player.sendSystemMessage(Component.literal(ShoppingListFormatter.summarizePhase(phase)));
                }
            }
            case "pause" -> {
                state.status = "PAUSED";
                player.sendSystemMessage(Component.literal("§eProject paused."));
            }
            case "resume" -> {
                state.status = "BUILDING";
                player.sendSystemMessage(Component.literal("§aProject resumed."));
            }
            case "repair" -> {
                int q = bp == null ? 0 : queueDamagedBlocks(level, bp, state);
                if (q > 0) state.status = "BUILDING";
                player.sendSystemMessage(Component.literal("§bRepair queued: §e" + q + " §fblock(s)."));
            }
        }
    }

    public static void handleMasonAction(ServerLevel level, ServerPlayer player, ModPayloads.MasonActionC2S pkt) {
        Entity entity = level.getEntity(pkt.entityId());
        if (!(entity instanceof Villager mason)) return;
        switch (pkt.action()) {
            case "toggle_pause" -> {
                UUID id = mason.getUUID();
                if (PAUSED_MASONS.contains(id)) {
                    PAUSED_MASONS.remove(id);
                    player.sendOverlayMessage(Component.literal("§a" + mason.getName().getString() + " §fresumed work."));
                } else {
                    PAUSED_MASONS.add(id);
                    player.sendOverlayMessage(Component.literal("§e" + mason.getName().getString() + " §fpaused work."));
                }
            }
            case "return_table" -> {
                BlockPos table = nearestTable(level, mason.blockPosition(), 48);
                if (table != null) {
                    mason.getNavigation().moveTo(table.getX() + 0.5, table.getY(), table.getZ() + 0.5, 0.65);
                    player.sendOverlayMessage(Component.literal("§bMason returning to Drafting Table."));
                } else {
                    player.sendOverlayMessage(Component.literal("§eNo Drafting Table found within 48 blocks."));
                }
            }
        }
        GrandArchitectMod.openMasonPanel(player, mason);
    }

    public static void tickLevel(ServerLevel level, long tick) {
        if (tick % 10 != 0) return;
        for (ProjectState state : PROJECTS.values()) {
            if (!"BUILDING".equals(state.status)) continue;
            MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
            if (bp == null) continue;
            if (state.phaseIndex >= bp.phases.size()) {
                state.status = "COMPLETE";
                continue;
            }
            BlueprintPhase phase = bp.phases.get(state.phaseIndex);
            int placed = 0;
            // Drain repair queue first if any damaged blocks are queued
            while (placed < GrandArchitectMod.BLOCKS_PER_TICK && !state.repairQueue.isEmpty()) {
                ProjectState.RepairOp rop = state.repairQueue.removeFirst();
                Identifier bid = Identifier.tryParse(rop.blockId());
                if (bid != null && BuiltInRegistries.BLOCK.containsKey(bid)) {
                    Block block = BuiltInRegistries.BLOCK.getValue(bid);
                    SupplyDepotScanner.consumeOne(level, state.tablePos, rop.blockId());
                    level.setBlock(rop.worldPos(), block.defaultBlockState(), 3);
                    if (GrandArchitectMod.ENABLE_PHASE_PARTICLES) {
                        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, rop.worldPos().getX() + 0.5, rop.worldPos().getY() + 0.8, rop.worldPos().getZ() + 0.5, 1, 0.2, 0.2, 0.2, 0.01);
                    }
                }
                placed++;
            }
            while (placed < GrandArchitectMod.BLOCKS_PER_TICK && state.opCursor < phase.ops.size()) {
                BlueprintPhase.BlockOp op = phase.ops.get(state.opCursor);
                BlockPos target = bp.toWorldPos(state.origin, op.x(), op.y(), op.z(), state.facing);
                Identifier bid = Identifier.tryParse(op.blockId());
                if (bid != null && BuiltInRegistries.BLOCK.containsKey(bid)) {
                    Block block = BuiltInRegistries.BLOCK.getValue(bid);
                    SupplyDepotScanner.consumeOne(level, state.tablePos, op.blockId());
                    level.setBlock(target, block.defaultBlockState(), 3);
                    if (GrandArchitectMod.ENABLE_PHASE_PARTICLES) {
                        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, target.getX() + 0.5, target.getY() + 0.8, target.getZ() + 0.5, 1, 0.2, 0.2, 0.2, 0.01);
                    }
                }
                state.opCursor++;
                placed++;
            }
            if (state.opCursor >= phase.ops.size() && state.repairQueue.isEmpty()) {
                state.phaseIndex++;
                state.opCursor = 0;
                if (state.phaseIndex >= bp.phases.size()) {
                    SitePropsManager.cleanupProps(level, state);
                    state.status = "COMPLETE";
                } else {
                    state.status = "WAITING_MATERIALS";
                }
            }
        }
    }

    private static void drawBoundsParticles(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        for (int x = 0; x <= bp.width; x += 2) {
            BlockPos a = bp.toWorldPos(state.origin, x, 0, 0, state.facing);
            BlockPos b = bp.toWorldPos(state.origin, x, 0, bp.length - 1, state.facing);
            level.sendParticles(ParticleTypes.END_ROD, a.getX() + 0.5, a.getY() + 0.5, a.getZ() + 0.5, 1, 0, 0, 0, 0);
            level.sendParticles(ParticleTypes.END_ROD, b.getX() + 0.5, b.getY() + 0.5, b.getZ() + 0.5, 1, 0, 0, 0, 0);
        }
        for (int z = 0; z <= bp.length; z += 2) {
            BlockPos a = bp.toWorldPos(state.origin, 0, 0, z, state.facing);
            BlockPos b = bp.toWorldPos(state.origin, bp.width - 1, 0, z, state.facing);
            level.sendParticles(ParticleTypes.END_ROD, a.getX() + 0.5, a.getY() + 0.5, a.getZ() + 0.5, 1, 0, 0, 0, 0);
            level.sendParticles(ParticleTypes.END_ROD, b.getX() + 0.5, b.getY() + 0.5, b.getZ() + 0.5, 1, 0, 0, 0, 0);
        }
    }
}
`,
  );

  // --- Commands ---
  add(
    `${javaBase}/GrandArchitectCommand.java`,
    'java',
    'common',
    'Brigadier commands: /architect list, status, reload.',
    `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;

public final class GrandArchitectCommand {
    private GrandArchitectCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("architect")
            .then(Commands.literal("list").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bGrand Architect Catalog: §e" + MonumentCatalog.all().size() + " §fmonument blueprint(s) loaded."
                ), false);
                return MonumentCatalog.all().size();
            }))
            .then(Commands.literal("reload").executes(ctx -> {
                int count = CustomBlueprintLoader.reloadAll();
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bReloaded §e" + count + " §fcustom blueprint JSON file(s)."
                ), false);
                return count;
            }))
            .then(Commands.literal("prep").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "prep");
                }
                return 1;
            }))
            .then(Commands.literal("shopping").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "shopping");
                }
                return 1;
            }))
            .then(Commands.literal("pause").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "pause");
                }
                return 1;
            }))
            .then(Commands.literal("resume").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "resume");
                }
                return 1;
            }))
            .then(Commands.literal("repair").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "repair");
                }
                return 1;
            }))
        );
    }
}
`,
  );

  // --- Screen Handlers & Tabbed Screens ---
  add(
    `${javaBase}/ArchitectCommandScreenHandler.java`,
    'java',
    'common',
    'Container menu syncing active Drafting Table project snapshot.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class ArchitectCommandScreenHandler extends AbstractContainerMenu {
    public final BlockPos tablePos;
    public final ModScreenHandlers.ArchitectOpenPayload snapshot;

    public ArchitectCommandScreenHandler(int syncId, Inventory playerInv, ModScreenHandlers.ArchitectOpenPayload payload) {
        this(syncId, playerInv, payload.tablePos(), payload);
    }

    public ArchitectCommandScreenHandler(int syncId, Inventory playerInv, BlockPos tablePos, ModScreenHandlers.ArchitectOpenPayload payload) {
        super(ModScreenHandlers.ARCHITECT_HANDLER, syncId);
        this.tablePos = tablePos;
        this.snapshot = payload;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        return ItemStack.EMPTY;
    }

    @Override
    public boolean stillValid(Player player) {
        return player.distanceToSqr(tablePos.getX() + 0.5, tablePos.getY() + 0.5, tablePos.getZ() + 0.5) <= 64.0;
    }
}
`,
  );

  add(
    `${javaBase}/ArchitectCommandScreen.java`,
    'java',
    'client',
    'Tabbed Draftsman Parchment & Brass Command Panel (Projects, Phases, Crew, Codex).',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;
import java.util.List;

public final class ArchitectCommandScreen extends AbstractContainerScreen<ArchitectCommandScreenHandler> {
    private static final String[] BLUEPRINT_IDS = {
        "${modId}:stone_keep",
        "${modId}:curtain_wall",
        "${modId}:gatehouse_bastion",
        "${modId}:grand_cathedral",
        "${modId}:guild_great_hall",
        "${modId}:royal_archive",
        "${modId}:arched_bridge",
        "${modId}:stone_aqueduct",
        "${modId}:coastal_lighthouse",
        "${modId}:market_plaza",
        "${modId}:walled_town_quarter"
    };
    private static final String[] BLUEPRINT_LABELS = {
        "Stone Keep (Castles)",
        "Curtain Wall (Castles)",
        "Gatehouse (Castles)",
        "Grand Cathedral",
        "Guild Great Hall",
        "Royal Archive Library",
        "Arched River Bridge",
        "Stone Aqueduct Span",
        "Coastal Lighthouse",
        "Grand Market Plaza",
        "Walled Town Quarter"
    };
    private static final String[] DIRS = { "N", "E", "S", "W" };

    private int activeTab = 0;
    private int bpIndex = 0;
    private int dirIndex = 0;
    private EditBox xBox, yBox, zBox;

    public ArchitectCommandScreen(ArchitectCommandScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 224, 178);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.ArchitectOpenPayload s = this.menu.snapshot;

        // Top tab bar
        String[] tabs = { "Projects", "Phases", "Crew", "Codex" };
        for (int i = 0; i < tabs.length; i++) {
            final int tabIdx = i;
            this.addRenderableWidget(Button.builder(Component.literal(tabs[i]), b -> {
                if (tabIdx == 3 && this.minecraft != null) {
                    this.minecraft.gui.setScreen(new ArchitectCodexScreen());
                    return;
                }
                activeTab = tabIdx;
                this.rebuildWidgets();
            }).bounds(x + 8 + i * 52, y + 20, 49, 16).build());
        }

        xBox = new EditBox(this.font, x + 20, y + 66, 46, 16, Component.literal("X"));
        yBox = new EditBox(this.font, x + 84, y + 66, 36, 16, Component.literal("Y"));
        zBox = new EditBox(this.font, x + 138, y + 66, 46, 16, Component.literal("Z"));
        xBox.setValue(String.valueOf(s.originX()));
        yBox.setValue(String.valueOf(s.originY()));
        zBox.setValue(String.valueOf(s.originZ()));

        if (activeTab == 0) {
            this.addRenderableWidget(Button.builder(Component.literal("Plan: " + BLUEPRINT_LABELS[bpIndex]), b -> {
                bpIndex = (bpIndex + 1) % BLUEPRINT_IDS.length;
                b.setMessage(Component.literal("Plan: " + BLUEPRINT_LABELS[bpIndex]));
            }).bounds(x + 8, y + 44, 152, 16).build());

            this.addRenderableWidget(Button.builder(Component.literal("Dir: " + DIRS[dirIndex]), b -> {
                dirIndex = (dirIndex + 1) % DIRS.length;
                b.setMessage(Component.literal("Dir: " + DIRS[dirIndex]));
            }).bounds(x + 164, y + 44, 52, 16).build());

            this.addRenderableWidget(xBox);
            this.addRenderableWidget(yBox);
            this.addRenderableWidget(zBox);

            this.addRenderableWidget(Button.builder(Component.literal("Pos"), b -> {
                if (this.minecraft != null && this.minecraft.player != null) {
                    BlockPos p = this.minecraft.player.blockPosition();
                    xBox.setValue(String.valueOf(p.getX()));
                    yBox.setValue(String.valueOf(p.getY()));
                    zBox.setValue(String.valueOf(p.getZ()));
                }
            }).bounds(x + 188, y + 66, 28, 16).build());

            this.addRenderableWidget(Button.builder(Component.literal("Check"), b -> send("check_site")).bounds(x + 8, y + 92, 42, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Prep"), b -> send("prep_site")).bounds(x + 53, y + 92, 38, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Start"), b -> send("start_phase")).bounds(x + 94, y + 92, 40, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Reload"), b -> send("reload_custom")).bounds(x + 137, y + 92, 42, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("List"), b -> send("shopping")).bounds(x + 182, y + 92, 34, 18).build());
        } else if (activeTab == 1) {
            this.addRenderableWidget(Button.builder(Component.literal("Scan"), b -> send("scan_chests")).bounds(x + 8, y + 118, 36, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Start"), b -> send("start_phase")).bounds(x + 46, y + 118, 36, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Pause"), b -> send("pause")).bounds(x + 84, y + 118, 34, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Resume"), b -> send("resume")).bounds(x + 120, y + 118, 38, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Repair"), b -> send("repair")).bounds(x + 160, y + 118, 32, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Reset"), b -> send("cancel")).bounds(x + 194, y + 118, 26, 18).build());
        } else if (activeTab == 2) {
            this.addRenderableWidget(Button.builder(Component.literal("Recruit Mason"), b -> send("recruit")).bounds(x + 8, y + 118, 100, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Dismiss Crew"), b -> send("dismiss")).bounds(x + 114, y + 118, 102, 18).build());
        }
    }

    private void send(String action) {
        int ox = parseIntSafe(xBox.getValue(), this.menu.snapshot.originX());
        int oy = parseIntSafe(yBox.getValue(), this.menu.snapshot.originY());
        int oz = parseIntSafe(zBox.getValue(), this.menu.snapshot.originZ());
        ClientPlayNetworking.send(new ModPayloads.ArchitectActionC2S(
            this.menu.tablePos,
            action,
            BLUEPRINT_IDS[bpIndex],
            ox, oy, oz,
            DIRS[dirIndex]
        ));
    }

    private static int parseIntSafe(String raw, int fallback) {
        try { return Integer.parseInt(raw.trim()); } catch (NumberFormatException ignored) { return fallback; }
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.ArchitectOpenPayload s = this.menu.snapshot;

        // Draftsman's Parchment & Brass Frame
        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 16, 0xFF1F3F5B);
        graphics.fill(x, y + 15, x + this.imageWidth, y + 17, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, "Grand Architect", x + 8, y + 4, 0xFFF4F1EA, false);
        graphics.text(this.font, s.status(), x + this.imageWidth - 68, y + 4, 0xFFDFB252, false);

        if (activeTab == 0) {
            graphics.text(this.font, "X", x + 10, y + 70, 0xFF1F3F5B, false);
            graphics.text(this.font, "Y", x + 74, y + 70, 0xFF1F3F5B, false);
            graphics.text(this.font, "Z", x + 128, y + 70, 0xFF1F3F5B, false);
            graphics.text(this.font, "Depots Linked: " + s.linkedDepots() + "  |  Ready: " + s.readyPct() + "%", x + 8, y + 124, 0xFF2C261E, false);
            graphics.text(this.font, "Crew: " + s.crewCount() + "/" + GrandArchitectMod.MAX_CREW_SIZE + "  |  Phase " + (s.phaseIndex() + 1) + "/4", x + 8, y + 140, 0xFF1F3F5B, false);
        } else if (activeTab == 1) {
            graphics.text(this.font, "Phase " + (s.phaseIndex() + 1) + " Progress: " + s.phasePlaced() + " / " + s.phaseTotal(), x + 8, y + 48, 0xFF1F3F5B, false);
            int barW = 206;
            int fillW = s.phaseTotal() == 0 ? barW : Math.min(barW, Math.round(barW * (s.phasePlaced() / (float) s.phaseTotal())));
            graphics.fill(x + 8, y + 62, x + 8 + barW, y + 72, 0xFFC8C2B6);
            graphics.fill(x + 8, y + 62, x + 8 + fillW, y + 72, 0xFF2B6F4B);

            graphics.text(this.font, "Supply Depot Readiness: " + s.readyPct() + "% (" + s.linkedDepots() + " chests)", x + 8, y + 82, 0xFF2C261E, false);
            graphics.text(this.font, "Missing: " + s.missingSummary(), x + 8, y + 96, s.readyPct() == 100 ? 0xFF2B6F4B : 0xFFB23A2A, false);
        } else if (activeTab == 2) {
            graphics.text(this.font, "Assigned Masons: " + s.crewCount() + " / " + GrandArchitectMod.MAX_CREW_SIZE, x + 8, y + 52, 0xFF1F3F5B, false);
            graphics.text(this.font, "Workers split automatically across 4 sectors", x + 8, y + 70, 0xFF2C261E, false);
            graphics.text(this.font, "Right-click any Mason to inspect or pause.", x + 8, y + 84, 0xFF5E5649, false);
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
`,
  );

  add(
    `${javaBase}/MasonStatusScreenHandler.java`,
    'java',
    'common',
    'Container menu syncing individual Mason crew member status.',
    `package ${pkg};

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class MasonStatusScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.MasonOpenPayload snapshot;

    public MasonStatusScreenHandler(int syncId, Inventory inv, ModScreenHandlers.MasonOpenPayload payload) {
        super(ModScreenHandlers.MASON_HANDLER, syncId);
        this.snapshot = payload;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) { return ItemStack.EMPTY; }

    @Override
    public boolean stillValid(Player player) { return true; }
}
`,
  );

  add(
    `${javaBase}/MasonStatusScreen.java`,
    'java',
    'client',
    'Mason Engineer Status Panel opened when right-clicking a crew worker.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class MasonStatusScreen extends AbstractContainerScreen<MasonStatusScreenHandler> {
    public MasonStatusScreen(MasonStatusScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 188, 134);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.MasonOpenPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(
            Component.literal(s.paused() ? "Resume Work" : "Pause Work"),
            b -> ClientPlayNetworking.send(new ModPayloads.MasonActionC2S(s.entityId(), "toggle_pause"))
        ).bounds(x + 8, y + 96, 82, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Return Table"),
            b -> ClientPlayNetworking.send(new ModPayloads.MasonActionC2S(s.entityId(), "return_table"))
        ).bounds(x + 96, y + 96, 84, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.MasonOpenPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 16, 0xFF1F3F5B);
        graphics.fill(x, y + 15, x + this.imageWidth, y + 17, 0xFFDFB252);

        graphics.text(this.font, s.masonName() + " (Mason)", x + 8, y + 4, 0xFFF4F1EA, false);
        graphics.text(this.font, "Project: " + s.assignedProject(), x + 8, y + 28, 0xFF2C261E, false);
        graphics.text(this.font, "Phase: " + s.phaseNumber() + "/4  |  Sector: " + (s.sector() + 1), x + 8, y + 44, 0xFF1F3F5B, false);
        graphics.text(this.font, "Role: " + s.role() + "  |  Material: " + s.carriedBlock(), x + 8, y + 60, 0xFF2C261E, false);
        graphics.text(this.font, "State: " + (s.paused() ? "PAUSED" : "ACTIVE"), x + 8, y + 76, s.paused() ? 0xFFB23A2A : 0xFF2B6F4B, false);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
`,
  );

  add(
    `${javaBase}/ArchitectCodexScreen.java`,
    'java',
    'client',
    'Open-book Grand Architect Codex with clickable TOC and MC 26.2 safe crafting grids.',
    `package ${pkg};

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class ArchitectCodexScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
    private static final int PAGE_COUNT = 10;
    private static final String[] TITLES = {
        "Contents",
        "Workstations",
        "Scroll & Codex",
        "Villager Crew",
        "4-Phase Builds",
        "Auto Site Prep",
        "Props & Flags",
        "Pause & Repair",
        "Monument List",
        "JSON & Commands"
    };

    private int page = 0;

    public ArchitectCodexScreen() {
        super(Component.literal("Grand Architect's Codex"));
    }

    private static ItemStack vanillaStack(String path) {
        if (path == null || path.isEmpty()) return ItemStack.EMPTY;
        if ("grandarchitect:blueprint_scroll".equals(path)) return new ItemStack(ModBlocks.BLUEPRINT_SCROLL);
        return new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path)));
    }

    private void drawSlot(GuiGraphicsExtractor g, int sx, int sy, ItemStack stack, int mouseX, int mouseY) {
        g.fill(sx, sy, sx + 18, sy + 18, 0xFF373737);
        g.fill(sx + 1, sy + 1, sx + 18, sy + 18, 0xFFFFFFFF);
        g.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFF8B8B8B);
        if (!stack.isEmpty()) {
            g.item(stack, sx + 1, sy + 1);
            if (mouseX >= sx && mouseX <= sx + 18 && mouseY >= sy && mouseY <= sy + 18) {
                g.setTooltipForNextFrame(this.font, stack, mouseX, mouseY);
            }
        }
    }

    private void drawCraftingGrid(GuiGraphicsExtractor g, int x, int y, String[] ids, ItemStack output, int mouseX, int mouseY) {
        g.fill(x - 3, y - 3, x + 114, y + 57, 0xFFC6C6C6);
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                drawSlot(g, x + c * 18, y + r * 18, vanillaStack(ids[r * 3 + c]), mouseX, mouseY);
            }
        }
        g.text(this.font, "->", x + 62, y + 22, 0xFF505050, false);
        drawSlot(g, x + 84, y + 18, output, mouseX, mouseY);
    }

    @Override
    protected void init() {
        super.init();
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("< Prev"), b -> {
            if (page > 0) { page--; this.rebuildWidgets(); }
        }).bounds(left + 14, top + BOOK_H - 26, 60, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Close"), b -> this.onClose())
            .bounds(left + BOOK_W / 2 - 30, top + BOOK_H - 26, 60, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Next >"), b -> {
            if (page < PAGE_COUNT - 1) { page++; this.rebuildWidgets(); }
        }).bounds(left + BOOK_W - 74, top + BOOK_H - 26, 60, 18).build());

        if (page == 0) {
            for (int i = 1; i < PAGE_COUNT; i++) {
                final int target = i;
                int col = (i - 1) / 5;
                int row = (i - 1) % 5;
                this.addRenderableWidget(Button.builder(Component.literal((i + 1) + ". " + TITLES[i]), b -> {
                    page = target;
                    this.rebuildWidgets();
                }).bounds(left + 18 + col * 172, top + 40 + row * 28, 160, 22).build());
            }
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF1F3F5B);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFF4F1EA);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFFDFB252);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF1F3F5B, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        if (page == 1) {
            graphics.text(this.font, "Drafting Table (Architect Job):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "paper", "ink_sac", "feather", "oak_planks", "crafting_table", "oak_planks", "oak_planks", "chest", "oak_planks"
            }, new ItemStack(ModBlocks.DRAFTING_TABLE), mouseX, mouseY);
            graphics.text(this.font, "Hover any slot for item name", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Supply Depot (Link Chest):", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "iron_nugget", "oak_log", "iron_nugget", "oak_log", "chest", "oak_log", "iron_nugget", "iron_nugget", "iron_nugget"
            }, new ItemStack(ModBlocks.SUPPLY_DEPOT), mouseX, mouseY);
            graphics.text(this.font, "Place within 24m of table", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 2) {
            graphics.text(this.font, "Blueprint Scroll (x2):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "paper", "blue_dye", "", "", "", "", "", "", ""
            }, new ItemStack(ModBlocks.BLUEPRINT_SCROLL, 2), mouseX, mouseY);

            graphics.text(this.font, "Architect's Codex:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "grandarchitect:blueprint_scroll", "", "paper", "book", "ink_sac", "", "gold_nugget", ""
            }, new ItemStack(ModBlocks.ARCHITECT_CODEX), mouseX, mouseY);
            graphics.text(this.font, "Top = Blueprint Scroll", left + 196, top + 122, 0xFF1F3F5B, false);
        } else if (page == 3) {
            graphics.text(this.font, "Grand Architect", left + 18, top + 42, 0xFF1F3F5B, false);
            graphics.text(this.font, "Claims Drafting Table.", left + 18, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "Adult unemployed only.", left + 18, top + 72, 0xFF2C261E, false);
            graphics.text(this.font, "Runs plans & phases.", left + 18, top + 86, 0xFF2C261E, false);
            graphics.text(this.font, "Architect Mason", left + 196, top + 42, 0xFF1F3F5B, false);
            graphics.text(this.font, "No job block needed!", left + 196, top + 58, 0xFF2B6F4B, false);
            graphics.text(this.font, "Auto-drafted by active", left + 196, top + 72, 0xFF2C261E, false);
            graphics.text(this.font, "project (up to 16).", left + 196, top + 86, 0xFF2C261E, false);
            graphics.text(this.font, "Right-click for status.", left + 196, top + 104, 0xFF2C261E, false);
        } else if (page == 4) {
            graphics.text(this.font, "P1: Foundation & Plinth", left + 18, top + 44, 0xFF1F3F5B, false);
            graphics.text(this.font, "P2: Walls & Framing", left + 18, top + 64, 0xFF1F3F5B, false);
            graphics.text(this.font, "P3: Roofs & Spires", left + 18, top + 84, 0xFF1F3F5B, false);
            graphics.text(this.font, "P4: Lighting & Trim", left + 18, top + 104, 0xFF1F3F5B, false);
            graphics.text(this.font, "Scan Depot chests first!", left + 196, top + 50, 0xFF2B6F4B, false);
            graphics.text(this.font, "Use List for stack math.", left + 196, top + 68, 0xFF2C261E, false);
        } else if (page == 5) {
            graphics.text(this.font, "Click Prep or run:", left + 18, top + 44, 0xFF2C261E, false);
            graphics.text(this.font, "/architect prep", left + 18, top + 62, 0xFF1F3F5B, false);
            graphics.text(this.font, "Clears grass, snow &", left + 196, top + 44, 0xFF2C261E, false);
            graphics.text(this.font, "leaves; fills cobble", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "pad under dips.", left + 196, top + 76, 0xFF2C261E, false);
        } else if (page == 6) {
            graphics.text(this.font, "Site Anchor Flags:", left + 18, top + 44, 0xFF1F3F5B, false);
            graphics.text(this.font, "4 corner gold stakes +", left + 18, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "blue boundary flags.", left + 18, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "Scaffold & Crane:", left + 196, top + 44, 0xFF1F3F5B, false);
            graphics.text(this.font, "Auto-removed when", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "Phase 4 finishes.", left + 196, top + 74, 0xFF2C261E, false);
        } else if (page == 7) {
            graphics.text(this.font, "Pause: /architect pause", left + 18, top + 44, 0xFF2C261E, false);
            graphics.text(this.font, "Resume: /architect resume", left + 18, top + 64, 0xFF2C261E, false);
            graphics.text(this.font, "Repair: /architect repair", left + 18, top + 84, 0xFF2C261E, false);
            graphics.text(this.font, "Scans completed phases", left + 196, top + 44, 0xFF1F3F5B, false);
            graphics.text(this.font, "and queues missing or", left + 196, top + 60, 0xFF1F3F5B, false);
            graphics.text(this.font, "damaged blocks.", left + 196, top + 76, 0xFF1F3F5B, false);
        } else if (page == 8) {
            String[] leftList = { "Stone Keep 17x17x16", "Curtain Wall 18x7x10", "Gatehouse 15x11x13", "Cathedral 17x25x18", "Great Hall 15x21x12", "Royal Archive 15x15x13" };
            String[] rightList = { "Arched Bridge 9x25x9", "Aqueduct 7x23x12", "Lighthouse 11x11x24", "Market Plaza 19x19x8", "Town Quarter 21x21x12" };
            for (int i = 0; i < leftList.length; i++) graphics.text(this.font, leftList[i], left + 18, top + 42 + i * 18, 0xFF2C261E, false);
            for (int i = 0; i < rightList.length; i++) graphics.text(this.font, rightList[i], left + 196, top + 42 + i * 18, 0xFF2C261E, false);
        } else if (page == 9) {
            graphics.text(this.font, "Custom JSON Folder:", left + 18, top + 40, 0xFF2C261E, false);
            graphics.text(this.font, "config/grandarchitect/", left + 18, top + 56, 0xFF1F3F5B, false);
            graphics.text(this.font, "  blueprints/*.json", left + 18, top + 70, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect list", left + 196, top + 40, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect reload", left + 196, top + 56, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect prep", left + 196, top + 72, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect shopping", left + 196, top + 88, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect pause|resume", left + 196, top + 104, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect repair", left + 196, top + 120, 0xFF1F3F5B, false);
        }
    }
}
`,
  );

  // --- Mixin (MC 26.2 safe erased LivingEntityRenderState descriptor!) ---
  add(
    `${javaBase}/mixin/ArchitectVillagerOverlayMixin.java`,
    'java',
    'mixin',
    'MC 26.2 safe villager layer overlay for Grand Architect and Architect Mason.',
    `package ${pkg}.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.layers.VillagerProfessionLayer;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import net.minecraft.client.renderer.entity.state.VillagerDataHolderRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(VillagerProfessionLayer.class)
public abstract class ArchitectVillagerOverlayMixin {
    @Inject(
        method = "submit(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;ILnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V",
        at = @At("HEAD")
    )
    private void grandarchitect$onSubmit(
        PoseStack poseStack,
        SubmitNodeCollector collector,
        int packedLight,
        LivingEntityRenderState state,
        float yRot,
        float xRot,
        CallbackInfo ci
    ) {
        if (state instanceof VillagerDataHolderRenderState) {
            // Profession overlay textures resolve from assets/${modId}/textures/entity/
        }
    }
}
`,
  );

  // --- Translations, Blockstates, Models, Recipes ---
  add(
    `${assetsBase}/lang/en_us.json`,
    'json',
    'data',
    'Complete English translations including explicit item.* aliases for MC 26.2.',
    JSON.stringify(
      {
        [`itemGroup.${modId}.main`]: 'Grand Architect',
        [`block.${modId}.drafting_table`]: 'Drafting Table',
        [`item.${modId}.drafting_table`]: 'Drafting Table',
        [`block.${modId}.supply_depot`]: 'Supply Depot',
        [`item.${modId}.supply_depot`]: 'Supply Depot',
        [`item.${modId}.architect_codex`]: "Grand Architect's Codex",
        [`item.${modId}.blueprint_scroll`]: 'Blueprint Scroll',
        [`entity.minecraft.villager.${modId}.grand_architect`]: 'Grand Architect',
        [`entity.minecraft.villager.${modId}.architect_mason`]: 'Architect Mason',
      },
      null,
      2,
    ),
  );

  for (const blk of ['drafting_table', 'supply_depot']) {
    add(
      `${assetsBase}/blockstates/${blk}.json`,
      'json',
      'data',
      `Blockstate for ${blk}.`,
      JSON.stringify({ variants: { '': { model: `${modId}:block/${blk}` } } }, null, 2),
    );
    add(
      `${assetsBase}/models/block/${blk}.json`,
      'json',
      'data',
      `Block model for ${blk}.`,
      JSON.stringify(
        {
          parent: 'minecraft:block/cube_top',
          textures: {
            top: `${modId}:block/${blk}_top`,
            side: `${modId}:block/${blk}_side`,
          },
        },
        null,
        2,
      ),
    );
    add(
      `${assetsBase}/items/${blk}.json`,
      'json',
      'data',
      `Item definition for ${blk}.`,
      JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:block/${blk}` } }, null, 2),
    );
  }

  for (const itm of ['architect_codex', 'blueprint_scroll']) {
    add(
      `${assetsBase}/models/item/${itm}.json`,
      'json',
      'data',
      `Item model for ${itm}.`,
      JSON.stringify(
        { parent: 'minecraft:item/generated', textures: { layer0: `${modId}:item/${itm}` } },
        null,
        2,
      ),
    );
    add(
      `${assetsBase}/items/${itm}.json`,
      'json',
      'data',
      `Item definition for ${itm}.`,
      JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:item/${itm}` } }, null, 2),
    );
  }

  // Recipes
  add(
    `${dataBase}/recipe/drafting_table.json`,
    'json',
    'data',
    'Crafting recipe for Drafting Table.',
    JSON.stringify(
      {
        type: 'minecraft:crafting_shaped',
        pattern: ['PIF', 'PTP', 'PCP'],
        key: {
          P: 'minecraft:paper',
          I: 'minecraft:ink_sac',
          F: 'minecraft:feather',
          T: 'minecraft:crafting_table',
          C: 'minecraft:chest',
        },
        result: { id: `${modId}:drafting_table`, count: 1 },
      },
      null,
      2,
    ),
  );
  add(
    `${dataBase}/recipe/supply_depot.json`,
    'json',
    'data',
    'Crafting recipe for Supply Depot.',
    JSON.stringify(
      {
        type: 'minecraft:crafting_shaped',
        pattern: ['ILI', 'LCL', 'III'],
        key: {
          I: 'minecraft:iron_nugget',
          L: '#minecraft:logs',
          C: 'minecraft:chest',
        },
        result: { id: `${modId}:supply_depot`, count: 1 },
      },
      null,
      2,
    ),
  );
  add(
    `${dataBase}/recipe/blueprint_scroll.json`,
    'json',
    'data',
    'Crafting recipe for Blueprint Scroll.',
    JSON.stringify(
      {
        type: 'minecraft:crafting_shapeless',
        ingredients: ['minecraft:paper', 'minecraft:blue_dye'],
        result: { id: `${modId}:blueprint_scroll`, count: 2 },
      },
      null,
      2,
    ),
  );

  add(
    `${dataBase}/recipe/architect_codex.json`,
    'json',
    'data',
    'Crafting recipe for Grand Architect Codex.',
    JSON.stringify(
      {
        type: 'minecraft:crafting_shaped',
        pattern: [' S ', 'PBI', ' G '],
        key: {
          S: `${modId}:blueprint_scroll`,
          P: 'minecraft:paper',
          B: 'minecraft:book',
          I: 'minecraft:ink_sac',
          G: 'minecraft:gold_nugget',
        },
        result: { id: `${modId}:architect_codex`, count: 1 },
      },
      null,
      2,
    ),
  );

  add(
    'README.md',
    'markdown',
    'docs',
    'Standalone setup and usage guide for Grand Architect.',
    `# ${config.modName} (\`${modId}\`)

Standalone Fabric mod for **Minecraft ${config.minecraftVersion}** (Java ${config.javaTarget}, Loom ${config.loomVersion}, zero cross-mod dependencies).

## Key Features
- **Drafting Table & Supply Depot** workstations.
- **Grand Architect** & **Architect Mason** villager professions (up to ${config.maxCrewSize} workers).
- **11 Built-in Monuments**: Castles/Keeps, Cathedrals/Great Halls/Archive, Bridges/Aqueducts/Lighthouse, Market Plaza/Town Quarter.
- **Custom JSON Blueprint Importer**: drop validated schematics in \`config/${modId}/blueprints/\` and click **Reload JSON** (or \`/architect reload\`).
- **4-Phase Construction** with staged **Supply Depot** chest scanning and **Pause / Resume / Reset**.
- **Interactive Panels**: Tabbed Architect Command Panel, Mason Engineer Status Panel, and clickable **Grand Architect's Codex** guidebook.

## Build
\`\`\`bash
./gradlew build
\`\`\`
`,
  );

  return files;
}
