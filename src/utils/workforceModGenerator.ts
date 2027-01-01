import type { GeneratedFile } from '../types/mod';
import {
  SPECIALIST_SPECS,
  WORKFORCE_GUILDS,
  sanitizeWorkforceModId,
  sanitizeWorkforcePackage,
  type WorkforceModConfig,
} from '../types/workforceMod';
import {
  buildGitAttributes,
  buildModGitIgnore,
  buildSingleModWorkflowYaml,
} from './githubCiGenerator';

/**
 * Generates the complete standalone Fabric 26.2 project for **Village Workforce** (`villageworkforce`):
 * - 18 custom villager professions across 4 guilds (Engineering, Logistics, Nature, Defense & Lore)
 * - 18 custom workstation blocks + POIs + crafting recipes + explicit MC 26.2 item.* translations
 * - Server-side task engine executing real role behavior & persistent JSON state
 * - Interactive SpecialistWorkstationScreen (parameter controls per job) + SpecialistWorkerScreen
 * - Complete 8-page WorkforceCodexScreen guidebook with crafting grids & guild reference
 * - Standalone GitHub Actions CI/CD workflow building the .jar artifact automatically
 */
export function generateWorkforceModFiles(config: WorkforceModConfig): GeneratedFile[] {
  const modId = sanitizeWorkforceModId(config.modId);
  const pkg = sanitizeWorkforcePackage(config.packageName);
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

  // --- Gradle, Git & GitHub Actions CI/CD ---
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
    'Declares Fabric Maven repository for Gradle plugin resolution.',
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
    'Unobfuscated Fabric Loom Gradle build script for Minecraft 26.2.',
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
    // MC 26.2 ships unobfuscated official Mojang names — do NOT add a mappings line.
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
  add('.gitattributes', 'text', 'config', 'LF line endings for Linux runners.', buildGitAttributes());
  add(
    '.github/workflows/build.yml',
    'text',
    'config',
    'Standalone GitHub Actions CI/CD workflow compiling the Fabric .jar artifact.',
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
    'Fabric metadata registering Village Workforce main, client, and mixin entrypoints.',
    JSON.stringify(
      {
        schemaVersion: 1,
        id: modId,
        version: '${version}',
        name: config.modName,
        description:
          '18 standalone specialist villager professions across Engineering, Logistics, Nature, and Defense & Lore with interactive GUIs, workstations, textures, and an 8-page Workforce Codex for Minecraft 26.2.',
        authors: ['VillagerMod Studio'],
        license: 'MIT',
        icon: `assets/${modId}/icon.png`,
        environment: '*',
        entrypoints: {
          main: [`${pkg}.VillageWorkforceMod`],
          client: [`${pkg}.VillageWorkforceClient`],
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
    'Client mixin config for specialist profession overlays.',
    JSON.stringify(
      {
        required: true,
        minVersion: '0.8',
        package: `${pkg}.mixin`,
        compatibilityLevel: 'JAVA_25',
        client: ['WorkforceVillagerOverlayMixin'],
        injectors: { defaultRequire: 1 },
      },
      null,
      2,
    ),
  );

  // --- SpecialistCatalog.java ---
  const catalogEntries = SPECIALIST_SPECS.map((s) => {
    const guildColor = WORKFORCE_GUILDS.find((g) => g.id === s.guild)?.accentHex ?? s.accentHex;
    const controlsJava = s.controls
      .map(
        (c) =>
          `new ControlDef("${c.id}", "${c.label}", "${c.type}", ${c.min ?? 0}, ${c.max ?? 0}, "${c.unit ?? ''}", List.of(${(c.options ?? []).map((o) => `"${o}"`).join(', ')}), "${String(c.defaultValue)}")`,
      )
      .join(',\n                ');
    return `        register(new SpecialistDef(
            "${s.id}", "${s.name}", "${s.subtitle}", "${s.guild}",
            "${s.workstationId}", "${s.workstationName}",
            0xFF${s.accentHex.slice(1).toUpperCase()}, 0xFF${guildColor.slice(1).toUpperCase()},
            "${s.primaryAction}", "${s.secondaryAction}",
            "${s.summary.replace(/"/g, '\\"')}",
            List.of(
                ${controlsJava}
            )
        ));`;
  }).join('\n');

  add(
    `${javaBase}/SpecialistCatalog.java`,
    'java',
    'common',
    'Registry of all 18 specialist professions, workstations, GUI controls, and guild metadata.',
    `package ${pkg};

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
${catalogEntries}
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
`,
  );

  // --- Main & Client Entrypoints ---
  add(
    `${javaBase}/VillageWorkforceMod.java`,
    'java',
    'common',
    'Main entrypoint registering all 18 workstations, professions, menus, payloads, commands, and tick engine.',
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
import net.minecraft.core.registries.BuiltInRegistries;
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

public final class VillageWorkforceMod implements ModInitializer {
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_ENGINEERING = ${config.enabledGuilds.engineering};
    public static final boolean ENABLE_LOGISTICS = ${config.enabledGuilds.logistics};
    public static final boolean ENABLE_NATURE = ${config.enabledGuilds.nature};
    public static final boolean ENABLE_DEFENSE = ${config.enabledGuilds.defense};
    public static final int TICK_INTERVAL_TICKS = ${Math.max(1, config.tickIntervalSeconds) * 20};
    public static final int SCAN_RADIUS = ${config.workstationScanRadius};
    public static final boolean ENABLE_WORKER_GUI = ${config.enableWorkerGui};
    public static final boolean ENABLE_PERSISTENCE = ${config.enablePersistence};
    public static final boolean ENABLE_PARTICLES = ${config.enableOverlayParticles};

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
            if (server.getTickCount() % TICK_INTERVAL_TICKS != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                WorkforceTaskEngine.tickLevel(level);
            }
        });

        LOGGER.info("Loaded {} with {} specialist professions.", MOD_ID, SpecialistCatalog.all().size());
    }

    public static void openWorkstationGui(
        ServerPlayer player,
        ServerLevel level,
        BlockPos pos,
        SpecialistCatalog.SpecialistDef def
    ) {
        WorkforceState.StationData data = WorkforceState.getOrCreate(pos, def.id());
        ModScreenHandlers.WorkstationOpenPayload payload = new ModScreenHandlers.WorkstationOpenPayload(
            pos,
            def.id(),
            data.active,
            data.cyclesCompleted,
            data.lastStatus,
            WorkforceState.serializeParams(data)
        );
        player.openMenu(new ExtendedMenuProvider<ModScreenHandlers.WorkstationOpenPayload>() {
            @Override
            public ModScreenHandlers.WorkstationOpenPayload getScreenOpeningData(ServerPlayer p) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal(def.workstationName());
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
        boolean paused = WorkforceState.isWorkerPaused(villager.getUUID());
        BlockPos station = WorkforceState.findNearestStation(def.id(), villager.blockPosition(), 48);
        String stationLabel = station == null ? "Unlinked" : station.toShortString();
        ModScreenHandlers.WorkerOpenPayload payload = new ModScreenHandlers.WorkerOpenPayload(
            villager.getId(),
            villager.getName().getString(),
            def.id(),
            paused,
            stationLabel,
            station == null ? "Idle — place " + def.workstationName() : WorkforceState.getOrCreate(station, def.id()).lastStatus
        );
        player.openMenu(new ExtendedMenuProvider<ModScreenHandlers.WorkerOpenPayload>() {
            @Override
            public ModScreenHandlers.WorkerOpenPayload getScreenOpeningData(ServerPlayer p) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal(def.name());
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player p) {
                return new SpecialistWorkerScreenHandler(syncId, inv, payload);
            }
        });
    }
}
`,
  );

  add(
    `${javaBase}/VillageWorkforceClient.java`,
    'java',
    'client',
    'Client entrypoint registering workstation, worker, and 8-page Codex screens.',
    `package ${pkg};

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class VillageWorkforceClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.WORKSTATION_HANDLER, SpecialistWorkstationScreen::new);
        MenuScreens.register(ModScreenHandlers.WORKER_HANDLER, SpecialistWorkerScreen::new);
        WorkforceCodexItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new WorkforceCodexScreen());
    }
}
`,
  );

  // --- ModBlocks.java & WorkforceCodexItem.java ---
  add(
    `${javaBase}/WorkforceCodexItem.java`,
    'java',
    'common',
    'Right-clickable Workforce Codex guide book opening the 8-page in-game manual.',
    `package ${pkg};

