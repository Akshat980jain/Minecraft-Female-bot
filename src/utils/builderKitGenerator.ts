import { sanitizeExpansionModId, sanitizeExpansionPackage } from '../types/expansionMods';
import type { GeneratedFile } from '../types/mod';
import type { BuilderKitConfig } from '../types/toolkitMods';
import {
  buildGitAttributes,
  buildModGitIgnore,
  buildSingleModWorkflowYaml,
} from './githubCiGenerator';

/**
 * Generates the complete standalone Fabric 26.2 project for
 * **Builder's Field Kit** (`builderkit`):
 * 1. Symmetry Wand & Tape Measure (X/Z/XZ/Circle hologram guide lines, block distance ruler, scaffold ladders)
 * 2. Chalk, Stamps & Floor Markers (erasable chalk arrows, glowing cave breadcrumb dots, crate/marker stencils)
 * 3. Moss Brush & Ivy Shears (paint moss, crack stone, weather copper, or scrub clean)
 * 4. Torch Launcher & Lantern Pole Kit (range wall/ceiling torch slinger & one-click stackable streetlamps)
 */
export function generateBuilderKitFiles(config: BuilderKitConfig): GeneratedFile[] {
  const modId = sanitizeExpansionModId(config.modId, 'builderkit');
  const pkg = sanitizeExpansionPackage(config.packageName, 'com.example.builderkit');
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
    'Unobfuscated Fabric Loom Gradle script with Fabric Maven repository.',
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
    it.options.release = ${config.javaTarget}
    it.options.encoding = "UTF-8"
}

java {
    withSourcesJar()
    sourceCompatibility = JavaVersion.VERSION_${config.javaTarget}
    targetCompatibility = JavaVersion.VERSION_${config.javaTarget}
}

jar {
    inputs.property "archivesName", project.base.archivesName
}
`,
  );

  add('.gitignore', 'text', 'config', 'Keeps build artifacts out of Git while preserving Gradle wrapper.', buildModGitIgnore());
  add('.gitattributes', 'text', 'config', 'Enforces LF line endings on gradlew and YAML.', buildGitAttributes());
  add(
    'gradle/wrapper/gradle-wrapper.properties',
    'properties',
    'build',
    'Pins Gradle 9.5.0 for Loom 1.17.1 & Java 25.',
    `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-9.5.0-bin.zip
