import { sanitizeExpansionModId, sanitizeExpansionPackage } from '../types/expansionMods';
import type { GeneratedFile } from '../types/mod';
import type { TrailKitConfig } from '../types/toolkitMods';
import {
  buildGitAttributes,
  buildModGitIgnore,
  buildSingleModWorkflowYaml,
} from './githubCiGenerator';

/**
 * Generates the complete standalone Fabric 26.2 project for
 * **Trail & Camp Kit** (`trailkit`):
 * 1. Toolbelt & Quick-Swap Pouch (tool swapper + low-durability pickaxe auto-swap guard)
 * 2. Timber Saw & Leaf Sweeper (connected bottom-up tree feller with sapling replant + bamboo leaf/seed rake)
 * 3. Pocket Satchel & Sorting Chests (magnet ring item pull + Deposit Lectern one-click quick-stash)
 * 4. Campfire Cooking & Picnic Blankets (plaid picnic cloth, marshmallow roasting skewer, thermos flask & starry-night rest bonus)
 */
export function generateTrailKitFiles(config: TrailKitConfig): GeneratedFile[] {
  const modId = sanitizeExpansionModId(config.modId, 'trailkit');
  const pkg = sanitizeExpansionPackage(config.packageName, 'com.example.trailkit');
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
    'GitHub Actions workflow compiling the standalone trailkit JAR.',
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
    'Build and in-game usage guide for Trail & Camp Kit.',
    `# ${config.modName} (\`${modId}\`)

Standalone Fabric **${config.minecraftVersion}** survival QoL & camp mod featuring toolbelt safety swaps, tree felling & leaf sweeping, magnet quick-stash sorting, and cozy campfire picnics.

## Included Tools & Blocks
- **Toolbelt Pouch** (\`${modId}:toolbelt\`) — Right-click to swap between carried tools; automatically swaps out a pickaxe at ≤ ${config.lowDurabilityThreshold} durability when a healthier backup pickaxe sits in your pouch.
- **Timber Saw** (\`${modId}:timber_saw\`) — Right-click any log block to fell connected trunk logs bottom-up (up to ${config.maxLogsPerFell} blocks) and automatically replant a matching sapling.
- **Bamboo Leaf Rake** (\`${modId}:leaf_rake\`) — Sweeps loose saplings, sticks, seeds, and leaf drops right to your feet.
- **Pocket Satchel** (\`${modId}:pocket_satchel\`) — Toggleable magnet ring pulling loose drops within ${config.magnetRadius} blocks.
- **Deposit Lectern** (\`${modId}:deposit_lectern\`) — Right-click to quick-stash matching inventory stacks into nearby chests or barrels within 6 blocks.
- **Picnic Blanket** (\`${modId}:picnic_blanket\`) — Plaid campfire blanket granting cozy comfort (extra regeneration under starry night skies!).
- **Roasting Stick** (\`${modId}:roasting_stick\`) — Toast marshmallows over a nearby campfire for a warm snack boost.
- **Thermos Flask** (\`${modId}:thermos_flask\`) — Sip warm trail cocoa for steady comfort and energy.

## Commands
- \`/${modId} status\` — Shows low-durability swap threshold, max tree logs, and magnet radius.
- \`/${modId} stash\` — Runs quick-stash into nearby chests/barrels around you.
- \`/${modId} magnet\` — Toggles your Pocket Satchel magnet ring.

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
          'Toolbelt low-durability auto-swap, timber saw & leaf rake, pocket satchel magnet & deposit lectern, picnic blanket, roasting stick, and thermos flask for Minecraft 26.2.',
        authors: ['VillagerMod Studio'],
        license: 'MIT',
        icon: `assets/${modId}/icon.png`,
        environment: '*',
        entrypoints: {
          main: [`${pkg}.TrailKitMod`],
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
    `${javaBase}/TrailKitMod.java`,
    'java',
    'common',
    'Main entrypoint registering blocks, items, Deposit Lectern quick-stash, Picnic Blanket starry-night bonuses, ticks, and commands.',
    `package ${pkg};

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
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
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class TrailKitMod implements ModInitializer {
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_TOOLBELT = ${config.enableToolbelt};
    public static final boolean ENABLE_LOW_DURABILITY_SWAP = ${config.enableLowDurabilitySwap};
    public static final int LOW_DURABILITY_THRESHOLD = ${config.lowDurabilityThreshold};

    public static final boolean ENABLE_TIMBER_SAW = ${config.enableTimberSaw};
    public static final boolean ENABLE_AUTO_REPLANT = ${config.enableAutoReplant};
    public static final boolean ENABLE_LEAF_RAKE = ${config.enableLeafRake};
    public static final int MAX_LOGS_PER_FELL = ${config.maxLogsPerFell};

    public static final boolean ENABLE_POCKET_SATCHEL = ${config.enablePocketSatchel};
    public static final boolean ENABLE_MAGNET_RING = ${config.enableMagnetRing};
    public static final boolean ENABLE_DEPOSIT_LECTERN = ${config.enableDepositLectern};
    public static final int MAGNET_RADIUS = ${config.magnetRadius};

    public static final boolean ENABLE_PICNIC_BLANKET = ${config.enablePicnicBlanket};
    public static final boolean ENABLE_ROASTING_STICK = ${config.enableRoastingStick};
    public static final boolean ENABLE_THERMOS_FLASK = ${config.enableThermosFlask};
    public static final boolean ENABLE_STARRY_NIGHT_BONUS = ${config.enableStarryNightBonus};

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC ${config.minecraftVersion})", "${config.modName}", MOD_ID);
        ModBlocks.register();

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();

            if (ENABLE_DEPOSIT_LECTERN && level.getBlockState(pos).is(ModBlocks.DEPOSIT_LECTERN)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    SortingService.quickStashNearby(serverLevel, pos, sp);
                }
                return InteractionResult.SUCCESS;
            }

            if (ENABLE_PICNIC_BLANKET && level.getBlockState(pos).is(ModBlocks.PICNIC_BLANKET)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    long tod = level.getOverworldClockTime() % 24000L;
                    boolean starry = ENABLE_STARRY_NIGHT_BONUS && tod >= 13000L && tod <= 23000L;
                    int duration = starry ? 300 : 140;
                    sp.addEffect(new MobEffectInstance(MobEffects.REGENERATION, duration, starry ? 1 : 0, true, false));
                    sp.addEffect(new MobEffectInstance(MobEffects.SATURATION, 40, 0, true, false));
                    level.playSound(null, pos, SoundEvents.CAMPFIRE_CRACKLE, SoundSource.BLOCKS, 0.8f, 1.1f);
                    serverLevel.sendParticles(
                        starry ? ParticleTypes.END_ROD : ParticleTypes.CAMPFIRE_COSY_SMOKE,
                        pos.getX() + 0.5, pos.getY() + 0.7, pos.getZ() + 0.5,
                        6, 0.4, 0.25, 0.4, 0.015
                    );
                    sp.sendSystemMessage(Component.literal(starry
                        ? "§6[Picnic Blanket] §fResting under the stars — bonus Regeneration II!"
                        : "§6[Picnic Blanket] §fCozy rest on the plaid blanket."));
                }
                return InteractionResult.SUCCESS;
            }

            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long ticks = server.getTickCount();
            for (ServerLevel level : server.getAllLevels()) {
                for (ServerPlayer player : level.players()) {
                    if (ENABLE_LOW_DURABILITY_SWAP && ticks % 10 == 0) {
                        ToolbeltItem.tryAutoSwapLowDurability(player);
                    }
                    if (ENABLE_MAGNET_RING && ticks % 6 == 0) {
                        PocketSatchelItem.tickMagnet(level, player);
                    }
                }
            }
        });

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            TrailKitCommand.register(dispatcher)
        );
    }
}
`,
  );

  add(
    `${javaBase}/ModBlocks.java`,
    'java',
    'common',
    'Registers Deposit Lectern, Picnic Blanket, Toolbelt, Timber Saw, Leaf Rake, Pocket Satchel, Roasting Stick, and Thermos Flask.',
    `package ${pkg};

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;