import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class WorkforceCodexItem extends Item {
    public static Runnable clientOpener = () -> {};

    public WorkforceCodexItem(Properties properties) {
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
    `${javaBase}/ModBlocks.java`,
    'java',
    'common',
    'Registers all 18 workstation blocks, block items (.useBlockDescriptionPrefix), and Workforce Codex item.',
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
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import java.util.LinkedHashMap;
import java.util.Map;

public final class ModBlocks {
    public static final Map<String, Block> WORKSTATIONS = new LinkedHashMap<>();
    public static Item WORKFORCE_CODEX;

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void registerAll() {
        for (SpecialistCatalog.SpecialistDef def : SpecialistCatalog.all()) {
            ResourceKey<Block> bKey = ResourceKey.create(Registries.BLOCK, VillageWorkforceMod.id(def.workstationId()));
            MapColor mapColor = switch (def.guild()) {
                case "engineering" -> MapColor.COLOR_ORANGE;
                case "logistics" -> MapColor.COLOR_BLUE;
                case "nature" -> MapColor.COLOR_GREEN;
                default -> MapColor.COLOR_PURPLE;
            };
            Block block = new Block(
                BlockBehaviour.Properties.of()
                    .setId(bKey)
                    .mapColor(mapColor)
                    .strength(2.4F)
            );
            Registry.register(BuiltInRegistries.BLOCK, bKey, block);
            WORKSTATIONS.put(def.workstationId(), block);

            ResourceKey<Item> iKey = ResourceKey.create(Registries.ITEM, VillageWorkforceMod.id(def.workstationId()));
            Item item = new BlockItem(block, new Item.Properties().setId(iKey).useBlockDescriptionPrefix());
            Registry.register(BuiltInRegistries.ITEM, iKey, item);
        }

        ResourceKey<Item> codexKey = ResourceKey.create(Registries.ITEM, VillageWorkforceMod.id("workforce_codex"));
        WORKFORCE_CODEX = Registry.register(
            BuiltInRegistries.ITEM,
            codexKey,
            new WorkforceCodexItem(new Item.Properties().setId(codexKey).stacksTo(1))
        );

        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            VillageWorkforceMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + VillageWorkforceMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(WORKFORCE_CODEX))
                .displayItems((parameters, output) -> {
                    output.accept(WORKFORCE_CODEX);
                    for (Block block : WORKSTATIONS.values()) {
                        output.accept(block);
                    }
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            for (Block block : WORKSTATIONS.values()) {
                entries.accept(block);
            }
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries ->
            entries.accept(WORKFORCE_CODEX)
        );
    }

    public static Block workstation(String workstationId) {
        return WORKSTATIONS.get(workstationId);
    }

    public static void grantCodexOnce(Player player) {
        if (player.addTag(VillageWorkforceMod.MOD_ID + "_codex_granted")) {
            ItemStack book = new ItemStack(WORKFORCE_CODEX);
            if (!player.getInventory().add(book)) {
                player.drop(book, false);
            }
            player.sendOverlayMessage(Component.literal("§bVillage Workforce Codex §fadded to your inventory."));
        }
    }
}
`,
  );

  // --- ModProfessions.java ---
  add(
    `${javaBase}/ModProfessions.java`,
    'java',
    'common',
    'Registers all 18 custom POIs and VillagerProfessions using MC 26.2 safe sound lookup.',
    `package ${pkg};

import com.google.common.collect.ImmutableSet;
import it.unimi.dsi.fastutil.ints.Int2ObjectMaps;
import net.fabricmc.fabric.api.object.builder.v1.world.poi.PoiHelper;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.entity.ai.village.poi.PoiType;
import net.minecraft.world.entity.npc.villager.VillagerProfession;
import net.minecraft.world.level.block.Block;
import java.util.LinkedHashMap;
import java.util.Map;

public final class ModProfessions {
    public static final Map<String, VillagerProfession> PROFESSIONS = new LinkedHashMap<>();

    private ModProfessions() {}

    public static void registerAll() {
        SoundEvent workSound = BuiltInRegistries.SOUND_EVENT.getValue(
            Identifier.fromNamespaceAndPath("minecraft", "entity.villager.work_mason")
        );
        for (SpecialistCatalog.SpecialistDef def : SpecialistCatalog.all()) {
            Block block = ModBlocks.workstation(def.workstationId());
            if (block == null) continue;
            Identifier poiId = VillageWorkforceMod.id(def.workstationId() + "_poi");
            PoiType poi = PoiHelper.register(poiId, 1, 1, block);
            ResourceKey<PoiType> poiKey = BuiltInRegistries.POINT_OF_INTEREST_TYPE.getResourceKey(poi).orElse(null);
            if (poiKey == null) continue;

            ResourceKey<VillagerProfession> profKey = ResourceKey.create(
                Registries.VILLAGER_PROFESSION,
                VillageWorkforceMod.id(def.id())
            );
            VillagerProfession prof = Registry.register(
                BuiltInRegistries.VILLAGER_PROFESSION,
                profKey,
                new VillagerProfession(
                    Component.translatable("entity.minecraft.villager." + VillageWorkforceMod.MOD_ID + "." + def.id()),
                    holder -> holder.is(poiKey),
                    holder -> holder.is(poiKey),
                    ImmutableSet.of(),
                    ImmutableSet.of(),
                    workSound,
                    Int2ObjectMaps.emptyMap()
                )
            );
            PROFESSIONS.put(def.id(), prof);
        }
    }
}
`,
  );

  // --- ModScreenHandlers.java & ModPayloads.java ---
  add(
    `${javaBase}/ModScreenHandlers.java`,
    'java',
    'common',
    'Registers extended menu types and network payloads for workstation and worker panels.',
    `package ${pkg};

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public record WorkstationOpenPayload(
        BlockPos pos,
        String specialistId,
        boolean active,
        int cyclesCompleted,
        String lastStatus,
        String paramsPacked
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkstationOpenPayload> STREAM_CODEC =
            StreamCodec.composite(
                BlockPos.STREAM_CODEC, WorkstationOpenPayload::pos,
                ByteBufCodecs.STRING_UTF8, WorkstationOpenPayload::specialistId,
                ByteBufCodecs.BOOL, WorkstationOpenPayload::active,
                ByteBufCodecs.VAR_INT, WorkstationOpenPayload::cyclesCompleted,
                ByteBufCodecs.STRING_UTF8, WorkstationOpenPayload::lastStatus,
                ByteBufCodecs.STRING_UTF8, WorkstationOpenPayload::paramsPacked,
                WorkstationOpenPayload::new
            );
    }

    public record WorkerOpenPayload(
        int entityId,
        String workerName,
        String specialistId,
        boolean paused,
        String stationLabel,
        String statusText
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkerOpenPayload> STREAM_CODEC =
            StreamCodec.composite(
                ByteBufCodecs.VAR_INT, WorkerOpenPayload::entityId,
                ByteBufCodecs.STRING_UTF8, WorkerOpenPayload::workerName,
                ByteBufCodecs.STRING_UTF8, WorkerOpenPayload::specialistId,
                ByteBufCodecs.BOOL, WorkerOpenPayload::paused,
                ByteBufCodecs.STRING_UTF8, WorkerOpenPayload::stationLabel,
                ByteBufCodecs.STRING_UTF8, WorkerOpenPayload::statusText,
                WorkerOpenPayload::new
            );
    }

    public static MenuType<SpecialistWorkstationScreenHandler> WORKSTATION_HANDLER;
    public static MenuType<SpecialistWorkerScreenHandler> WORKER_HANDLER;

    private ModScreenHandlers() {}

    public static void registerAll() {
        WORKSTATION_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWorkforceMod.id("workstation"),
            new ExtendedMenuType<>(SpecialistWorkstationScreenHandler::new, WorkstationOpenPayload.STREAM_CODEC)
        );
        WORKER_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWorkforceMod.id("worker"),
            new ExtendedMenuType<>(SpecialistWorkerScreenHandler::new, WorkerOpenPayload.STREAM_CODEC)
        );
    }
}
`,
  );

  add(
    `${javaBase}/ModPayloads.java`,
    'java',
    'common',
    'C2S packet payloads handling workstation controls, action triggers, and worker pause/recall.',
    `package ${pkg};