distributionSha256Sum=553c78f50dafcd54d65b9a444649057857469edf836431389695608536d6b746
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
  );

  add(
    '.github/workflows/build.yml',
    'text',
    'build',
    'GitHub Actions workflow compiling the standalone builderkit JAR.',
    buildSingleModWorkflowYaml({
      modId,
      minecraftVersion: config.minecraftVersion,
      targetMcVersion: config.targetMcVersion,
      javaTarget: config.javaTarget,
    }),
  );

  add(
    'README.md',
    'markdown',
    'docs',
    "Build and in-game usage guide for Builder's Field Kit.",
    `# ${config.modName} (\`${modId}\`)

Standalone Fabric **${config.minecraftVersion}** building-assistant mod combining precision measuring guides, chalk markers, surface weathering brushes, and cave lighting tools.

## Included Tools & Blocks
- **Symmetry Wand** (\`${modId}:symmetry_wand\`) — Cycles \`Off → Mirror X → Mirror Z → Mirror XZ → Circle\` and projects glowing cyan guide lines around the anchor block.
- **Tape Measure** (\`${modId}:tape_measure\`) — Right-click Point A then Point B to print exact \`ΔX / ΔY / ΔZ\`, Manhattan, and diagonal block distances (up to ${config.maxMeasureBlocks} blocks). Sneak + right-click places a vertical scaffold ladder column on clear wall faces.
- **Chalk Stick** (\`${modId}:chalk_stick\`) — Drops glowing cave breadcrumb dots and directional chalk puffs along walls and floors.
- **Marker Post** (\`${modId}:marker_post\`) — Stamped crate & trail marker block; right-click to cycle stencil labels (\`ORE\`, \`WOOD\`, \`FOOD\`, \`TOOLS\`, \`REDSTONE\`, \`MISC\`).
- **Moss Brush** (\`${modId}:moss_brush\`) — Cycles \`Mossify → Weather & Crack → Scrub Clean\` to age or restore cobblestone, stone bricks, walls, and copper within radius ${config.brushRadius}.
- **Torch Launcher** (\`${modId}:torch_launcher\`) — Short-range wooden torch-slinger (${config.torchLaunchRange}-block range) that places torches or wall torches onto ceilings and high cave walls.
- **Lantern Pole** (\`${modId}:lantern_pole\`) — Stackable streetlamp post; right-click an existing pole with another Lantern Pole to stack up to ${config.maxPoleHeight} blocks high with one click.

## Commands
- \`/${modId} status\` — Shows configured measure cap, brush radius, torch range, and pole stack limit.
- \`/${modId} symmetry <off|mirror_x|mirror_z|mirror_xz|circle>\` — Sets your active symmetry guide mode.
- \`/${modId} brush <mossify|weather|scrub>\` — Sets your active Moss Brush mode.

## Build
Run \`./gradlew build\` (Java ${config.javaTarget} / Gradle 9.5.0) or push to GitHub to compile via \`.github/workflows/build.yml\`.
`,
  );

  // --- Manifest ---
  add(
    `${resBase}/fabric.mod.json`,
    'json',
    'config',
    'Fabric mod metadata manifest (standalone, zero cross-mod dependencies).',
    JSON.stringify(
      {
        schemaVersion: 1,
        id: modId,
        version: '${version}',
        name: config.modName,
        description:
          'Symmetry wand & tape measure, chalk markers & stencils, moss/copper brush, torch launcher, and stackable lantern poles for Minecraft 26.2.',
        authors: ['VillagerMod Studio'],
        license: 'MIT',
        icon: `assets/${modId}/icon.png`,
        environment: '*',
        entrypoints: {
          main: [`${pkg}.BuilderKitMod`],
        },
        depends: {
          fabricloader: '>=0.18.4',
          minecraft: `~${config.minecraftVersion}`,
          java: `>=${config.javaTarget}`,
          'fabric-api': '*',
        },
      },
      null,
      2,
    ),
  );

  // --- Java Sources ---
  add(
    `${javaBase}/BuilderKitMod.java`,
    'java',
    'common',
    'Main entrypoint registering blocks, items, pole stacking, marker stencils, ticks, and commands.',
    `package ${pkg};

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.ItemStack;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class BuilderKitMod implements ModInitializer {
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_SYMMETRY_WAND = ${config.enableSymmetryWand};
    public static final boolean ENABLE_TAPE_MEASURE = ${config.enableTapeMeasure};
    public static final boolean ENABLE_SCAFFOLD_LADDERS = ${config.enableScaffoldLadders};
    public static final int MAX_MEASURE_BLOCKS = ${config.maxMeasureBlocks};

    public static final boolean ENABLE_CHALK_ARROWS = ${config.enableChalkArrows};
    public static final boolean ENABLE_BREADCRUMB_DOTS = ${config.enableBreadcrumbDots};
    public static final boolean ENABLE_CRATE_STENCILS = ${config.enableCrateStencils};

    public static final boolean ENABLE_MOSS_BRUSH = ${config.enableMossBrush};
    public static final boolean ENABLE_COPPER_WEATHERING = ${config.enableCopperWeathering};
    public static final boolean ENABLE_SCRUB_CLEAN = ${config.enableScrubClean};
    public static final int BRUSH_RADIUS = ${config.brushRadius};

    public static final boolean ENABLE_TORCH_LAUNCHER = ${config.enableTorchLauncher};
    public static final boolean ENABLE_LANTERN_POLES = ${config.enableLanternPoles};
    public static final int TORCH_LAUNCH_RANGE = ${config.torchLaunchRange};
    public static final int MAX_POLE_HEIGHT = ${config.maxPoleHeight};

    private static final String[] STENCILS = { "ORE", "WOOD", "FOOD", "TOOLS", "REDSTONE", "MISC" };
    private static final Map<BlockPos, Integer> MARKER_LABELS = new ConcurrentHashMap<>();
    private static final Map<UUID, SymmetryWandItem.Anchor> ACTIVE_GUIDES = new ConcurrentHashMap<>();

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    public static void setActiveGuide(UUID playerId, SymmetryWandItem.Anchor anchor) {
        if (anchor == null) {
            ACTIVE_GUIDES.remove(playerId);
        } else {
            ACTIVE_GUIDES.put(playerId, anchor);
        }
    }

    public static SymmetryWandItem.Anchor getActiveGuide(UUID playerId) {
        return ACTIVE_GUIDES.get(playerId);
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC ${config.minecraftVersion})", "${config.modName}", MOD_ID);
        ModBlocks.register();

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            ItemStack held = player.getItemInHand(hand);

            if (ENABLE_LANTERN_POLES
                && level.getBlockState(pos).is(ModBlocks.LANTERN_POLE)
                && held.is(ModBlocks.LANTERN_POLE_ITEM)) {
                if (!level.isClientSide() && player instanceof ServerPlayer sp) {
                    BlockPos cursor = pos.above();
                    int height = 1;
                    while (height < MAX_POLE_HEIGHT && level.getBlockState(cursor).is(ModBlocks.LANTERN_POLE)) {
                        cursor = cursor.above();
                        height++;
                    }
                    if (height < MAX_POLE_HEIGHT && level.getBlockState(cursor).canBeReplaced()) {
                        level.setBlockAndUpdate(cursor, ModBlocks.LANTERN_POLE.defaultBlockState());
                        level.playSound(null, cursor, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.9f, 1.1f);
                        if (!sp.getAbilities().instabuild) {
                            held.shrink(1);
                        }
                        sp.sendSystemMessage(Component.literal("§b[Lantern Pole] §fExtended streetlamp to height §e" + (height + 1) + "§f/" + MAX_POLE_HEIGHT + "."));
                    } else {
                        sp.sendSystemMessage(Component.literal("§e[Lantern Pole] §fPole reached max stack height or is blocked."));
                    }
                }
                return InteractionResult.SUCCESS;
            }

            if (ENABLE_CRATE_STENCILS
                && level.getBlockState(pos).is(ModBlocks.MARKER_POST)
                && !held.is(ModBlocks.CHALK_STICK)) {
                if (!level.isClientSide() && player instanceof ServerPlayer sp) {
                    int next = (MARKER_LABELS.getOrDefault(pos, -1) + 1) % STENCILS.length;
                    MARKER_LABELS.put(pos.immutable(), next);
                    level.playSound(null, pos, SoundEvents.AMETHYST_BLOCK_CHIME, SoundSource.BLOCKS, 0.6f, 1.3f);
                    sp.sendSystemMessage(Component.literal("§b[Marker Post] §fStencil set to §e" + STENCILS[next] + "§f."));
                }
                return InteractionResult.SUCCESS;
            }

            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            if (!ENABLE_SYMMETRY_WAND || server.getTickCount() % 15 != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                for (ServerPlayer player : level.players()) {
                    SymmetryWandItem.Anchor anchor = ACTIVE_GUIDES.get(player.getUUID());
                    if (anchor != null && anchor.dimension().equals(level.dimension().identifier())) {
                        SymmetryWandItem.emitParticles(level, anchor);
                    }
                }
            }
        });

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            BuilderKitCommand.register(dispatcher)
        );
    }
}
`,
  );

  add(
    `${javaBase}/ModBlocks.java`,
    'java',
    'common',
    'Registers Marker Post, Lantern Pole, Symmetry Wand, Tape Measure, Chalk Stick, Moss Brush, and Torch Launcher.',
    `package ${pkg};

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;

public final class ModBlocks {
    public static final ResourceKey<Block> MARKER_POST_KEY = blockKey("marker_post");
    public static final ResourceKey<Block> LANTERN_POLE_KEY = blockKey("lantern_pole");

    public static final Block MARKER_POST = registerBlock(
        MARKER_POST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(MARKER_POST_KEY).strength(1.5f).noOcclusion().lightLevel(state -> 4).sound(SoundType.WOOD))
    );
    public static final Block LANTERN_POLE = registerBlock(
        LANTERN_POLE_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.IRON_BARS).setId(LANTERN_POLE_KEY).strength(2.4f).noOcclusion().lightLevel(state -> 15).sound(SoundType.METAL))
    );

    public static final Item MARKER_POST_ITEM = registerBlockItem("marker_post", MARKER_POST);
    public static final Item LANTERN_POLE_ITEM = registerBlockItem("lantern_pole", LANTERN_POLE);

    public static final ResourceKey<Item> SYMMETRY_WAND_KEY = itemKey("symmetry_wand");
    public static final Item SYMMETRY_WAND = Registry.register(
        BuiltInRegistries.ITEM,
        SYMMETRY_WAND_KEY,
        new SymmetryWandItem(new Item.Properties().setId(SYMMETRY_WAND_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> TAPE_MEASURE_KEY = itemKey("tape_measure");
    public static final Item TAPE_MEASURE = Registry.register(
        BuiltInRegistries.ITEM,
        TAPE_MEASURE_KEY,
        new TapeMeasureItem(new Item.Properties().setId(TAPE_MEASURE_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> CHALK_STICK_KEY = itemKey("chalk_stick");
    public static final Item CHALK_STICK = Registry.register(
        BuiltInRegistries.ITEM,
        CHALK_STICK_KEY,
        new ChalkStickItem(new Item.Properties().setId(CHALK_STICK_KEY).stacksTo(16))
    );

    public static final ResourceKey<Item> MOSS_BRUSH_KEY = itemKey("moss_brush");
    public static final Item MOSS_BRUSH = Registry.register(
        BuiltInRegistries.ITEM,
        MOSS_BRUSH_KEY,
        new MossBrushItem(new Item.Properties().setId(MOSS_BRUSH_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> TORCH_LAUNCHER_KEY = itemKey("torch_launcher");
    public static final Item TORCH_LAUNCHER = Registry.register(
        BuiltInRegistries.ITEM,
        TORCH_LAUNCHER_KEY,
        new TorchLauncherItem(new Item.Properties().setId(TORCH_LAUNCHER_KEY).stacksTo(1))
    );

    private ModBlocks() {}

    public static void register() {
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(MARKER_POST_ITEM);
            entries.accept(LANTERN_POLE_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(SYMMETRY_WAND);
            entries.accept(TAPE_MEASURE);
            entries.accept(CHALK_STICK);
            entries.accept(MOSS_BRUSH);
            entries.accept(TORCH_LAUNCHER);
        });
    }

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, BuilderKitMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, BuilderKitMod.id(name));
    }

    private static Block registerBlock(ResourceKey<Block> key, Block block) {
        return Registry.register(BuiltInRegistries.BLOCK, key, block);
    }

    private static Item registerBlockItem(String name, Block block) {
        ResourceKey<Item> key = itemKey(name);
        return Registry.register(BuiltInRegistries.ITEM, key, new BlockItem(block, new Item.Properties().setId(key)));
    }
}
`,
  );

  add(
    `${javaBase}/SymmetryWandItem.java`,
    'java',
    'common',
    'Projects holographic X/Z/XZ mirror lines and circle ring guides with END_ROD particles.',
    `package ${pkg};

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;

public final class SymmetryWandItem extends Item {
    public record Anchor(BlockPos center, String mode, Identifier dimension) {}

    public static final String[] MODES = { "off", "mirror_x", "mirror_z", "mirror_xz", "circle" };
    private static final Map<UUID, String> PLAYER_MODES = new ConcurrentHashMap<>();

    public SymmetryWandItem(Properties properties) {
        super(properties);
    }

    public static String getMode(UUID playerId) {
        return PLAYER_MODES.getOrDefault(playerId, "mirror_x");
    }

    public static void setMode(ServerPlayer player, String mode) {
        PLAYER_MODES.put(player.getUUID(), mode);
        if ("off".equals(mode)) {
            BuilderKitMod.setActiveGuide(player.getUUID(), null);
        }
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_SYMMETRY_WAND) return InteractionResult.PASS;
        Level level = context.getLevel();
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            BlockPos anchorPos = context.getClickedPos().above();
            String mode = getMode(sp.getUUID());
            if ("off".equals(mode)) mode = "mirror_x";
            PLAYER_MODES.put(sp.getUUID(), mode);
            Anchor anchor = new Anchor(anchorPos, mode, serverLevel.dimension().identifier());
            BuilderKitMod.setActiveGuide(sp.getUUID(), anchor);
            emitParticles(serverLevel, anchor);
            level.playSound(null, anchorPos, SoundEvents.AMETHYST_BLOCK_CHIME, SoundSource.PLAYERS, 0.7f, 1.25f);
            sp.sendSystemMessage(Component.literal("§b[Symmetry Wand] §fAnchor at §e" + anchorPos.getX() + ", " + anchorPos.getY() + ", " + anchorPos.getZ() + " §7(mode: §e" + mode + "§7)"));
        }
        return InteractionResult.SUCCESS;
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!BuilderKitMod.ENABLE_SYMMETRY_WAND) return InteractionResult.PASS;
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            String cur = getMode(sp.getUUID());
            int idx = 0;
            for (int i = 0; i < MODES.length; i++) {
                if (MODES[i].equals(cur)) {
                    idx = (i + 1) % MODES.length;
                    break;
                }
            }
            String next = MODES[idx];
            setMode(sp, next);
            sp.sendSystemMessage(Component.literal("§b[Symmetry Wand] §fGuide mode: §e" + next + "§f."));
        }
        return InteractionResult.SUCCESS;
    }

    public static void emitParticles(ServerLevel level, Anchor anchor) {
        double cx = anchor.center().getX() + 0.5;
        double cy = anchor.center().getY() + 0.35;
        double cz = anchor.center().getZ() + 0.5;
        switch (anchor.mode()) {
            case "mirror_x" -> {
                for (int i = -6; i <= 6; i += 2) {
                    level.sendParticles(ParticleTypes.END_ROD, cx, cy + 0.4, cz + i, 1, 0, 0.02, 0, 0);
                }
            }
            case "mirror_z" -> {
                for (int i = -6; i <= 6; i += 2) {
                    level.sendParticles(ParticleTypes.END_ROD, cx + i, cy + 0.4, cz, 1, 0, 0.02, 0, 0);
                }
            }
            case "mirror_xz" -> {
                for (int i = -6; i <= 6; i += 2) {
                    level.sendParticles(ParticleTypes.END_ROD, cx, cy + 0.4, cz + i, 1, 0, 0.02, 0, 0);
                    level.sendParticles(ParticleTypes.END_ROD, cx + i, cy + 0.4, cz, 1, 0, 0.02, 0, 0);
                }
            }
            case "circle" -> {
                for (int i = 0; i < 16; i++) {
                    double angle = (i / 16.0) * Math.PI * 2.0;
                    level.sendParticles(ParticleTypes.END_ROD, cx + Math.cos(angle) * 5.0, cy + 0.25, cz + Math.sin(angle) * 5.0, 1, 0, 0, 0, 0);
                }
            }
            default -> {}
        }
    }
}
`,
  );

  add(
    `${javaBase}/TapeMeasureItem.java`,
    'java',
    'common',
    'Measures block spans between two clicked points and builds one-click scaffold ladder columns when sneaking.',
    `package ${pkg};

import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.LadderBlock;
import net.minecraft.world.level.block.state.BlockState;

public final class TapeMeasureItem extends Item {
    private static final Map<UUID, BlockPos> FIRST_POINTS = new ConcurrentHashMap<>();

    public TapeMeasureItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_TAPE_MEASURE) return InteractionResult.PASS;
        Level level = context.getLevel();
        BlockPos clicked = context.getClickedPos();
        Direction face = context.getClickedFace();

        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            if (sp.isShiftKeyDown() && BuilderKitMod.ENABLE_SCAFFOLD_LADDERS && face.getAxis().isHorizontal()) {
                int placed = 0;
                BlockPos cursor = clicked.relative(face);
                BlockState ladder = Blocks.LADDER.defaultBlockState().setValue(LadderBlock.FACING, face);
                while (placed < 8 && serverLevel.getBlockState(cursor).isAir() && ladder.canSurvive(serverLevel, cursor)) {
                    serverLevel.setBlockAndUpdate(cursor, ladder);
                    cursor = cursor.above();
                    placed++;
                }
                level.playSound(null, clicked, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.8f, 1.0f);
                sp.sendSystemMessage(Component.literal("§e[Scaffold Ladder] §fPlaced §b" + placed + "§f ladder rungs."));
                return InteractionResult.SUCCESS;
            }

            BlockPos first = FIRST_POINTS.remove(sp.getUUID());
            if (first == null) {
                FIRST_POINTS.put(sp.getUUID(), clicked.immutable());
                serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, clicked.getX() + 0.5, clicked.getY() + 1.1, clicked.getZ() + 0.5, 4, 0.15, 0.15, 0.15, 0);
                sp.sendSystemMessage(Component.literal("§e[Tape Measure] §fPoint A set at §b" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + "§f. Click Point B to measure."));
            } else {
                int dx = Math.abs(clicked.getX() - first.getX());
                int dy = Math.abs(clicked.getY() - first.getY());
                int dz = Math.abs(clicked.getZ() - first.getZ());
                double dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                if (dist > BuilderKitMod.MAX_MEASURE_BLOCKS) {
                    sp.sendSystemMessage(Component.literal("§c[Tape Measure] §fSpan exceeds limit of §e" + BuilderKitMod.MAX_MEASURE_BLOCKS + "§f blocks (" + String.format(Locale.ROOT, "%.1f", dist) + "m)."));
                } else {
                    serverLevel.sendParticles(ParticleTypes.END_ROD, (first.getX() + clicked.getX()) / 2.0 + 0.5, (first.getY() + clicked.getY()) / 2.0 + 0.5, (first.getZ() + clicked.getZ()) / 2.0 + 0.5, 6, 0.3, 0.3, 0.3, 0.01);
                    sp.sendSystemMessage(Component.literal(
                        "§e[Tape Measure] §fΔX=§b" + dx + " §fΔY=§b" + dy + " §fΔZ=§b" + dz
                            + " §7| §fLinear: §a" + String.format(Locale.ROOT, "%.2f", dist) + "§f blocks"
                    ));
                }
            }
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  add(
    `${javaBase}/ChalkStickItem.java`,
    'java',
    'common',
    'Draws glowing cave breadcrumb dots and chalk trail puffs along blocks.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;

public final class ChalkStickItem extends Item {
    public ChalkStickItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_CHALK_ARROWS && !BuilderKitMod.ENABLE_BREADCRUMB_DOTS) {
            return InteractionResult.PASS;
        }
        Level level = context.getLevel();
        BlockPos target = context.getClickedPos().relative(context.getClickedFace());
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            double x = target.getX() + 0.5;
            double y = target.getY() + 0.35;
            double z = target.getZ() + 0.5;
            if (BuilderKitMod.ENABLE_BREADCRUMB_DOTS) {
                serverLevel.sendParticles(ParticleTypes.GLOW, x, y, z, 8, 0.25, 0.15, 0.25, 0.01);
            }
            if (BuilderKitMod.ENABLE_CHALK_ARROWS) {
                serverLevel.sendParticles(ParticleTypes.WAX_OFF, x, y + 0.15, z, 6, 0.18, 0.1, 0.18, 0.02);
            }
            level.playSound(null, target, SoundEvents.BRUSH_GENERIC, SoundSource.PLAYERS, 0.7f, 1.3f);
            sp.sendSystemMessage(Component.literal("§f[Chalk] §bMarked breadcrumb at §e" + target.getX() + ", " + target.getY() + ", " + target.getZ() + "§b."));
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  add(
    `${javaBase}/MossBrushItem.java`,
    'java',
    'common',
    'Mossifies, weathers/cracks, or scrubs stone, cobblestone, walls, and copper in a configurable radius.',
    `package ${pkg};

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

public final class MossBrushItem extends Item {
    public static final String[] MODES = { "mossify", "weather", "scrub" };
    private static final Map<UUID, String> PLAYER_MODES = new ConcurrentHashMap<>();

    public MossBrushItem(Properties properties) {
        super(properties);
    }

    public static String getMode(UUID playerId) {
        return PLAYER_MODES.getOrDefault(playerId, "mossify");
    }

    public static void setMode(ServerPlayer player, String mode) {
        PLAYER_MODES.put(player.getUUID(), mode);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            String cur = getMode(sp.getUUID());
            int idx = 0;
            for (int i = 0; i < MODES.length; i++) {
                if (MODES[i].equals(cur)) {
                    idx = (i + 1) % MODES.length;
                    break;
                }
            }
            String next = MODES[idx];
            setMode(sp, next);
            sp.sendSystemMessage(Component.literal("§a[Moss Brush] §fBrush mode: §e" + next + "§f."));
        }
        return InteractionResult.SUCCESS;
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_MOSS_BRUSH) return InteractionResult.PASS;
        Level level = context.getLevel();
        BlockPos origin = context.getClickedPos();
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            String mode = getMode(sp.getUUID());
            int r = Math.max(0, Math.min(4, BuilderKitMod.BRUSH_RADIUS));
            int changed = 0;
            for (BlockPos pos : BlockPos.betweenClosed(origin.offset(-r, -1, -r), origin.offset(r, 1, r))) {
                BlockState state = serverLevel.getBlockState(pos);
                Block replacement = resolveReplacement(state.getBlock(), mode);
                if (replacement != null) {
                    serverLevel.setBlockAndUpdate(pos, replacement.defaultBlockState());
                    changed++;
                }
            }
            level.playSound(null, origin, SoundEvents.BRUSH_GENERIC, SoundSource.BLOCKS, 0.9f, 1.0f);
            serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, origin.getX() + 0.5, origin.getY() + 1.0, origin.getZ() + 0.5, 6, r * 0.4, 0.3, r * 0.4, 0.02);
            sp.sendSystemMessage(Component.literal("§a[Moss Brush] §fPainted §e" + changed + "§f block(s) with §b" + mode + "§f."));
        }
        return InteractionResult.SUCCESS;
    }

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    private static Block resolveReplacement(Block current, String mode) {
        if (current == Blocks.AIR) return null;
        if ("mossify".equals(mode)) {
            if (current == Blocks.COBBLESTONE) return Blocks.MOSSY_COBBLESTONE;
            if (current == Blocks.STONE_BRICKS) return Blocks.MOSSY_STONE_BRICKS;
            if (current == Blocks.STONE_BRICK_WALL) return Blocks.MOSSY_STONE_BRICK_WALL;
        } else if ("weather".equals(mode) && BuilderKitMod.ENABLE_COPPER_WEATHERING) {
            if (current == Blocks.STONE_BRICKS) return Blocks.CRACKED_STONE_BRICKS;
            Block copper = vanillaBlock("copper_block");
            Block weatheredCopper = vanillaBlock("weathered_copper");
            Block oxidizedCopper = vanillaBlock("oxidized_copper");
            if (copper != Blocks.AIR && weatheredCopper != Blocks.AIR && current == copper) return weatheredCopper;
            if (weatheredCopper != Blocks.AIR && oxidizedCopper != Blocks.AIR && current == weatheredCopper) return oxidizedCopper;
        } else if ("scrub".equals(mode) && BuilderKitMod.ENABLE_SCRUB_CLEAN) {
            if (current == Blocks.MOSSY_COBBLESTONE) return Blocks.COBBLESTONE;
            if (current == Blocks.MOSSY_STONE_BRICKS || current == Blocks.CRACKED_STONE_BRICKS) return Blocks.STONE_BRICKS;
            if (current == Blocks.MOSSY_STONE_BRICK_WALL) return Blocks.STONE_BRICK_WALL;
            Block copper = vanillaBlock("copper_block");
            Block exposedCopper = vanillaBlock("exposed_copper");
            Block weatheredCopper = vanillaBlock("weathered_copper");
            Block oxidizedCopper = vanillaBlock("oxidized_copper");
            if (copper != Blocks.AIR && (current == oxidizedCopper || current == weatheredCopper || current == exposedCopper)) return copper;
        }
        return null;
    }
}
`,
  );

  add(
    `${javaBase}/TorchLauncherItem.java`,
    'java',
    'common',
    'Fires a torch along the player look vector and places a Torch or Wall Torch on solid surfaces.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.WallTorchBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.Vec3;

public final class TorchLauncherItem extends Item {
    public TorchLauncherItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!BuilderKitMod.ENABLE_TORCH_LAUNCHER) return InteractionResult.PASS;
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            if (!sp.getAbilities().instabuild && !consumeTorch(sp)) {
                sp.sendSystemMessage(Component.literal("§c[Torch Launcher] §fNo torches left in inventory."));
                return InteractionResult.PASS;
            }
            Vec3 eye = sp.getEyePosition();
            Vec3 dir = sp.getLookAngle().normalize();
            BlockPos prev = BlockPos.containing(eye);
            boolean placed = false;

            for (int step = 2; step <= BuilderKitMod.TORCH_LAUNCH_RANGE; step++) {
                Vec3 pt = eye.add(dir.scale(step * 0.9));
                BlockPos cur = BlockPos.containing(pt);
                if (!serverLevel.getBlockState(cur).isAir()) {
                    if (serverLevel.getBlockState(prev).isAir()) {
                        int ox = prev.getX() - cur.getX();
                        int oy = prev.getY() - cur.getY();
                        int oz = prev.getZ() - cur.getZ();
                        Direction face;
                        if (Math.abs(ox) >= Math.abs(oy) && Math.abs(ox) >= Math.abs(oz)) {
                            face = ox >= 0 ? Direction.EAST : Direction.WEST;
                        } else if (Math.abs(oz) >= Math.abs(oy)) {
                            face = oz >= 0 ? Direction.SOUTH : Direction.NORTH;
                        } else {
                            face = Direction.UP;
                        }
                        BlockState state = face.getAxis().isHorizontal()
                            ? Blocks.WALL_TORCH.defaultBlockState().setValue(WallTorchBlock.FACING, face)
                            : Blocks.TORCH.defaultBlockState();
                        if (state.canSurvive(serverLevel, prev)) {
                            serverLevel.setBlockAndUpdate(prev, state);
                            serverLevel.sendParticles(ParticleTypes.FLAME, prev.getX() + 0.5, prev.getY() + 0.5, prev.getZ() + 0.5, 6, 0.15, 0.15, 0.15, 0.02);
                            level.playSound(null, prev, SoundEvents.FLINTANDSTEEL_USE, SoundSource.PLAYERS, 0.8f, 1.2f);
                            placed = true;
                        }
                    }
                    break;
                }
                prev = cur;
            }
            sp.getCooldowns().addCooldown(player.getItemInHand(hand), 8);
            if (!placed) {
                sp.sendSystemMessage(Component.literal("§e[Torch Launcher] §fNo valid wall or floor within §b" + BuilderKitMod.TORCH_LAUNCH_RANGE + "m§f."));
            }
        }
        return InteractionResult.SUCCESS;
    }

    private static boolean consumeTorch(ServerPlayer player) {
        int size = player.getInventory().getContainerSize();
        for (int i = 0; i < size; i++) {
            ItemStack s = player.getInventory().getItem(i);
            if (s.is(Items.TORCH)) {
                s.shrink(1);
                return true;
            }
        }
        return false;
    }
}
`,
  );

  add(
    `${javaBase}/BuilderKitCommand.java`,
    'java',
    'common',
    'Registers /builderkit status, symmetry <mode>, and brush <mode> commands.',
    `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.StringArgumentType;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;

public final class BuilderKitCommand {
    private BuilderKitCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(BuilderKitMod.MOD_ID)
            .then(Commands.literal("status").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§b[Builder's Field Kit] §fMeasure cap: §e" + BuilderKitMod.MAX_MEASURE_BLOCKS
                        + "m §7| §fBrush radius: §e" + BuilderKitMod.BRUSH_RADIUS
                        + " §7| §fTorch range: §e" + BuilderKitMod.TORCH_LAUNCH_RANGE
                        + "m §7| §fMax pole: §e" + BuilderKitMod.MAX_POLE_HEIGHT
                ), false);
                return 1;
            }))
            .then(Commands.literal("symmetry")
                .then(Commands.argument("mode", StringArgumentType.word()).executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    String mode = StringArgumentType.getString(ctx, "mode");
                    SymmetryWandItem.setMode(player, mode);
                    player.sendSystemMessage(Component.literal("§b[Symmetry Wand] §fSet mode to §e" + mode + "§f."));
                    return 1;
                })))
            .then(Commands.literal("brush")
                .then(Commands.argument("mode", StringArgumentType.word()).executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    String mode = StringArgumentType.getString(ctx, "mode");
                    MossBrushItem.setMode(player, mode);
                    player.sendSystemMessage(Component.literal("§a[Moss Brush] §fSet mode to §e" + mode + "§f."));
                    return 1;
                })))
        );
    }
}
`,
  );

  // --- Language file ---
  add(
    `${assetsBase}/lang/en_us.json`,
    'json',
    'data',
    "English translations for Builder's Field Kit blocks and items.",
    JSON.stringify(
      {
        [`block.${modId}.marker_post`]: 'Chalk Marker Post',
        [`block.${modId}.lantern_pole`]: 'Stackable Lantern Pole',
        [`item.${modId}.symmetry_wand`]: 'Symmetry Wand',
        [`item.${modId}.tape_measure`]: 'Surveyor Tape Measure',
        [`item.${modId}.chalk_stick`]: 'Chalk Stick',
        [`item.${modId}.moss_brush`]: 'Moss & Weather Brush',
        [`item.${modId}.torch_launcher`]: 'Torch Launcher',
      },
      null,
      2,
    ),
  );

  // --- Blockstates & Item Definitions ---
  for (const block of ['marker_post', 'lantern_pole']) {
    add(
      `${assetsBase}/blockstates/${block}.json`,
      'json',
      'config',
      `Blockstate for ${block}.`,
      JSON.stringify({ variants: { '': { model: `${modId}:block/${block}` } } }, null, 2),
    );
    add(
      `${assetsBase}/items/${block}.json`,
      'json',
      'config',
      `MC 26.2 item model pointer for ${block}.`,
      JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:block/${block}` } }, null, 2),
    );
  }
  for (const item of ['symmetry_wand', 'tape_measure', 'chalk_stick', 'moss_brush', 'torch_launcher']) {
    add(
      `${assetsBase}/items/${item}.json`,
      'json',
      'config',
      `MC 26.2 item model pointer for ${item}.`,
      JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:item/${item}` } }, null, 2),
    );
    add(
      `${assetsBase}/models/item/${item}.json`,
      'json',
      'config',
      `Generated item model for ${item}.`,
      JSON.stringify(
        {
          parent: 'minecraft:item/generated',
          textures: { layer0: `${modId}:item/${item}` },
        },
        null,
        2,
      ),
    );
  }

  // --- Multi-Element Block Models ---
  add(
    `${assetsBase}/models/block/marker_post.json`,
    'json',
    'config',
    'Multi-element 3D block model for the Chalk Marker Post.',
    JSON.stringify(
      {
        textures: { post: `${modId}:block/marker_post`, particle: `${modId}:block/marker_post` },
        elements: [
          {
            from: [6, 0, 6],
            to: [10, 8, 10],
            faces: { north: { texture: '#post' }, south: { texture: '#post' }, east: { texture: '#post' }, west: { texture: '#post' }, up: { texture: '#post' }, down: { texture: '#post' } },
          },
          {
            from: [2, 8, 6],
            to: [14, 15, 10],
            faces: { north: { texture: '#post' }, south: { texture: '#post' }, east: { texture: '#post' }, west: { texture: '#post' }, up: { texture: '#post' }, down: { texture: '#post' } },
          },
        ],
      },
      null,
      2,
    ),
  );

  add(
    `${assetsBase}/models/block/lantern_pole.json`,
    'json',
    'config',
    'Multi-element 3D block model for the stackable Lantern Pole.',
    JSON.stringify(
      {
        textures: { pole: `${modId}:block/lantern_pole`, particle: `${modId}:block/lantern_pole` },
        elements: [
          {
            from: [5, 0, 5],
            to: [11, 2, 11],
            faces: { north: { texture: '#pole' }, south: { texture: '#pole' }, east: { texture: '#pole' }, west: { texture: '#pole' }, up: { texture: '#pole' }, down: { texture: '#pole' } },
          },
          {
            from: [6, 2, 6],
            to: [10, 14, 10],
            faces: { north: { texture: '#pole' }, south: { texture: '#pole' }, east: { texture: '#pole' }, west: { texture: '#pole' }, up: { texture: '#pole' }, down: { texture: '#pole' } },
          },
          {
            from: [4, 13, 4],
            to: [12, 16, 12],
            faces: { north: { texture: '#pole' }, south: { texture: '#pole' }, east: { texture: '#pole' }, west: { texture: '#pole' }, up: { texture: '#pole' }, down: { texture: '#pole' } },
          },
        ],
      },
      null,
      2,
    ),
  );

  // --- Crafting Recipes ---
  const recipes: Array<{ id: string; pattern: string[]; key: Record<string, string>; result: string; count?: number }> = [
    {
      id: 'symmetry_wand',
      pattern: ['  A', ' G ', 'S  '],
      key: { A: 'minecraft:amethyst_shard', G: 'minecraft:gold_ingot', S: 'minecraft:stick' },
      result: `${modId}:symmetry_wand`,
    },
    {
      id: 'tape_measure',
      pattern: [' G ', 'GSG', ' I '],
      key: { G: 'minecraft:gold_ingot', S: 'minecraft:string', I: 'minecraft:iron_ingot' },
      result: `${modId}:tape_measure`,
    },
    {
      id: 'chalk_stick',
      pattern: [' C ', ' B ', '   '],
      key: { C: 'minecraft:calcite', B: 'minecraft:bone_meal' },
      result: `${modId}:chalk_stick`,
      count: 4,
    },
    {
      id: 'moss_brush',
      pattern: ['  M', ' P ', 'S  '],
      key: { M: 'minecraft:moss_block', P: 'minecraft:oak_planks', S: 'minecraft:stick' },
      result: `${modId}:moss_brush`,
    },
    {
      id: 'torch_launcher',
      pattern: ['IFT', ' SS', '   '],
      key: { I: 'minecraft:iron_ingot', F: 'minecraft:flint', T: 'minecraft:torch', S: 'minecraft:stick' },
      result: `${modId}:torch_launcher`,
    },
    {
      id: 'marker_post',
      pattern: ['PBP', ' S ', ' S '],
      key: { P: 'minecraft:oak_planks', B: 'minecraft:bone_meal', S: 'minecraft:stick' },
      result: `${modId}:marker_post`,
      count: 2,
    },
    {
      id: 'lantern_pole',
      pattern: [' L ', ' I ', ' I '],
      key: { L: 'minecraft:lantern', I: 'minecraft:iron_ingot' },
      result: `${modId}:lantern_pole`,
      count: 2,
    },
  ];
  for (const r of recipes) {
    add(
      `${dataBase}/recipe/${r.id}.json`,
      'json',
      'data',
      `Shaped crafting recipe for ${r.id}.`,
      JSON.stringify(
        {
          type: 'minecraft:crafting_shaped',
          pattern: r.pattern,
          key: r.key,
          result: { id: r.result, count: r.count ?? 1 },
        },
        null,
        2,
      ),
    );
  }

  return files;
}