public final class ModBlocks {
    public static final ResourceKey<Block> DEPOSIT_LECTERN_KEY = blockKey("deposit_lectern");
    public static final ResourceKey<Block> PICNIC_BLANKET_KEY = blockKey("picnic_blanket");

    public static final Block DEPOSIT_LECTERN = registerBlock(
        DEPOSIT_LECTERN_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(DEPOSIT_LECTERN_KEY).strength(2.2f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block PICNIC_BLANKET = registerBlock(
        PICNIC_BLANKET_KEY,
        new Block(BlockBehaviour.Properties.of().setId(PICNIC_BLANKET_KEY).mapColor(MapColor.COLOR_RED).strength(0.6f).noOcclusion().sound(SoundType.WOOL))
    );

    public static final Item DEPOSIT_LECTERN_ITEM = registerBlockItem("deposit_lectern", DEPOSIT_LECTERN);
    public static final Item PICNIC_BLANKET_ITEM = registerBlockItem("picnic_blanket", PICNIC_BLANKET);

    public static final ResourceKey<Item> TOOLBELT_KEY = itemKey("toolbelt");
    public static final Item TOOLBELT = Registry.register(
        BuiltInRegistries.ITEM,
        TOOLBELT_KEY,
        new ToolbeltItem(new Item.Properties().setId(TOOLBELT_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> TIMBER_SAW_KEY = itemKey("timber_saw");
    public static final Item TIMBER_SAW = Registry.register(
        BuiltInRegistries.ITEM,
        TIMBER_SAW_KEY,
        new TimberSawItem(new Item.Properties().setId(TIMBER_SAW_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> LEAF_RAKE_KEY = itemKey("leaf_rake");
    public static final Item LEAF_RAKE = Registry.register(
        BuiltInRegistries.ITEM,
        LEAF_RAKE_KEY,
        new LeafRakeItem(new Item.Properties().setId(LEAF_RAKE_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> POCKET_SATCHEL_KEY = itemKey("pocket_satchel");
    public static final Item POCKET_SATCHEL = Registry.register(
        BuiltInRegistries.ITEM,
        POCKET_SATCHEL_KEY,
        new PocketSatchelItem(new Item.Properties().setId(POCKET_SATCHEL_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> ROASTING_STICK_KEY = itemKey("roasting_stick");
    public static final Item ROASTING_STICK = Registry.register(
        BuiltInRegistries.ITEM,
        ROASTING_STICK_KEY,
        new RoastingStickItem(new Item.Properties().setId(ROASTING_STICK_KEY).stacksTo(16))
    );

    public static final ResourceKey<Item> THERMOS_FLASK_KEY = itemKey("thermos_flask");
    public static final Item THERMOS_FLASK = Registry.register(
        BuiltInRegistries.ITEM,
        THERMOS_FLASK_KEY,
        new ThermosFlaskItem(new Item.Properties().setId(THERMOS_FLASK_KEY).stacksTo(1))
    );

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            TrailKitMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + TrailKitMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(TOOLBELT))
                .displayItems((parameters, output) -> {
                    output.accept(DEPOSIT_LECTERN_ITEM);
                    output.accept(PICNIC_BLANKET_ITEM);
                    output.accept(TOOLBELT);
                    output.accept(TIMBER_SAW);
                    output.accept(LEAF_RAKE);
                    output.accept(POCKET_SATCHEL);
                    output.accept(ROASTING_STICK);
                    output.accept(THERMOS_FLASK);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(DEPOSIT_LECTERN_ITEM);
            entries.accept(PICNIC_BLANKET_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(TOOLBELT);
            entries.accept(TIMBER_SAW);
            entries.accept(LEAF_RAKE);
            entries.accept(POCKET_SATCHEL);
            entries.accept(ROASTING_STICK);
            entries.accept(THERMOS_FLASK);
        });
    }

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, TrailKitMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, TrailKitMod.id(name));
    }

    private static Block registerBlock(ResourceKey<Block> key, Block block) {
        return Registry.register(BuiltInRegistries.BLOCK, key, block);
    }

    private static Item registerBlockItem(String name, Block block) {
        ResourceKey<Item> key = itemKey(name);
        return Registry.register(
            BuiltInRegistries.ITEM,
            key,
            new BlockItem(block, new Item.Properties().useBlockDescriptionPrefix().setId(key))
        );
    }
}
`,
  );

  add(
    `${javaBase}/ToolbeltItem.java`,
    'java',
    'common',
    'Quick-swap waist pouch item plus automatic low-durability pickaxe swap guard.',
    `package ${pkg};

import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.ItemTags;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;

public final class ToolbeltItem extends Item {
    public ToolbeltItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_TOOLBELT) return InteractionResult.PASS;
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            ItemStack current = sp.getOffhandItem();
            int candidate = findNextToolSlot(sp);
            if (candidate >= 0) {
                ItemStack picked = sp.getInventory().getItem(candidate);
                sp.getInventory().setItem(candidate, current.copy());
                sp.setItemInHand(InteractionHand.OFF_HAND, picked.copy());
                level.playSound(null, sp.blockPosition(), SoundEvents.ARMOR_EQUIP_LEATHER.value(), SoundSource.PLAYERS, 0.85f, 1.1f);
                sp.sendSystemMessage(Component.literal("§6[Toolbelt] §fQuick-swapped §e" + picked.getHoverName().getString() + "§f to off-hand."));
            } else {
                sp.sendSystemMessage(Component.literal("§e[Toolbelt] §fNo spare tool (pickaxe, axe, shovel, or shears) found in pouch."));
            }
        }
        return InteractionResult.SUCCESS;
    }

    public static void tryAutoSwapLowDurability(ServerPlayer player) {
        ItemStack main = player.getMainHandItem();
        if (main.isEmpty() || !main.isDamageableItem() || !main.is(ItemTags.PICKAXES)) return;
        int remaining = main.getMaxDamage() - main.getDamageValue();
        if (remaining > TrailKitMod.LOW_DURABILITY_THRESHOLD) return;

        int invSize = player.getInventory().getContainerSize();
        for (int i = 0; i < invSize; i++) {
            ItemStack candidate = player.getInventory().getItem(i);
            if (candidate == main || candidate.isEmpty() || !candidate.is(ItemTags.PICKAXES) || !candidate.isDamageableItem()) continue;
            int backupRemaining = candidate.getMaxDamage() - candidate.getDamageValue();
            if (backupRemaining > TrailKitMod.LOW_DURABILITY_THRESHOLD) {
                player.getInventory().setItem(i, main.copy());
                player.setItemInHand(InteractionHand.MAIN_HAND, candidate.copy());
                player.level().playSound(null, player.blockPosition(), SoundEvents.ARMOR_EQUIP_LEATHER.value(), SoundSource.PLAYERS, 0.9f, 1.25f);
                player.sendSystemMessage(Component.literal("§a[Toolbelt Guard] §fSaved low pickaxe (§c" + remaining + "§f left) — swapped in fresh backup!"));
                return;
            }
        }
    }

    private static int findNextToolSlot(ServerPlayer player) {
        int size = player.getInventory().getContainerSize();
        for (int i = 9; i < size; i++) {
            ItemStack s = player.getInventory().getItem(i);
            if (!s.isEmpty() && (s.is(ItemTags.PICKAXES) || s.is(ItemTags.AXES) || s.is(ItemTags.SHOVELS))) {
                return i;
            }
        }
        return -1;
    }
}
`,
  );

  add(
    `${javaBase}/TimberSawItem.java`,
    'java',
    'common',
    'Bottom-up connected tree feller that replants a matching sapling automatically.',
    `package ${pkg};

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashSet;
import java.util.Set;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

public final class TimberSawItem extends Item {
    public TimberSawItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!TrailKitMod.ENABLE_TIMBER_SAW) return InteractionResult.PASS;
        Level level = context.getLevel();
        BlockPos start = context.getClickedPos();
        BlockState startState = level.getBlockState(start);
        if (!startState.is(BlockTags.LOGS)) return InteractionResult.PASS;

        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            Block targetLog = startState.getBlock();
            Deque<BlockPos> queue = new ArrayDeque<>();
            Set<BlockPos> visited = new HashSet<>();
            queue.add(start.immutable());
            visited.add(start.immutable());

            int felled = 0;
            int max = Math.max(8, Math.min(256, TrailKitMod.MAX_LOGS_PER_FELL));
            while (!queue.isEmpty() && felled < max) {
                BlockPos cur = queue.poll();
                if (!serverLevel.getBlockState(cur).is(BlockTags.LOGS)) continue;
                serverLevel.destroyBlock(cur, true, sp);
                felled++;

                for (int dx = -1; dx <= 1; dx++) {
                    for (int dy = 0; dy <= 1; dy++) {
                        for (int dz = -1; dz <= 1; dz++) {
                            if (dx == 0 && dy == 0 && dz == 0) continue;
                            BlockPos n = cur.offset(dx, dy, dz).immutable();
                            if (!visited.contains(n) && serverLevel.getBlockState(n).is(BlockTags.LOGS)) {
                                visited.add(n);
                                queue.add(n);
                            }
                        }
                    }
                }
            }

            if (TrailKitMod.ENABLE_AUTO_REPLANT && serverLevel.getBlockState(start).isAir()) {
                Block sapling = saplingFor(targetLog);
                BlockState saplingState = sapling.defaultBlockState();
                if (saplingState.canSurvive(serverLevel, start)) {
                    serverLevel.setBlockAndUpdate(start, saplingState);
                }
            }

            level.playSound(null, start, SoundEvents.AXE_STRIP, SoundSource.BLOCKS, 1.0f, 0.9f);
            serverLevel.sendParticles(ParticleTypes.CLOUD, start.getX() + 0.5, start.getY() + 0.8, start.getZ() + 0.5, 6, 0.35, 0.3, 0.35, 0.02);
            sp.getCooldowns().addCooldown(context.getItemInHand(), 12);
            sp.sendSystemMessage(Component.literal("§a[Timber Saw] §fFelled §e" + felled + "§f log(s)" + (TrailKitMod.ENABLE_AUTO_REPLANT ? " and replanted a sapling!" : ".")));
        }
        return InteractionResult.SUCCESS;
    }

    private static Block saplingFor(Block log) {
        if (log == Blocks.SPRUCE_LOG) return Blocks.SPRUCE_SAPLING;
        if (log == Blocks.BIRCH_LOG) return Blocks.BIRCH_SAPLING;
        if (log == Blocks.JUNGLE_LOG) return Blocks.JUNGLE_SAPLING;
        if (log == Blocks.ACACIA_LOG) return Blocks.ACACIA_SAPLING;
        if (log == Blocks.DARK_OAK_LOG) return Blocks.DARK_OAK_SAPLING;
        if (log == Blocks.CHERRY_LOG) return Blocks.CHERRY_SAPLING;
        return Blocks.OAK_SAPLING;
    }
}
`,
  );

  add(
    `${javaBase}/LeafRakeItem.java`,
    'java',
    'common',
    'Gathers nearby loose leaves, saplings, seeds, apples, and sticks straight to the player.',
    `package ${pkg};

import java.util.List;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.ItemTags;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;

public final class LeafRakeItem extends Item {
    public LeafRakeItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_LEAF_RAKE) return InteractionResult.PASS;
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            AABB box = sp.getBoundingBox().inflate(8.0, 4.0, 8.0);
            List<ItemEntity> drops = serverLevel.getEntitiesOfClass(ItemEntity.class, box);
            int gathered = 0;
            for (ItemEntity drop : drops) {
                ItemStack stack = drop.getItem();
                if (isLeafSweepTarget(stack)) {
                    drop.setPos(sp.getX(), sp.getY() + 0.4, sp.getZ());
                    gathered++;
                }
            }
            level.playSound(null, sp.blockPosition(), SoundEvents.BRUSH_GENERIC, SoundSource.PLAYERS, 0.85f, 1.15f);
            serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, sp.getX(), sp.getY() + 0.6, sp.getZ(), 6, 0.8, 0.25, 0.8, 0.01);
            sp.sendSystemMessage(Component.literal("§a[Leaf Rake] §fSwept §e" + gathered + "§f loose drop(s) to your feet."));
        }
        return InteractionResult.SUCCESS;
    }

    private static boolean isLeafSweepTarget(ItemStack s) {
        return s.is(ItemTags.SAPLINGS)
            || s.is(ItemTags.LEAVES)
            || s.is(Items.STICK)
            || s.is(Items.APPLE)
            || s.is(Items.WHEAT_SEEDS)
            || s.is(Items.BEETROOT_SEEDS)
            || s.is(Items.MELON_SEEDS)
            || s.is(Items.PUMPKIN_SEEDS);
    }
}
`,
  );

  add(
    `${javaBase}/PocketSatchelItem.java`,
    'java',
    'common',
    'Toggleable magnet ring pulling loose dropped items within the configured radius.',
    `package ${pkg};

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

public final class PocketSatchelItem extends Item {
    private static final Set<UUID> MAGNET_ENABLED = ConcurrentHashMap.newKeySet();