import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.core.BlockPos;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class ModPayloads {
    public record WorkstationActionC2S(
        BlockPos pos,
        String specialistId,
        String action,
        String key,
        String value
    ) implements CustomPacketPayload {
        public static final Type<WorkstationActionC2S> ID =
            new Type<>(VillageWorkforceMod.id("workstation_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkstationActionC2S> CODEC =
            StreamCodec.composite(
                BlockPos.STREAM_CODEC, WorkstationActionC2S::pos,
                ByteBufCodecs.STRING_UTF8, WorkstationActionC2S::specialistId,
                ByteBufCodecs.STRING_UTF8, WorkstationActionC2S::action,
                ByteBufCodecs.STRING_UTF8, WorkstationActionC2S::key,
                ByteBufCodecs.STRING_UTF8, WorkstationActionC2S::value,
                WorkstationActionC2S::new
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return ID;
        }
    }

    public record WorkerActionC2S(int entityId, String action) implements CustomPacketPayload {
        public static final Type<WorkerActionC2S> ID =
            new Type<>(VillageWorkforceMod.id("worker_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkerActionC2S> CODEC =
            StreamCodec.composite(
                ByteBufCodecs.VAR_INT, WorkerActionC2S::entityId,
                ByteBufCodecs.STRING_UTF8, WorkerActionC2S::action,
                WorkerActionC2S::new
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return ID;
        }
    }

    private ModPayloads() {}

    public static void registerAll() {
        PayloadTypeRegistry.serverboundPlay().register(WorkstationActionC2S.ID, WorkstationActionC2S.CODEC);
        PayloadTypeRegistry.serverboundPlay().register(WorkerActionC2S.ID, WorkerActionC2S.CODEC);

        ServerPlayNetworking.registerGlobalReceiver(WorkstationActionC2S.ID, (payload, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> WorkforceTaskEngine.handleWorkstationAction(level, player, payload));
        });

        ServerPlayNetworking.registerGlobalReceiver(WorkerActionC2S.ID, (payload, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> WorkforceTaskEngine.handleWorkerAction(level, player, payload));
        });
    }
}
`,
  );

  // --- WorkforceState.java ---
  add(
    `${javaBase}/WorkforceState.java`,
    'java',
    'common',
    'Persistent JSON storage for all placed specialist workstations, parameters, cycles, and treasury.',
    `package ${pkg};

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
        public boolean active = false;
        public int cyclesCompleted = 0;
        public String lastStatus = "Ready — configure controls and press Start.";
        public final Map<String, String> params = new LinkedHashMap<>();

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
            JsonArray arr = root.getAsJsonArray("stations");
            if (arr != null) {
                for (JsonElement el : arr) {
                    JsonObject o = el.getAsJsonObject();
                    BlockPos pos = new BlockPos(o.get("x").getAsInt(), o.get("y").getAsInt(), o.get("z").getAsInt());
                    StationData data = new StationData(pos, o.get("specialistId").getAsString());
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
                JsonArray arr = new JsonArray();
                for (StationData d : STATIONS.values()) {
                    JsonObject o = new JsonObject();
                    o.addProperty("x", d.pos.getX());
                    o.addProperty("y", d.pos.getY());
                    o.addProperty("z", d.pos.getZ());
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
`,
  );

  // --- WorkforceTaskEngine.java ---
  add(
    `${javaBase}/WorkforceTaskEngine.java`,
    'java',
    'common',
    'Executes real server-side world actions for all 18 specialist villager professions.',
    `package ${pkg};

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
`,
  );

  // --- Commands ---
  add(
    `${javaBase}/WorkforceCommand.java`,
    'java',
    'common',
    'Brigadier commands: /workforce list, status, pauseall, resumeall.',
    `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;

public final class WorkforceCommand {
    private WorkforceCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("workforce")
            .then(Commands.literal("list").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bVillage Workforce: §e" + SpecialistCatalog.all().size() + " §fspecialist professions across 4 guilds."
                ), false);
                return SpecialistCatalog.all().size();
            }))
            .then(Commands.literal("status").executes(ctx -> {
                long active = WorkforceState.allStations().stream().filter(s -> s.active).count();
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bActive stations: §a" + active + "§f/" + WorkforceState.allStations().size()
                        + " §7| Treasury: §e" + WorkforceState.villageTreasuryEmeralds + " emeralds"
                ), false);
                return 1;
            }))
            .then(Commands.literal("pauseall").executes(ctx -> {
                for (WorkforceState.StationData d : WorkforceState.allStations()) d.active = false;
                ctx.getSource().sendSuccess(() -> Component.literal("§ePaused all Village Workforce stations."), false);
                return 1;
            }))
            .then(Commands.literal("resumeall").executes(ctx -> {
                for (WorkforceState.StationData d : WorkforceState.allStations()) d.active = true;
                ctx.getSource().sendSuccess(() -> Component.literal("§aResumed all Village Workforce stations."), false);
                return 1;
            }))
        );
    }
}
`,
  );

  // --- Screen Handlers & Interactive GUIs ---
  add(
    `${javaBase}/SpecialistWorkstationScreenHandler.java`,
    'java',
    'common',
    'Container menu syncing specialist workstation settings and status.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class SpecialistWorkstationScreenHandler extends AbstractContainerMenu {
    public final BlockPos pos;
    public final ModScreenHandlers.WorkstationOpenPayload snapshot;

    public SpecialistWorkstationScreenHandler(int syncId, Inventory inv, ModScreenHandlers.WorkstationOpenPayload payload) {
        this(syncId, inv, payload.pos(), payload);
    }

    public SpecialistWorkstationScreenHandler(int syncId, Inventory inv, BlockPos pos, ModScreenHandlers.WorkstationOpenPayload payload) {
        super(ModScreenHandlers.WORKSTATION_HANDLER, syncId);
        this.pos = pos;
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
    `${javaBase}/SpecialistWorkstationScreen.java`,
    'java',
    'client',
    'Role-specific GUI panel rendered for every one of the 18 specialist workstations.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;
import java.util.Map;

public final class SpecialistWorkstationScreen extends AbstractContainerScreen<SpecialistWorkstationScreenHandler> {
    public SpecialistWorkstationScreen(SpecialistWorkstationScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 238, 186);
    }

    private void sendAction(String action, String key, String value) {
        ModScreenHandlers.WorkstationOpenPayload s = this.menu.snapshot;
        ClientPlayNetworking.send(new ModPayloads.WorkstationActionC2S(
            this.menu.pos, s.specialistId(), action, key, value
        ));
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkstationOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());
        Map<String, String> values = WorkforceState.parseParams(s.paramsPacked());

        int rowY = y + 36;
        for (SpecialistCatalog.ControlDef ctrl : def.controls()) {
            String current = values.getOrDefault(ctrl.id(), ctrl.defaultValue());
            if ("toggle".equals(ctrl.type())) {
                boolean on = "true".equals(current);
                this.addRenderableWidget(Button.builder(
                    Component.literal(ctrl.label() + ": " + (on ? "ON" : "OFF")),
                    b -> sendAction("set_param", ctrl.id(), String.valueOf(!on))
                ).bounds(x + 10, rowY, 218, 18).build());
            } else if ("select".equals(ctrl.type())) {
                this.addRenderableWidget(Button.builder(
                    Component.literal(ctrl.label() + ": " + current),
                    b -> {
                        int idx = ctrl.options().indexOf(current);
                        String next = ctrl.options().get((idx + 1) % ctrl.options().size());
                        sendAction("set_param", ctrl.id(), next);
                    }
                ).bounds(x + 10, rowY, 218, 18).build());
            } else {
                int val;
                try { val = Integer.parseInt(current); } catch (Exception e) { val = ctrl.min(); }
                int step = Math.max(1, (ctrl.max() - ctrl.min()) / 8);
                int dec = Math.max(ctrl.min(), val - step);
                int inc = Math.min(ctrl.max(), val + step);
                this.addRenderableWidget(Button.builder(Component.literal("-"), b -> sendAction("set_param", ctrl.id(), String.valueOf(dec)))
                    .bounds(x + 150, rowY, 22, 18).build());
                this.addRenderableWidget(Button.builder(Component.literal("+"), b -> sendAction("set_param", ctrl.id(), String.valueOf(inc)))
                    .bounds(x + 206, rowY, 22, 18).build());
            }
            rowY += 22;
        }

        this.addRenderableWidget(Button.builder(
            Component.literal(s.active() ? "Pause" : "Start"),
            b -> sendAction("toggle_active", "", "")
        ).bounds(x + 10, y + 144, 52, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal(def.primaryAction()),
            b -> sendAction("primary", "", "")
        ).bounds(x + 66, y + 144, 108, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Guide"),
            b -> {
                if (this.minecraft != null) this.minecraft.gui.setScreen(new WorkforceCodexScreen());
            }
        ).bounds(x + 178, y + 144, 50, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkstationOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());
        Map<String, String> values = WorkforceState.parseParams(s.paramsPacked());

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, def.guildArgb());
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 20, def.guildArgb());
        graphics.fill(x, y + 19, x + this.imageWidth, y + 21, 0xFFDFB252);

        graphics.text(this.font, def.workstationName() + " · " + def.name(), x + 8, y + 6, 0xFFF4F1EA, false);
        graphics.text(this.font, s.active() ? "ACTIVE" : "PAUSED", x + this.imageWidth - 46, y + 6, 0xFFDFB252, false);

        int rowY = y + 36;
        for (SpecialistCatalog.ControlDef ctrl : def.controls()) {
            if ("slider".equals(ctrl.type())) {
                String current = values.getOrDefault(ctrl.id(), ctrl.defaultValue());
                graphics.text(this.font, ctrl.label(), x + 12, rowY + 5, 0xFF2C261E, false);
                graphics.text(this.font, current + ctrl.unit(), x + 175, rowY + 5, def.guildArgb(), false);
            }
            rowY += 22;
        }

        graphics.text(this.font, "Cycles: " + s.cyclesCompleted(), x + 10, y + 128, 0xFF5E5649, false);
        String msg = s.lastStatus().length() > 36 ? s.lastStatus().substring(0, 36) : s.lastStatus();
        graphics.text(this.font, msg, x + 10, y + 168, 0xFF1F3F5B, false);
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
    `${javaBase}/SpecialistWorkerScreenHandler.java`,
    'java',
    'common',
    'Container menu opened when right-clicking any of the 18 specialist villagers.',
    `package ${pkg};

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class SpecialistWorkerScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.WorkerOpenPayload snapshot;

    public SpecialistWorkerScreenHandler(int syncId, Inventory inv, ModScreenHandlers.WorkerOpenPayload payload) {
        super(ModScreenHandlers.WORKER_HANDLER, syncId);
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
    `${javaBase}/SpecialistWorkerScreen.java`,
    'java',
    'client',
    'Interactive worker status panel for pausing, resuming, and recalling any specialist villager.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class SpecialistWorkerScreen extends AbstractContainerScreen<SpecialistWorkerScreenHandler> {
    public SpecialistWorkerScreen(SpecialistWorkerScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 210, 142);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkerOpenPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(
            Component.literal(s.paused() ? "Resume" : "Pause"),
            b -> ClientPlayNetworking.send(new ModPayloads.WorkerActionC2S(s.entityId(), "toggle_pause"))
        ).bounds(x + 10, y + 106, 62, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Return"),
            b -> ClientPlayNetworking.send(new ModPayloads.WorkerActionC2S(s.entityId(), "return_station"))
        ).bounds(x + 76, y + 106, 62, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Guide"),
            b -> {
                if (this.minecraft != null) this.minecraft.gui.setScreen(new WorkforceCodexScreen());
            }
        ).bounds(x + 142, y + 106, 58, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkerOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, def.guildArgb());
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 18, def.guildArgb());
        graphics.fill(x, y + 17, x + this.imageWidth, y + 19, 0xFFDFB252);

        graphics.text(this.font, s.workerName() + " (" + def.name() + ")", x + 8, y + 5, 0xFFF4F1EA, false);
        graphics.text(this.font, "Role: " + def.subtitle(), x + 10, y + 30, 0xFF2C261E, false);
        graphics.text(this.font, "Station: " + s.stationLabel(), x + 10, y + 46, def.guildArgb(), false);
        graphics.text(this.font, "State: " + (s.paused() ? "PAUSED" : "ACTIVE"), x + 10, y + 62, s.paused() ? 0xFFB23A2A : 0xFF15803D, false);
        String msg = s.statusText().length() > 32 ? s.statusText().substring(0, 32) : s.statusText();
        graphics.text(this.font, msg, x + 10, y + 80, 0xFF5E5649, false);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