    public PocketSatchelItem(Properties properties) {
        super(properties);
    }

    public static boolean toggleMagnet(ServerPlayer player) {
        UUID id = player.getUUID();
        if (MAGNET_ENABLED.remove(id)) {
            return false;
        }
        MAGNET_ENABLED.add(id);
        return true;
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_POCKET_SATCHEL && !TrailKitMod.ENABLE_MAGNET_RING) {
            return InteractionResult.PASS;
        }
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            boolean active = toggleMagnet(sp);
            level.playSound(null, sp.blockPosition(), SoundEvents.EXPERIENCE_ORB_PICKUP, SoundSource.PLAYERS, 0.7f, active ? 1.3f : 0.8f);
            sp.sendSystemMessage(Component.literal("§6[Pocket Satchel] §fMagnet ring " + (active ? "§aON" : "§7OFF") + " §f(radius §e" + TrailKitMod.MAGNET_RADIUS + "m§f)."));
        }
        return InteractionResult.SUCCESS;
    }

    public static void tickMagnet(ServerLevel level, ServerPlayer player) {
        if (!MAGNET_ENABLED.contains(player.getUUID()) || player.isSpectator()) return;
        double r = Math.max(2, Math.min(12, TrailKitMod.MAGNET_RADIUS));
        AABB box = player.getBoundingBox().inflate(r, 4.0, r);
        List<ItemEntity> items = level.getEntitiesOfClass(ItemEntity.class, box);
        for (ItemEntity item : items) {
            if (item.hasPickUpDelay()) continue;
            Vec3 delta = player.position().add(0, 0.5, 0).subtract(item.position());
            if (delta.lengthSqr() > 0.25) {
                item.setDeltaMovement(delta.normalize().scale(0.32));
            }
        }
    }
}
`,
  );

  add(
    `${javaBase}/SortingService.java`,
    'java',
    'common',
    'Quick-stashes matching non-hotbar player stacks into nearby chests or barrels.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.Container;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.entity.BlockEntity;

public final class SortingService {
    private SortingService() {}

    public static void quickStashNearby(ServerLevel level, BlockPos center, ServerPlayer player) {
        int movedItems = 0;
        int containersScanned = 0;

        for (BlockPos pos : BlockPos.betweenClosed(center.offset(-6, -2, -6), center.offset(6, 2, 6))) {
            BlockEntity be = level.getBlockEntity(pos);
            if (!(be instanceof Container container)) continue;
            containersScanned++;

            for (int pSlot = 9; pSlot < 36; pSlot++) {
                ItemStack stack = player.getInventory().getItem(pSlot);
                if (stack.isEmpty() || !containerHasItem(container, stack)) continue;

                int before = stack.getCount();
                insertIntoContainer(container, stack);
                int moved = before - stack.getCount();
                if (moved > 0) {
                    movedItems += moved;
                    container.setChanged();
                }
            }
        }

        level.playSound(null, center, SoundEvents.ITEM_PICKUP, SoundSource.BLOCKS, 0.8f, 1.15f);
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, center.getX() + 0.5, center.getY() + 1.2, center.getZ() + 0.5, 5, 0.4, 0.25, 0.4, 0);
        player.sendSystemMessage(Component.literal(
            "§6[Deposit Lectern] §fStashed §a" + movedItems + "§f item(s) across §e" + containersScanned + "§f nearby container(s)."
        ));
    }

    private static boolean containerHasItem(Container container, ItemStack sample) {
        for (int i = 0; i < container.getContainerSize(); i++) {
            ItemStack s = container.getItem(i);
            if (!s.isEmpty() && ItemStack.isSameItemSameComponents(s, sample)) {
                return true;
            }
        }
        return false;
    }

    private static void insertIntoContainer(Container container, ItemStack incoming) {
        for (int i = 0; i < container.getContainerSize() && !incoming.isEmpty(); i++) {
            ItemStack slot = container.getItem(i);
            if (!slot.isEmpty() && ItemStack.isSameItemSameComponents(slot, incoming) && slot.getCount() < slot.getMaxStackSize()) {
                int add = Math.min(incoming.getCount(), slot.getMaxStackSize() - slot.getCount());
                slot.grow(add);
                incoming.shrink(add);
            }
        }
        for (int i = 0; i < container.getContainerSize() && !incoming.isEmpty(); i++) {
            if (container.getItem(i).isEmpty()) {
                container.setItem(i, incoming.copy());
                incoming.setCount(0);
            }
        }
    }
}
`,
  );

  add(
    `${javaBase}/RoastingStickItem.java`,
    'java',
    'common',
    'Toast marshmallows near campfires for a cozy warmth and saturation snack.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;

public final class RoastingStickItem extends Item {
    public RoastingStickItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_ROASTING_STICK) return InteractionResult.PASS;
        ItemStack stack = player.getItemInHand(hand);
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            boolean nearFire = isCampfireNearby(serverLevel, sp.blockPosition());
            if (nearFire) {
                sp.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 140, 0, true, false));
                sp.addEffect(new MobEffectInstance(MobEffects.SATURATION, 40, 0, true, false));
                level.playSound(null, sp.blockPosition(), SoundEvents.GENERIC_EAT.value(), SoundSource.PLAYERS, 0.9f, 1.1f);
                serverLevel.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, sp.getX(), sp.getY() + 1.3, sp.getZ(), 5, 0.25, 0.2, 0.25, 0.01);
                sp.sendSystemMessage(Component.literal("§6[Roasting Stick] §fGolden toasted marshmallow! Cozy warmth applied."));
                if (!sp.getAbilities().instabuild) {
                    stack.shrink(1);
                }
            } else {
                sp.sendSystemMessage(Component.literal("§e[Roasting Stick] §fMove within 5 blocks of a campfire to roast."));
            }
        }
        return InteractionResult.SUCCESS;
    }

    private static boolean isCampfireNearby(ServerLevel level, BlockPos center) {
        for (BlockPos pos : BlockPos.betweenClosed(center.offset(-5, -2, -5), center.offset(5, 2, 5))) {
            if (level.getBlockState(pos).is(Blocks.CAMPFIRE) || level.getBlockState(pos).is(Blocks.SOUL_CAMPFIRE)) {
                return true;
            }
        }
        return false;
    }
}
`,
  );

  add(
    `${javaBase}/ThermosFlaskItem.java`,
    'java',
    'common',
    'Refillable insulated trail flask giving warm comfort buffs on a short cooldown.',
    `package ${pkg};