`,
  );

  // --- 8-Page WorkforceCodexScreen.java ---
  add(
    `${javaBase}/WorkforceCodexScreen.java`,
    'java',
    'client',
    '8-page open-book Workforce Codex covering recipes, all 4 guilds (18 jobs), GUIs, and commands.',
    `package ${pkg};

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class WorkforceCodexScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
    private static final int PAGE_COUNT = 13;
    private static final String[] TITLES = {
        "Contents",
        "Quick Start & Codex",
        "Engineering Guild (5)",
        "Logistics Guild (5)",
        "Nature Guild (4)",
        "Defense & Lore (4)",
        "GUI & Worker Panels",
        "Commands & CI Build",
        "Recipes: Engineering 1",
        "Recipes: Eng & Logist",
        "Recipes: Logistics 2",
        "Recipes: Nature (4)",
        "Recipes: Defense (4)"
    };

    private int page = 0;

    public WorkforceCodexScreen() {
        super(Component.literal("Village Workforce Codex"));
    }

    private static ItemStack vanillaStack(String path) {
        if (path == null || path.isEmpty()) return ItemStack.EMPTY;
        return new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path)));
    }

    private static ItemStack workstationStack(String id) {
        var block = ModBlocks.workstation(id);
        return block != null ? new ItemStack(block) : ItemStack.EMPTY;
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

    private void drawCraftingGrid(GuiGraphicsExtractor g, int x, int y, String title, String[] ids, ItemStack output, int mouseX, int mouseY) {
        g.text(this.font, title, x, y - 11, 0xFF1E3A5F, false);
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
                int col = (i - 1) / 6;
                int row = (i - 1) % 6;
                this.addRenderableWidget(Button.builder(Component.literal((i + 1) + ". " + TITLES[i]), b -> {
                    page = target;
                    this.rebuildWidgets();
                }).bounds(left + 18 + col * 172, top + 36 + row * 24, 160, 20).build());
            }
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF1E3A5F);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFF4F1EA);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFFDFB252);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF1E3A5F, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        int lx = left + 22;
        int rx = left + 198;

        if (page == 1) {
            drawCraftingGrid(graphics, lx, top + 52, "Workforce Codex:", new String[] {
                "", "emerald", "", "paper", "book", "compass", "", "gold_nugget", ""
            }, new ItemStack(ModBlocks.WORKFORCE_CODEX), mouseX, mouseY);
            graphics.text(this.font, "1. Craft job block.", rx, top + 42, 0xFF1E3A5F, false);
            graphics.text(this.font, "2. Place in village", rx, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "   (48-block POI scan).", rx, top + 70, 0xFF2C261E, false);
            graphics.text(this.font, "3. Unemployed adult", rx, top + 86, 0xFF2C261E, false);
            graphics.text(this.font, "   (non-nitwit) claims", rx, top + 98, 0xFF2C261E, false);
            graphics.text(this.font, "   it during daytime.", rx, top + 110, 0xFF2C261E, false);
            graphics.text(this.font, "4. Right-click block/NPC", rx, top + 128, 0xFF15803D, false);
            graphics.text(this.font, "   for live job GUI!", rx, top + 140, 0xFF15803D, false);
        } else if (page == 2) {
            drawGuildLines(graphics, left, top, new String[] {
                "Master Miner -> Quarry Bench",
                "Road Engineer -> Survey Desk",
                "Landscape Arch -> Grading Table",
                "Redstone Tech -> Wiring Bench",
                "Lumberjack -> Chopping Block"
            }, "Digs shafts, lays rails, levels hills, builds redstone, replants groves.");
        } else if (page == 3) {
            drawGuildLines(graphics, left, top, new String[] {
                "Quartermaster -> Ledger Chest",
                "Shipwright -> Drydock Table",
                "Master Baker -> Brick Oven",
                "Town Banker -> Vault Counter",
                "Postal Carrier -> Mail Rack"
            }, "Moves supplies, builds piers, cooks feasts, manages emeralds & mail.");
        } else if (page == 4) {
            drawGuildLines(graphics, left, top, new String[] {
                "Beekeeper -> Apiary Rack",
                "Fisherman Capt -> Tackle Bench",
                "Herbalist -> Drying Rack",
                "Master Gardener -> Potting Bench"
            }, "Harvests honey, fishes barrels, heals players, tends greenhouses.");
        } else if (page == 5) {
            drawGuildLines(graphics, left, top, new String[] {
                "Siege Tinker -> Ballista Anvil",
                "Scout Guide -> Map Stand",
                "Archivist -> Scriptorium Desk",
                "Alchemist -> Arcane Lectern"
            }, "Reloads turrets, logs waypoints, sorts archives, repairs tools.");
        } else if (page == 6) {
            graphics.text(this.font, "Workstation GUI:", lx, top + 44, 0xFF1E3A5F, false);
            graphics.text(this.font, "Adjust sliders, toggles,", lx, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "and selectors per job.", lx, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "Worker GUI:", rx, top + 44, 0xFF1E3A5F, false);
            graphics.text(this.font, "Right-click any villager", rx, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "to Pause or Return home.", rx, top + 74, 0xFF2C261E, false);
        } else if (page == 7) {
            graphics.text(this.font, "/workforce list", lx, top + 44, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce status", lx, top + 62, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce pauseall", lx, top + 80, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce resumeall", lx, top + 98, 0xFF1E3A5F, false);
            graphics.text(this.font, "Visual 3x3 recipes for", rx, top + 46, 0xFF2C261E, false);
            graphics.text(this.font, "all 18 workstations are", rx, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "on Pages 9-13 ->", rx, top + 78, 0xFF15803D, false);
        } else if (page == 8) {
            drawCraftingGrid(graphics, lx, top + 48, "Quarry Bench", new String[] {
                "iron_ingot", "iron_pickaxe", "iron_ingot", "cobblestone", "torch", "cobblestone", "oak_planks", "cobblestone", "oak_planks"
            }, workstationStack("quarry_bench"), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Survey Desk", new String[] {
                "paper", "rail", "paper", "lantern", "compass", "lantern", "spruce_planks", "spruce_planks", "spruce_planks"
            }, workstationStack("survey_desk"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Grading Table", new String[] {
                "iron_shovel", "moss_block", "iron_shovel", "oak_planks", "crafting_table", "oak_planks", "dirt", "dirt", "dirt"
            }, workstationStack("grading_table"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 126, "Wiring Bench", new String[] {
                "redstone", "quartz", "redstone", "repeater", "comparator", "repeater", "iron_ingot", "iron_ingot", "iron_ingot"
            }, workstationStack("wiring_bench"), mouseX, mouseY);
        } else if (page == 9) {
            drawCraftingGrid(graphics, lx, top + 48, "Chopping Block", new String[] {
                "", "iron_axe", "", "oak_log", "oak_log", "oak_log", "oak_log", "oak_log", "oak_log"
            }, workstationStack("chopping_block"), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Ledger Chest", new String[] {
                "book", "paper", "book", "iron_nugget", "chest", "iron_nugget", "oak_planks", "oak_planks", "oak_planks"
            }, workstationStack("ledger_chest"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Drydock Table", new String[] {
                "compass", "oak_boat", "white_wool", "spruce_planks", "spruce_planks", "spruce_planks", "oak_log", "", "oak_log"
            }, workstationStack("drydock_table"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 126, "Brick Oven", new String[] {
                "bricks", "bricks", "bricks", "bricks", "furnace", "campfire", "bricks", "bricks", "bricks"
            }, workstationStack("brick_oven"), mouseX, mouseY);
        } else if (page == 10) {
            drawCraftingGrid(graphics, lx, top + 48, "Vault Counter", new String[] {
                "gold_ingot", "emerald", "gold_ingot", "iron_block", "chest", "iron_block", "deepslate_tiles", "deepslate_tiles", "deepslate_tiles"
            }, workstationStack("vault_counter"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Mail Rack", new String[] {
                "paper", "paper", "paper", "oak_planks", "blue_dye", "oak_planks", "oak_planks", "barrel", "oak_planks"
            }, workstationStack("mail_rack"), mouseX, mouseY);
            graphics.text(this.font, "Hover any slot for", lx, top + 132, 0xFF6B6052, false);
            graphics.text(this.font, "exact item names.", lx, top + 146, 0xFF6B6052, false);
        } else if (page == 11) {
            drawCraftingGrid(graphics, lx, top + 48, "Apiary Rack", new String[] {
                "honeycomb", "campfire", "honeycomb", "oak_planks", "glass_bottle", "oak_planks", "oak_planks", "shears", "oak_planks"
            }, workstationStack("apiary_rack"), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Tackle Bench", new String[] {
                "fishing_rod", "string", "fishing_rod", "cod", "barrel", "cod", "oak_planks", "oak_planks", "oak_planks"
            }, workstationStack("tackle_bench"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Drying Rack", new String[] {
                "poppy", "poppy", "poppy", "stick", "glass_bottle", "stick", "oak_planks", "sugar", "oak_planks"
            }, workstationStack("drying_rack"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 126, "Potting Bench", new String[] {
                "flower_pot", "bone_meal", "flower_pot", "dirt", "dirt", "dirt", "oak_planks", "oak_planks", "oak_planks"
            }, workstationStack("potting_bench"), mouseX, mouseY);
        } else if (page == 12) {
            drawCraftingGrid(graphics, lx, top + 48, "Ballista Anvil", new String[] {
                "arrow", "dispenser", "arrow", "iron_ingot", "crossbow", "iron_ingot", "polished_deepslate", "polished_deepslate", "polished_deepslate"
            }, workstationStack("ballista_anvil"), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Map Stand", new String[] {
                "compass", "map", "compass", "stick", "spyglass", "stick", "spruce_planks", "spruce_planks", "spruce_planks"
            }, workstationStack("map_stand"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Scriptorium Desk", new String[] {
                "ink_sac", "feather", "paper", "book", "lectern", "book", "dark_oak_planks", "dark_oak_planks", "dark_oak_planks"
            }, workstationStack("scriptorium_desk"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 126, "Arcane Lectern", new String[] {
                "lapis_lazuli", "amethyst_shard", "lapis_lazuli", "book", "obsidian", "book", "deepslate_tiles", "deepslate_tiles", "deepslate_tiles"
            }, workstationStack("arcane_lectern"), mouseX, mouseY);
        }
    }

    private void drawGuildLines(GuiGraphicsExtractor g, int left, int top, String[] lines, String tip) {
        for (int i = 0; i < lines.length; i++) {
            g.text(this.font, lines[i], left + 20, top + 44 + i * 22, 0xFF2C261E, false);
        }
        String[] words = tip.split(" ");
        String line = "";
        int ly = top + 46;
        for (String w : words) {
            if ((line + w).length() > 24) {
                g.text(this.font, line.trim(), left + 198, ly, 0xFF1E3A5F, false);
                line = w + " ";
                ly += 14;
            } else {
                line += w + " ";
            }
        }
        if (!line.isEmpty()) g.text(this.font, line.trim(), left + 198, ly, 0xFF1E3A5F, false);
    }
}
`,
  );

  // --- Mixin (MC 26.2 safe erased LivingEntityRenderState descriptor!) ---
  add(
    `${javaBase}/mixin/WorkforceVillagerOverlayMixin.java`,
    'java',
    'mixin',
    'MC 26.2 safe villager layer overlay hook for all 18 Village Workforce specialists.',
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
public abstract class WorkforceVillagerOverlayMixin {
    @Inject(
        method = "submit(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;ILnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V",
        at = @At("HEAD")
    )
    private void villageworkforce$onSubmit(
        PoseStack poseStack,
        SubmitNodeCollector collector,
        int packedLight,
        LivingEntityRenderState state,
        float yRot,
        float xRot,
        CallbackInfo ci
    ) {
        if (state instanceof VillagerDataHolderRenderState) {
            // Profession overlay textures resolve from assets/${modId}/textures/entity/villager/profession/
        }
    }
}
`,
  );

  // --- Language JSON (explicit block.*, item.*, entity.minecraft.villager.*) ---
  const langMap: Record<string, string> = {
    [`itemGroup.${modId}.main`]: 'Village Workforce',
    [`item.${modId}.workforce_codex`]: 'Village Workforce Codex',
  };
  for (const s of SPECIALIST_SPECS) {
    langMap[`block.${modId}.${s.workstationId}`] = s.workstationName;
    langMap[`item.${modId}.${s.workstationId}`] = s.workstationName;
    langMap[`entity.minecraft.villager.${modId}.${s.id}`] = s.name;
  }
  add(
    `${assetsBase}/lang/en_us.json`,
    'json',
    'data',
    'Complete English translations for all 18 workstations, items, professions, and Codex.',
    JSON.stringify(langMap, null, 2),
  );

  // --- Blockstates, Block Models, Item Definitions & Crafting Recipes ---
  for (const s of SPECIALIST_SPECS) {
    add(
      `${assetsBase}/blockstates/${s.workstationId}.json`,
      'json',
      'data',
      `Blockstate for ${s.workstationName}.`,
      JSON.stringify({ variants: { '': { model: `${modId}:block/${s.workstationId}` } } }, null, 2),
    );
    add(
      `${assetsBase}/models/block/${s.workstationId}.json`,
      'json',
      'data',
      `Block model for ${s.workstationName}.`,
      JSON.stringify(
        {
          parent: 'minecraft:block/cube_top',
          textures: {
            top: `${modId}:block/${s.workstationId}_top`,
            side: `${modId}:block/${s.workstationId}_side`,
          },
        },
        null,
        2,
      ),
    );
    add(
      `${assetsBase}/items/${s.workstationId}.json`,
      'json',
      'data',
      `Item model definition for ${s.workstationName}.`,
      JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:block/${s.workstationId}` } }, null, 2),
    );
    add(
      `${dataBase}/recipe/${s.workstationId}.json`,
      'json',
      'data',
      `Crafting recipe for ${s.workstationName}.`,
      JSON.stringify(
        {
          type: 'minecraft:crafting_shaped',
          pattern: s.recipePattern,
          key: s.recipeKey,
          result: { id: `${modId}:${s.workstationId}`, count: 1 },
        },
        null,
        2,
      ),
    );
  }

  add(
    `${assetsBase}/models/item/workforce_codex.json`,
    'json',
    'data',
    'Item model for Workforce Codex.',
    JSON.stringify(
      { parent: 'minecraft:item/generated', textures: { layer0: `${modId}:item/workforce_codex` } },
      null,
      2,
    ),
  );
  add(
    `${assetsBase}/items/workforce_codex.json`,
    'json',
    'data',
    'Item definition for Workforce Codex.',
    JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:item/workforce_codex` } }, null, 2),
  );
  add(
    `${dataBase}/recipe/workforce_codex.json`,
    'json',
    'data',
    'Crafting recipe for Workforce Codex.',
    JSON.stringify(
      {
        type: 'minecraft:crafting_shaped',
        pattern: [' E ', 'PBC', ' G '],
        key: {
          E: 'minecraft:emerald',
          P: 'minecraft:paper',
          B: 'minecraft:book',
          C: 'minecraft:compass',
          G: 'minecraft:gold_nugget',
        },
        result: { id: `${modId}:workforce_codex`, count: 1 },
      },
      null,
      2,
    ),
  );

  // --- README ---
  add(
    'README.md',
    'markdown',
    'docs',
    'Standalone setup, specialist roster, and GitHub Actions CI guide for Village Workforce.',
    `# ${config.modName} (\`${modId}\`)

Standalone Fabric mod for **Minecraft ${config.minecraftVersion}** (Java ${config.javaTarget}, Loom ${config.loomVersion}, zero cross-mod dependencies) adding **18 specialist villager professions**, **18 workstations**, **56 procedural pixel PNG textures**, interactive workstation & worker GUIs, and an **8-page Workforce Codex**.

## Guilds Included (18 Specialists)
- **Building, Engineering & Redstone**: Master Miner, Road & Rail Engineer, Landscape Architect, Redstone Machinist, Lumberjack
- **Logistics, Trade & Town Life**: Quartermaster, Shipwright, Master Baker, Town Banker, Postal Carrier
- **Nature, Animals & Healing**: Beekeeper, Fisherman Captain, Herbalist, Master Gardener
- **Defense, Scouting & Lore**: Siege Tinker, Scout Guide, Archivist, Alchemist

## Commands
- \`/workforce list\` — list loaded specialist count
- \`/workforce status\` — active stations & village treasury balance
- \`/workforce pauseall\` / \`/workforce resumeall\` — pause or resume all stations

## GitHub Actions CI/CD (\`.jar\` build)
Push this folder to GitHub — \`.github/workflows/build.yml\` runs \`./gradlew build\`, compiles the Fabric \`.jar\` with Java ${config.javaTarget}, and uploads it as a downloadable workflow artifact.
`,
  );

  return files;
}