import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class ThermosFlaskItem extends Item {
    public ThermosFlaskItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_THERMOS_FLASK) return InteractionResult.PASS;
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            sp.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 100, 0, true, false));
            sp.addEffect(new MobEffectInstance(MobEffects.SPEED, 160, 0, true, false));
            sp.getCooldowns().addCooldown(player.getItemInHand(hand), 240);
            level.playSound(null, sp.blockPosition(), SoundEvents.GENERIC_EAT.value(), SoundSource.PLAYERS, 0.75f, 1.25f);
            serverLevel.sendParticles(ParticleTypes.CLOUD, sp.getX(), sp.getY() + 1.4, sp.getZ(), 4, 0.2, 0.15, 0.2, 0.01);
            sp.sendSystemMessage(Component.literal("§b[Thermos Flask] §fSipped warm trail tea — refreshed & steady!"));
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  add(
    `${javaBase}/TrailKitCommand.java`,
    'java',
    'common',
    'Registers /trailkit status, stash, and magnet commands.',
    `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class TrailKitCommand {
    private TrailKitCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(TrailKitMod.MOD_ID)
            .then(Commands.literal("status").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§a[Trail & Camp Kit] §fSwap threshold: §e" + TrailKitMod.LOW_DURABILITY_THRESHOLD
                        + " §7| §fMax logs: §e" + TrailKitMod.MAX_LOGS_PER_FELL
                        + " §7| §fMagnet radius: §e" + TrailKitMod.MAGNET_RADIUS + "m"
                ), false);
                return 1;
            }))
            .then(Commands.literal("stash").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                ServerLevel level = ctx.getSource().getLevel();
                SortingService.quickStashNearby(level, player.blockPosition(), player);
                return 1;
            }))
            .then(Commands.literal("magnet").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                boolean active = PocketSatchelItem.toggleMagnet(player);
                player.sendSystemMessage(Component.literal("§6[Pocket Satchel] §fMagnet ring " + (active ? "§aON" : "§7OFF") + "§f."));
                return 1;
            }))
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
    'English translations for Trail & Camp Kit blocks and items.',
    JSON.stringify(
      {
        [`itemGroup.${modId}.main`]: 'Trail & Camp Kit',
        [`block.${modId}.deposit_lectern`]: 'Deposit Lectern',
        [`item.${modId}.deposit_lectern`]: 'Deposit Lectern',
        [`block.${modId}.picnic_blanket`]: 'Plaid Picnic Blanket',
        [`item.${modId}.picnic_blanket`]: 'Plaid Picnic Blanket',
        [`item.${modId}.toolbelt`]: 'Toolbelt Pouch',
        [`item.${modId}.timber_saw`]: 'Timber Saw',
        [`item.${modId}.leaf_rake`]: 'Bamboo Leaf Rake',
        [`item.${modId}.pocket_satchel`]: 'Pocket Satchel',
        [`item.${modId}.roasting_stick`]: 'Roasting Stick',
        [`item.${modId}.thermos_flask`]: 'Thermos Flask',
      },
      null,
      2,
    ),
  );

  // --- Blockstates & Item Definitions ---
  for (const block of ['deposit_lectern', 'picnic_blanket']) {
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
  for (const item of ['toolbelt', 'timber_saw', 'leaf_rake', 'pocket_satchel', 'roasting_stick', 'thermos_flask']) {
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
    `${assetsBase}/models/block/deposit_lectern.json`,
    'json',
    'config',
    'Multi-element 3D block model for the Deposit Lectern.',
    JSON.stringify(
      {
        textures: { lectern: `${modId}:block/deposit_lectern`, particle: `${modId}:block/deposit_lectern` },
        elements: [
          {
            from: [2, 0, 2],
            to: [14, 2, 14],
            faces: { north: { texture: '#lectern' }, south: { texture: '#lectern' }, east: { texture: '#lectern' }, west: { texture: '#lectern' }, up: { texture: '#lectern' }, down: { texture: '#lectern' } },
          },
          {
            from: [5, 2, 5],
            to: [11, 11, 11],
            faces: { north: { texture: '#lectern' }, south: { texture: '#lectern' }, east: { texture: '#lectern' }, west: { texture: '#lectern' }, up: { texture: '#lectern' }, down: { texture: '#lectern' } },
          },
          {
            from: [1, 11, 2],
            to: [15, 14, 14],
            faces: { north: { texture: '#lectern' }, south: { texture: '#lectern' }, east: { texture: '#lectern' }, west: { texture: '#lectern' }, up: { texture: '#lectern' }, down: { texture: '#lectern' } },
          },
        ],
      },
      null,
      2,
    ),
  );

  add(
    `${assetsBase}/models/block/picnic_blanket.json`,
    'json',
    'config',
    'Flat plaid Picnic Blanket block model.',
    JSON.stringify(
      {
        textures: { cloth: `${modId}:block/picnic_blanket`, particle: `${modId}:block/picnic_blanket` },
        elements: [
          {
            from: [0, 0, 0],
            to: [16, 1, 16],
            faces: { north: { texture: '#cloth' }, south: { texture: '#cloth' }, east: { texture: '#cloth' }, west: { texture: '#cloth' }, up: { texture: '#cloth' }, down: { texture: '#cloth' } },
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
      id: 'toolbelt',
      pattern: ['LLL', 'LGL', '   '],
      key: { L: 'minecraft:leather', G: 'minecraft:gold_ingot' },
      result: `${modId}:toolbelt`,
    },
    {
      id: 'timber_saw',
      pattern: ['IIS', ' IS', '  P'],
      key: { I: 'minecraft:iron_ingot', S: 'minecraft:stick', P: 'minecraft:oak_planks' },
      result: `${modId}:timber_saw`,
    },
    {
      id: 'leaf_rake',
      pattern: ['BBB', ' S ', ' S '],
      key: { B: 'minecraft:bamboo', S: 'minecraft:stick' },
      result: `${modId}:leaf_rake`,
    },
    {
      id: 'pocket_satchel',
      pattern: ['SLS', 'LIL', 'LLL'],
      key: { S: 'minecraft:string', L: 'minecraft:leather', I: 'minecraft:iron_ingot' },
      result: `${modId}:pocket_satchel`,
    },
    {
      id: 'roasting_stick',
      pattern: ['  S', ' T ', 'K  '],
      key: { S: 'minecraft:sugar', T: 'minecraft:sweet_berries', K: 'minecraft:stick' },
      result: `${modId}:roasting_stick`,
      count: 4,
    },
    {
      id: 'thermos_flask',
      pattern: [' R ', 'IBI', ' I '],
      key: { R: 'minecraft:red_dye', I: 'minecraft:iron_ingot', B: 'minecraft:glass_bottle' },
      result: `${modId}:thermos_flask`,
    },
    {
      id: 'deposit_lectern',
      pattern: ['PPP', ' C ', ' S '],
      key: { P: 'minecraft:oak_planks', C: 'minecraft:chest', S: 'minecraft:oak_slab' },
      result: `${modId}:deposit_lectern`,
    },
    {
      id: 'picnic_blanket',
      pattern: ['RWR', 'WRW', '   '],
      key: { R: 'minecraft:red_carpet', W: 'minecraft:white_carpet' },
      result: `${modId}:picnic_blanket`,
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
