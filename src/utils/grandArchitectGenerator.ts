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
    'Mixin config for Architect & Mason worker state synchronization, animations, and profession overlays.',
    JSON.stringify(
      {
        required: true,
        minVersion: '0.8',
        package: `${pkg}.mixin`,
        compatibilityLevel: 'JAVA_25',
        mixins: ['ArchitectVillagerEntityMixin'],
        client: [
          'ArchitectVillagerOverlayMixin',
          'ArchitectVillagerRenderStateMixin',
          'ArchitectVillagerRendererMixin',
        ],
        injectors: { defaultRequire: 1 },
      },
      null,
      2,
    ) + '\n',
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
import net.fabricmc.fabric.api.event.player.PlayerBlockBreakEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.event.player.UseEntityCallback;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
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

        PlayerBlockBreakEvents.BEFORE.register((level, player, pos, state, blockEntity) -> {
            if (!level.isClientSide() && level instanceof ServerLevel serverLevel) {
                if (blockEntity instanceof SupplyDepotBlockEntity depot) {
                    depot.dropAll(serverLevel, pos);
                }
                if (state.is(ModBlocks.DRAFTING_TABLE)) {
                    ProjectScheduler.removeProject(serverLevel, pos);
                }
            }
            return true;
        });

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
                    BlockPos tablePos = ProjectScheduler.nearestTable(serverLevel, villager.blockPosition(), 32);
                    if (tablePos == null) {
                        sp.sendOverlayMessage(Component.literal("§ePlace a Drafting Table nearby to open Grand Architect plans."));
                    } else {
                        openArchitectPanel(sp, serverLevel, tablePos);
                    }
                } else {
                    openMasonPanel(sp, villager);
                }
            }
            return InteractionResult.SUCCESS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long tick = server.getTickCount();
            for (ServerLevel level : server.getAllLevels()) {
                if (tick % 4 == 0) {
                    ProjectScheduler.tickWorkerActivity(level, tick);
                }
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
                return Component.empty();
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
                return Component.empty();
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory playerInv, Player player) {
                return new MasonStatusScreenHandler(syncId, playerInv, payload);
            }
        });
    }

    public static void syncArchitectPanel(ServerPlayer sp, ServerLevel level, BlockPos tablePos) {
        ProjectState state = ProjectScheduler.getOrCreate(level, tablePos);
        ModScreenHandlers.ArchitectOpenPayload payload = ProjectScheduler.snapshot(level, state);
        if (sp.containerMenu instanceof ArchitectCommandScreenHandler handler && handler.tablePos.equals(tablePos)) {
            handler.snapshot = payload;
            ServerPlayNetworking.send(sp, new ModPayloads.ArchitectSyncS2C(payload));
        }
    }

    public static void syncMasonPanel(ServerPlayer sp, Villager mason) {
        ModScreenHandlers.MasonOpenPayload payload = ProjectScheduler.masonSnapshot(mason);
        if (sp.containerMenu instanceof MasonStatusScreenHandler handler && handler.snapshot.entityId() == mason.getId()) {
            handler.snapshot = payload;
            ServerPlayNetworking.send(sp, new ModPayloads.MasonSyncS2C(payload));
        }
    }

    public static void syncOpenScreensForTable(ServerLevel level, BlockPos tablePos) {
        for (ServerPlayer sp : level.players()) {
            if (sp.containerMenu instanceof ArchitectCommandScreenHandler handler && handler.tablePos.equals(tablePos)) {
                syncArchitectPanel(sp, level, tablePos);
            }
        }
    }
}
`,
  );

  add(
    `${javaBase}/GrandArchitectClient.java`,
    'java',
    'client',
    'Client entrypoint registering Architect, Mason, Supply Depot, and Codex screens and live sync listeners.',
    `package ${pkg};

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class GrandArchitectClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MonumentCatalog.registerDefaults();
        MenuScreens.register(ModScreenHandlers.ARCHITECT_HANDLER, ArchitectCommandScreen::new);
        MenuScreens.register(ModScreenHandlers.MASON_HANDLER, MasonStatusScreen::new);
        MenuScreens.register(ModScreenHandlers.SUPPLY_DEPOT_HANDLER, SupplyDepotScreen::new);
        ArchitectCodexItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new ArchitectCodexScreen());

        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.ArchitectSyncS2C.TYPE, (payload, context) ->
            context.client().execute(() -> {
                if (context.client().gui.screen() instanceof ArchitectCommandScreen screen) {
                    screen.applySync(payload.snapshot());
                }
            })
        );

        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.MasonSyncS2C.TYPE, (payload, context) ->
            context.client().execute(() -> {
                if (context.client().gui.screen() instanceof MasonStatusScreen screen) {
                    screen.applySync(payload.snapshot());
                }
            })
        );
    }
}
`,
  );

  // --- Blocks & Items ---
  add(
    `${javaBase}/ModBlocks.java`,
    'java',
    'common',
    'Registers Drafting Table, Supply Depot block entity & container, Architect Codex, and Blueprint Scroll with safe MC 26.2 descriptions.',
    `package ${pkg};

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.fabricmc.fabric.api.object.builder.v1.block.entity.FabricBlockEntityTypeBuilder;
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
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;

public final class ModBlocks {
    public static final ResourceKey<Block> DRAFTING_TABLE_KEY = ResourceKey.create(Registries.BLOCK, GrandArchitectMod.id("drafting_table"));
    public static final ResourceKey<Block> SUPPLY_DEPOT_KEY = ResourceKey.create(Registries.BLOCK, GrandArchitectMod.id("supply_depot"));
    public static final ResourceKey<Item> ARCHITECT_CODEX_KEY = ResourceKey.create(Registries.ITEM, GrandArchitectMod.id("architect_codex"));
    public static final ResourceKey<Item> BLUEPRINT_SCROLL_KEY = ResourceKey.create(Registries.ITEM, GrandArchitectMod.id("blueprint_scroll"));

    public static Block DRAFTING_TABLE;
    public static Block SUPPLY_DEPOT;
    public static BlockEntityType<SupplyDepotBlockEntity> SUPPLY_DEPOT_BE;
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
            new SupplyDepotBlock(BlockBehaviour.Properties.of()
                .setId(SUPPLY_DEPOT_KEY)
                .mapColor(MapColor.WOOD)
                .strength(2.5f)
                .sound(SoundType.WOOD))
        );
        registerBlockItem("supply_depot", SUPPLY_DEPOT);

        SUPPLY_DEPOT_BE = Registry.register(
            BuiltInRegistries.BLOCK_ENTITY_TYPE,
            GrandArchitectMod.id("supply_depot"),
            FabricBlockEntityTypeBuilder.create(SupplyDepotBlockEntity::new, SUPPLY_DEPOT).build()
        );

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
    `${javaBase}/SupplyDepotBlockEntity.java`,
    'java',
    'common',
    '27-slot BlockEntity inventory backing the Supply Depot block.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.NonNullList;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.Container;
import net.minecraft.world.ContainerHelper;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;

public final class SupplyDepotBlockEntity extends BlockEntity implements Container {
    public static final int SIZE = 27;
    private final NonNullList<ItemStack> items = NonNullList.withSize(SIZE, ItemStack.EMPTY);

    public SupplyDepotBlockEntity(BlockPos pos, BlockState state) {
        super(ModBlocks.SUPPLY_DEPOT_BE, pos, state);
    }

    @Override
    public int getContainerSize() {
        return SIZE;
    }

    @Override
    public boolean isEmpty() {
        for (ItemStack stack : items) {
            if (!stack.isEmpty()) return false;
        }
        return true;
    }

    @Override
    public ItemStack getItem(int slot) {
        return slot >= 0 && slot < SIZE ? items.get(slot) : ItemStack.EMPTY;
    }

    @Override
    public ItemStack removeItem(int slot, int amount) {
        if (slot < 0 || slot >= SIZE || amount <= 0) return ItemStack.EMPTY;
        ItemStack stack = items.get(slot);
        if (stack.isEmpty()) return ItemStack.EMPTY;
        ItemStack taken = stack.split(amount);
        if (!taken.isEmpty()) setChanged();
        return taken;
    }

    @Override
    public ItemStack removeItemNoUpdate(int slot) {
        if (slot < 0 || slot >= SIZE) return ItemStack.EMPTY;
        ItemStack stack = items.get(slot);
        if (stack.isEmpty()) return ItemStack.EMPTY;
        items.set(slot, ItemStack.EMPTY);
        return stack;
    }

    @Override
    public void setItem(int slot, ItemStack stack) {
        if (slot < 0 || slot >= SIZE) return;
        items.set(slot, stack);
        if (stack.getCount() > getMaxStackSize()) {
            stack.setCount(getMaxStackSize());
        }
        setChanged();
    }

    @Override
    public boolean stillValid(Player player) {
        if (this.level == null || this.level.getBlockEntity(this.worldPosition) != this) {
            return false;
        }
        return player.distanceToSqr(this.worldPosition.getX() + 0.5, this.worldPosition.getY() + 0.5, this.worldPosition.getZ() + 0.5) <= 64.0;
    }

    @Override
    public void clearContent() {
        for (int i = 0; i < SIZE; i++) {
            items.set(i, ItemStack.EMPTY);
        }
        setChanged();
    }

    public void dropAll(ServerLevel level, BlockPos pos) {
        for (int i = 0; i < SIZE; i++) {
            ItemStack s = items.get(i);
            if (!s.isEmpty()) {
                level.addFreshEntity(new ItemEntity(level, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5, s.copy()));
                items.set(i, ItemStack.EMPTY);
            }
        }
        setChanged();
    }

    @Override
    protected void saveAdditional(ValueOutput output) {
        super.saveAdditional(output);
        ContainerHelper.saveAllItems(output, items);
    }

    @Override
    protected void loadAdditional(ValueInput input) {
        super.loadAdditional(input);
        for (int i = 0; i < SIZE; i++) items.set(i, ItemStack.EMPTY);
        ContainerHelper.loadAllItems(input, items);
    }
}
`,
  );

  add(
    `${javaBase}/SupplyDepotBlock.java`,
    'java',
    'common',
    'Supply Depot block entity block opening its 27-slot chest menu or reporting linked tables on shift-click.',
    `package ${pkg};

import com.mojang.serialization.MapCodec;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;

public final class SupplyDepotBlock extends BaseEntityBlock {
    public static final MapCodec<SupplyDepotBlock> CODEC = simpleCodec(SupplyDepotBlock::new);

    public SupplyDepotBlock(Properties properties) {
        super(properties);
    }

    @Override
    protected MapCodec<? extends BaseEntityBlock> codec() {
        return CODEC;
    }

    @Override
    protected RenderShape getRenderShape(BlockState state) {
        return RenderShape.MODEL;
    }

    @Override
    public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        return new SupplyDepotBlockEntity(pos, state);
    }

    @Override
    protected InteractionResult useWithoutItem(
        BlockState state,
        Level level,
        BlockPos pos,
        Player player,
        BlockHitResult hit
    ) {
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            if (player.isShiftKeyDown()) {
                int linked = SupplyDepotScanner.countNearbyProjects(serverLevel, pos);
                sp.sendOverlayMessage(Component.literal(
                    linked > 0
                        ? "§bSupply Depot §flinked to §e" + linked + " §fDrafting Table(s) within §b" + GrandArchitectMod.SUPPLY_SCAN_RADIUS + "m"
                        : "§eSupply Depot: §fPlace within §b" + GrandArchitectMod.SUPPLY_SCAN_RADIUS + "m §fof a Drafting Table"
                ));
                return InteractionResult.SUCCESS;
            }

            SupplyDepotBlockEntity be = serverLevel.getBlockEntity(pos) instanceof SupplyDepotBlockEntity d
                ? d
                : null;
            sp.openMenu(new ExtendedMenuProvider<BlockPos>() {
                @Override
                public BlockPos getScreenOpeningData(ServerPlayer p) {
                    return pos;
                }

                @Override
                public Component getDisplayName() {
                    return Component.empty();
                }

                @Override
                public AbstractContainerMenu createMenu(int syncId, Inventory playerInv, Player p) {
                    return new SupplyDepotScreenHandler(
                        syncId,
                        playerInv,
                        be != null ? be : new SimpleContainer(SupplyDepotBlockEntity.SIZE),
                        pos
                    );
                }
            });
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  add(
    `${javaBase}/SupplyDepotScreenHandler.java`,
    'java',
    'common',
    '27-slot Supply Depot container menu with player inventory and shift-click transfer.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.world.Container;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;

public final class SupplyDepotScreenHandler extends AbstractContainerMenu {
    public static final int DEPOT_SLOTS = SupplyDepotBlockEntity.SIZE;
    private static final int PLAYER_INV_END = DEPOT_SLOTS + 36;

    public final Container depotContainer;
    public final BlockPos depotPos;

    public SupplyDepotScreenHandler(int syncId, Inventory playerInv, BlockPos pos) {
        this(syncId, playerInv, new SimpleContainer(DEPOT_SLOTS), pos);
    }

    public SupplyDepotScreenHandler(int syncId, Inventory playerInv, Container depotContainer, BlockPos depotPos) {
        super(ModScreenHandlers.SUPPLY_DEPOT_HANDLER, syncId);
        this.depotContainer = depotContainer;
        this.depotPos = depotPos;

        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                this.addSlot(new Slot(depotContainer, col + row * 9, 8 + col * 18, 24 + row * 18));
            }
        }

        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                this.addSlot(new Slot(playerInv, col + row * 9 + 9, 8 + col * 18, 92 + row * 18));
            }
        }

        for (int col = 0; col < 9; col++) {
            this.addSlot(new Slot(playerInv, col, 8 + col * 18, 150));
        }
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        Slot slot = this.slots.get(index);
        if (slot == null || !slot.hasItem()) {
            return ItemStack.EMPTY;
        }
        ItemStack stack = slot.getItem();
        ItemStack original = stack.copy();

        if (index < DEPOT_SLOTS) {
            if (!this.moveItemStackTo(stack, DEPOT_SLOTS, PLAYER_INV_END, true)) {
                return ItemStack.EMPTY;
            }
        } else {
            if (!this.moveItemStackTo(stack, 0, DEPOT_SLOTS, false)) {
                return ItemStack.EMPTY;
            }
        }

        if (stack.isEmpty()) {
            slot.set(ItemStack.EMPTY);
        } else {
            slot.setChanged();
        }
        if (stack.getCount() == original.getCount()) {
            return ItemStack.EMPTY;
        }
        slot.onTake(player, stack);
        return original;
    }

    @Override
    public boolean stillValid(Player player) {
        return this.depotContainer.stillValid(player);
    }
}
`,
  );

  add(
    `${javaBase}/SupplyDepotScreen.java`,
    'java',
    'client',
    'Custom Blueprint & Brass 27-slot Supply Depot chest screen.',
    `package ${pkg};

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class SupplyDepotScreen extends AbstractContainerScreen<SupplyDepotScreenHandler> {
    public SupplyDepotScreen(SupplyDepotScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, Component.empty(), 176, 174);
    }

    @Override
    protected void init() {
        super.init();
        this.titleLabelY = -9999;
        this.inventoryLabelY = -9999;
    }

    private static void drawSlotFrame(GuiGraphicsExtractor g, int sx, int sy) {
        g.fill(sx, sy, sx + 18, sy + 18, 0xFF8B7E68);
        g.fill(sx + 1, sy + 1, sx + 18, sy + 18, 0xFFFFFFFF);
        g.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFD9D2C4);
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 18, 0xFF1F3F5B);
        graphics.fill(x, y + 18, x + this.imageWidth, y + 20, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, "Supply Depot Chest", x + 8, y + 5, 0xFFF4F1EA, false);
        graphics.text(this.font, "Inventory", x + 8, y + 81, 0xFF5E5649, false);

        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                drawSlotFrame(graphics, x + 7 + col * 18, y + 23 + row * 18);
                drawSlotFrame(graphics, x + 7 + col * 18, y + 91 + row * 18);
            }
        }
        for (int col = 0; col < 9; col++) {
            drawSlotFrame(graphics, x + 7 + col * 18, y + 149);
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
    'Blueprint Scroll item reloading custom JSON schematics and reporting catalog plans.',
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
            StringBuilder list = new StringBuilder();
            int count = 0;
            for (MonumentBlueprint bp : MonumentCatalog.all()) {
                if (count > 0) list.append(", ");
                list.append(bp.name);
                count++;
                if (count >= 6) {
                    list.append(" +").append(MonumentCatalog.all().size() - count).append(" more");
                    break;
                }
            }
            sp.sendOverlayMessage(Component.literal(
                "§bBlueprint Scroll: §e" + MonumentCatalog.all().size() + " §fplans (§a" + loaded + " §fcustom)"
            ));
            sp.sendSystemMessage(Component.literal("§b[Grand Architect Plans] §f" + list));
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
    'Registers ExtendedMenuTypes and network stream codecs for Architect, Mason, and Supply Depot panels.',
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
    public static MenuType<SupplyDepotScreenHandler> SUPPLY_DEPOT_HANDLER;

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
        SUPPLY_DEPOT_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            GrandArchitectMod.id("supply_depot"),
            new ExtendedMenuType<>(
                SupplyDepotScreenHandler::new,
                StreamCodec.of((buf, pos) -> buf.writeBlockPos(pos), buf -> buf.readBlockPos())
            )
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
        String missingSummary,
        String availablePlans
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
                    buf.writeUtf(p.availablePlans, 16384);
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
                    buf.readUtf(256),
                    buf.readUtf(16384)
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
    'Server-validated C2S actions and live S2C sync payloads for Grand Architect & Mason panels.',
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

    public record ArchitectSyncS2C(ModScreenHandlers.ArchitectOpenPayload snapshot) implements CustomPacketPayload {
        public static final Type<ArchitectSyncS2C> TYPE = new Type<>(GrandArchitectMod.id("architect_sync"));
        public static final StreamCodec<RegistryFriendlyByteBuf, ArchitectSyncS2C> CODEC =
            StreamCodec.of(
                (buf, p) -> ModScreenHandlers.ArchitectOpenPayload.STREAM_CODEC.encode(buf, p.snapshot),
                buf -> new ArchitectSyncS2C(ModScreenHandlers.ArchitectOpenPayload.STREAM_CODEC.decode(buf))
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record MasonSyncS2C(ModScreenHandlers.MasonOpenPayload snapshot) implements CustomPacketPayload {
        public static final Type<MasonSyncS2C> TYPE = new Type<>(GrandArchitectMod.id("mason_sync"));
        public static final StreamCodec<RegistryFriendlyByteBuf, MasonSyncS2C> CODEC =
            StreamCodec.of(
                (buf, p) -> ModScreenHandlers.MasonOpenPayload.STREAM_CODEC.encode(buf, p.snapshot),
                buf -> new MasonSyncS2C(ModScreenHandlers.MasonOpenPayload.STREAM_CODEC.decode(buf))
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(ArchitectActionC2S.TYPE, ArchitectActionC2S.CODEC);
        PayloadTypeRegistry.serverboundPlay().register(MasonActionC2S.TYPE, MasonActionC2S.CODEC);
        PayloadTypeRegistry.clientboundPlay().register(ArchitectSyncS2C.TYPE, ArchitectSyncS2C.CODEC);
        PayloadTypeRegistry.clientboundPlay().register(MasonSyncS2C.TYPE, MasonSyncS2C.CODEC);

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
    'Holds active monument project dimension, origin, phase progress, crew IDs, and status.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class ProjectState {
    public record RepairOp(BlockPos worldPos, String blockId) {}

    public final BlockPos tablePos;
    public String dimension = "minecraft:overworld";
    public boolean creativeMode = false;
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
        this("minecraft:overworld", tablePos);
    }

    public ProjectState(String dimension, BlockPos tablePos) {
        this.dimension = dimension == null || dimension.isBlank() ? "minecraft:overworld" : dimension;
        this.tablePos = tablePos.immutable();
        this.origin = this.tablePos.offset(3, 0, 3);
    }
}
`,
  );

  add(
    `${javaBase}/SupplyDepotScanner.java`,
    'java',
    'common',
    'Scans loaded chunk block entities for Supply Depot chests and vanilla chests nearby to verify and consume phase blocks.',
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
        int minCx = (tablePos.getX() - r) >> 4;
        int maxCx = (tablePos.getX() + r) >> 4;
        int minCz = (tablePos.getZ() - r) >> 4;
        int maxCz = (tablePos.getZ() + r) >> 4;
        for (int cx = minCx; cx <= maxCx; cx++) {
            for (int cz = minCz; cz <= maxCz; cz++) {
                if (!level.hasChunk(cx, cz)) continue;
                for (Map.Entry<BlockPos, BlockEntity> entry : level.getChunk(cx, cz).getBlockEntities().entrySet()) {
                    BlockPos pos = entry.getKey();
                    if (Math.abs(pos.getX() - tablePos.getX()) > r) continue;
                    if (Math.abs(pos.getZ() - tablePos.getZ()) > r) continue;
                    if (Math.abs(pos.getY() - tablePos.getY()) > 6) continue;
                    if (entry.getValue() instanceof Container || level.getBlockState(pos).is(ModBlocks.SUPPLY_DEPOT)) {
                        out.add(pos.immutable());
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
        Block marker = vanillaBlock("yellow_terracotta");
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
        Block chain = vanillaBlock("iron_chain");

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
    'Runs phased monument construction, persistence, crew recruitment, worker movement & animations, and live GUI sync.',
    `package ${pkg};

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.ai.memory.MemoryModuleType;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.npc.villager.VillagerProfession;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.storage.LevelResource;
import net.minecraft.world.phys.AABB;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class ProjectScheduler {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Map<String, ProjectState> PROJECTS = new HashMap<>();
    private static final Set<UUID> PAUSED_MASONS = ConcurrentHashMap.newKeySet();
    private static final Map<UUID, Long> RETURN_ORDERS = new ConcurrentHashMap<>();

    private ProjectScheduler() {}

    private static String dimId(ServerLevel level) {
        return level.dimension().identifier().toString();
    }

    private static String key(String dim, BlockPos pos) {
        return dim + "@" + pos.getX() + "," + pos.getY() + "," + pos.getZ();
    }

    private static Path stateFile(MinecraftServer server) {
        return server.getWorldPath(LevelResource.ROOT).resolve("grandarchitect_projects.json");
    }

    public static void loadAll(MinecraftServer server) {
        PROJECTS.clear();
        PAUSED_MASONS.clear();
        RETURN_ORDERS.clear();
        Path file = stateFile(server);
        if (!Files.exists(file)) return;
        try {
            JsonObject root = JsonParser.parseString(Files.readString(file, StandardCharsets.UTF_8)).getAsJsonObject();
            if (root.has("pausedMasons")) {
                for (JsonElement el : root.getAsJsonArray("pausedMasons")) {
                    PAUSED_MASONS.add(UUID.fromString(el.getAsString()));
                }
            }
            if (root.has("projects")) {
                for (JsonElement el : root.getAsJsonArray("projects")) {
                    JsonObject o = el.getAsJsonObject();
                    String dim = o.has("dim") ? o.get("dim").getAsString() : "minecraft:overworld";
                    BlockPos tPos = new BlockPos(o.get("tx").getAsInt(), o.get("ty").getAsInt(), o.get("tz").getAsInt());
                    ProjectState s = new ProjectState(dim, tPos);
                    s.origin = new BlockPos(o.get("ox").getAsInt(), o.get("oy").getAsInt(), o.get("oz").getAsInt());
                    s.blueprintId = o.get("blueprintId").getAsString();
                    s.facing = o.has("facing") ? o.get("facing").getAsString() : "N";
                    s.phaseIndex = o.has("phaseIndex") ? o.get("phaseIndex").getAsInt() : 0;
                    s.opCursor = o.has("opCursor") ? o.get("opCursor").getAsInt() : 0;
                    s.status = o.has("status") ? o.get("status").getAsString() : "PLANNING";
                    s.sitePrepped = o.has("sitePrepped") && o.get("sitePrepped").getAsBoolean();
                    s.creativeMode = o.has("creativeMode") && o.get("creativeMode").getAsBoolean();
                    if (o.has("crew")) {
                        for (JsonElement c : o.getAsJsonArray("crew")) {
                            s.crew.add(UUID.fromString(c.getAsString()));
                        }
                    }
                    PROJECTS.put(key(dim, tPos), s);
                }
            }
        } catch (Exception ex) {
            GrandArchitectMod.LOGGER.warn("Could not load grandarchitect_projects.json: {}", ex.getMessage());
        }
    }

    public static void saveAndClear(MinecraftServer server) {
        try {
            JsonObject root = new JsonObject();
            JsonArray pausedArr = new JsonArray();
            for (UUID id : PAUSED_MASONS) pausedArr.add(id.toString());
            root.add("pausedMasons", pausedArr);
            JsonArray projArr = new JsonArray();
            for (ProjectState s : PROJECTS.values()) {
                JsonObject o = new JsonObject();
                o.addProperty("dim", s.dimension);
                o.addProperty("tx", s.tablePos.getX());
                o.addProperty("ty", s.tablePos.getY());
                o.addProperty("tz", s.tablePos.getZ());
                o.addProperty("ox", s.origin.getX());
                o.addProperty("oy", s.origin.getY());
                o.addProperty("oz", s.origin.getZ());
                o.addProperty("blueprintId", s.blueprintId);
                o.addProperty("facing", s.facing);
                o.addProperty("phaseIndex", s.phaseIndex);
                o.addProperty("opCursor", s.opCursor);
                o.addProperty("status", s.status);
                o.addProperty("sitePrepped", s.sitePrepped);
                o.addProperty("creativeMode", s.creativeMode);
                JsonArray crewArr = new JsonArray();
                for (UUID id : s.crew) crewArr.add(id.toString());
                o.add("crew", crewArr);
                projArr.add(o);
            }
            root.add("projects", projArr);
            Path file = stateFile(server);
            Files.createDirectories(file.getParent());
            Files.writeString(file, GSON.toJson(root), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            GrandArchitectMod.LOGGER.warn("Could not save grandarchitect_projects.json: {}", ex.getMessage());
        }
        PROJECTS.clear();
        PAUSED_MASONS.clear();
        RETURN_ORDERS.clear();
    }

    public static void removeProject(ServerLevel level, BlockPos tablePos) {
        ProjectState removed = PROJECTS.remove(key(dimId(level), tablePos));
        if (removed != null) {
            SitePropsManager.cleanupProps(level, removed);
            for (UUID masonId : removed.crew) {
                if (level.getEntity(masonId) instanceof Villager v && v.isAlive()) {
                    v.getNavigation().stop();
                    stopWorker(v);
                }
            }
        }
    }

    public static Collection<BlockPos> activeTables(ServerLevel level) {
        String dim = dimId(level);
        List<BlockPos> out = new ArrayList<>();
        for (ProjectState s : PROJECTS.values()) {
            if (dim.equals(s.dimension) && (!level.isLoaded(s.tablePos) || level.getBlockState(s.tablePos).is(ModBlocks.DRAFTING_TABLE))) {
                out.add(s.tablePos);
            }
        }
        return out;
    }

    public static ProjectState getOrCreate(ServerLevel level, BlockPos tablePos) {
        String dim = dimId(level);
        return PROJECTS.computeIfAbsent(key(dim, tablePos), k -> new ProjectState(dim, tablePos));
    }

    public static BlockPos nearestTable(ServerLevel level, BlockPos from, int radius) {
        String dim = dimId(level);
        BlockPos best = null;
        double bestDist = radius * (double) radius;
        for (ProjectState s : PROJECTS.values()) {
            if (!dim.equals(s.dimension)) continue;
            if (level.isLoaded(s.tablePos) && !level.getBlockState(s.tablePos).is(ModBlocks.DRAFTING_TABLE)) continue;
            double d = s.tablePos.distSqr(from);
            if (d <= bestDist) {
                bestDist = d;
                best = s.tablePos;
            }
        }
        if (best != null) return best;

        for (int dx = -radius; dx <= radius; dx += 2) {
            for (int dz = -radius; dz <= radius; dz += 2) {
                for (int dy = -6; dy <= 6; dy++) {
                    BlockPos p = from.offset(dx, dy, dz);
                    if (level.isLoaded(p) && level.getBlockState(p).is(ModBlocks.DRAFTING_TABLE)) {
                        double d = p.distSqr(from);
                        if (d < bestDist) {
                            bestDist = d;
                            best = p.immutable();
                        }
                    }
                }
            }
        }
        return best;
    }

    private static String serializePlans() {
        StringBuilder sb = new StringBuilder();
        for (MonumentBlueprint bp : MonumentCatalog.all()) {
            if (!sb.isEmpty()) sb.append('\\n');
            sb.append(bp.id).append('|')
                .append(bp.name.replace('|', '/')).append('|')
                .append(bp.category).append('|')
                .append(bp.width).append('x').append(bp.length).append('x').append(bp.height).append('|')
                .append(bp.totalBlocks());
        }
        return sb.toString();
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
            report.missingSummary(),
            serializePlans()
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
                phaseNum = Math.min(4, state.phaseIndex + 1);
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

        boolean switchingPlan = pkt.blueprintId() != null && !pkt.blueprintId().isBlank() && !pkt.blueprintId().equals(state.blueprintId);
        if ("select_plan".equals(pkt.action()) || switchingPlan) {
            if ("BUILDING".equals(state.status) && switchingPlan) {
                player.sendOverlayMessage(Component.literal("§ePause or Reset Plan before switching buildings."));
                GrandArchitectMod.syncArchitectPanel(player, level, state.tablePos);
                return;
            }
            if (switchingPlan) {
                SitePropsManager.cleanupProps(level, state);
                state.repairQueue.clear();
                state.blueprintId = pkt.blueprintId();
                state.phaseIndex = 0;
                state.opCursor = 0;
                state.sitePrepped = false;
                state.status = "PLANNING";
            }
            if (!"BUILDING".equals(state.status)) {
                state.origin = new BlockPos(pkt.originX(), pkt.originY(), pkt.originZ());
                state.facing = pkt.facing();
            }
        } else if (!"BUILDING".equals(state.status)) {
            state.origin = new BlockPos(pkt.originX(), pkt.originY(), pkt.originZ());
            state.facing = pkt.facing();
        }

        MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);

        switch (pkt.action()) {
            case "select_plan" -> {
                if (bp != null) {
                    player.sendOverlayMessage(Component.literal(
                        "§bSelected Plan: §e" + bp.name + " §7(" + bp.width + "x" + bp.length + "x" + bp.height + ", Dir " + state.facing + ")"
                    ));
                }
            }
            case "check_site" -> {
                if (bp != null) drawBoundsParticles(level, bp, state);
                player.sendOverlayMessage(Component.literal("§bSite Preview: §e" + (bp != null ? bp.name : state.blueprintId) + " §foutlined at origin."));
            }
            case "scan_chests" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    SupplyDepotScanner.ScanReport report = SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
                    player.sendOverlayMessage(Component.literal("§bSupply Scan: §e" + report.readyPct() + "% §fready across §b" + report.depotCount() + " §fcontainer(s)."));
                }
            }
            case "recruit" -> {
                if (state.crew.size() >= GrandArchitectMod.MAX_CREW_SIZE) {
                    player.sendOverlayMessage(Component.literal("§eCrew cap reached (" + GrandArchitectMod.MAX_CREW_SIZE + ")."));
                } else {
                    AABB box = new AABB(state.tablePos).inflate(32);
                    List<Villager> candidates = level.getEntitiesOfClass(
                        Villager.class,
                        box,
                        v -> !v.isBaby() && v.getVillagerData().profession().is(VillagerProfession.NONE)
                    );
                    if (!candidates.isEmpty()) {
                        Villager recruit = candidates.getFirst();
                        recruit.setVillagerData(recruit.getVillagerData().withProfession(
                            BuiltInRegistries.VILLAGER_PROFESSION.wrapAsHolder(ModProfessions.ARCHITECT_MASON)
                        ));
                        if (!state.crew.contains(recruit.getUUID())) {
                            state.crew.add(recruit.getUUID());
                        }
                        player.sendOverlayMessage(Component.literal("§aRecruited Mason §f(" + state.crew.size() + "/" + GrandArchitectMod.MAX_CREW_SIZE + ")"));
                    } else if (player.isCreative()) {
                        Villager spawned = EntityTypes.VILLAGER.create(level, EntitySpawnReason.COMMAND);
                        if (spawned != null) {
                            BlockPos spPos = state.tablePos.offset(1, 0, 1);
                            spawned.snapTo(spPos.getX() + 0.5, spPos.getY(), spPos.getZ() + 0.5, 0.0F, 0.0F);
                            spawned.finalizeSpawn(level, level.getCurrentDifficultyAt(spPos), EntitySpawnReason.COMMAND, null);
                            spawned.setVillagerData(spawned.getVillagerData().withProfession(
                                BuiltInRegistries.VILLAGER_PROFESSION.wrapAsHolder(ModProfessions.ARCHITECT_MASON)
                            ));
                            level.addFreshEntity(spawned);
                            state.crew.add(spawned.getUUID());
                            player.sendOverlayMessage(Component.literal("§aSummoned & Recruited Mason §f(" + state.crew.size() + "/" + GrandArchitectMod.MAX_CREW_SIZE + ")"));
                        }
                    } else {
                        player.sendOverlayMessage(Component.literal("§eNo unemployed adult villager within 32 blocks."));
                    }
                }
            }
            case "dismiss" -> {
                for (UUID masonId : state.crew) {
                    PAUSED_MASONS.remove(masonId);
                    RETURN_ORDERS.remove(masonId);
                    if (level.getEntity(masonId) instanceof Villager mason && mason.isAlive()) {
                        mason.getNavigation().stop();
                        stopWorker(mason);
                        VillagerProfession noneProf = BuiltInRegistries.VILLAGER_PROFESSION.getValue(Identifier.fromNamespaceAndPath("minecraft", "none"));
                        if (noneProf != null) {
                            mason.setVillagerData(mason.getVillagerData().withProfession(
                                BuiltInRegistries.VILLAGER_PROFESSION.wrapAsHolder(noneProf)
                            ));
                        }
                    }
                }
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
                    player.sendOverlayMessage(Component.literal("§bShopping list printed to chat for §e" + phase.label));
                }
            }
            case "start_phase" -> {
                if (bp == null) break;
                if (state.phaseIndex >= bp.phases.size()) {
                    state.phaseIndex = 0;
                    state.opCursor = 0;
                }
                BlueprintPhase phase = bp.phases.get(state.phaseIndex);
                SupplyDepotScanner.ScanReport report = SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
                state.creativeMode = player.isCreative();
                if (!state.creativeMode && !report.ready()) {
                    state.status = "WAITING_MATERIALS";
                    player.sendOverlayMessage(Component.literal("§cMissing supplies for Phase " + (state.phaseIndex + 1) + ": §f" + report.missingSummary()));
                } else {
                    if (!state.sitePrepped) SitePrepEngine.prepareSite(level, bp, state);
                    SitePropsManager.placeAnchorFlags(level, bp, state);
                    if (state.phaseIndex < 3) SitePropsManager.placeConstructionProps(level, bp, state);
                    state.status = "BUILDING";
                    tickWorkerActivity(level, level.getGameTime());
                    player.sendOverlayMessage(Component.literal("§aBuilding " + bp.name + " — Phase " + (state.phaseIndex + 1) + ": §f" + phase.label));
                }
            }
            case "pause" -> {
                state.status = "PAUSED";
                tickWorkerActivity(level, level.getGameTime());
                player.sendOverlayMessage(Component.literal("§eProject paused cleanly."));
            }
            case "resume" -> {
                if ("PAUSED".equals(state.status) || "WAITING_MATERIALS".equals(state.status)) {
                    state.status = "BUILDING";
                    tickWorkerActivity(level, level.getGameTime());
                    player.sendOverlayMessage(Component.literal("§aProject resumed at Phase " + (state.phaseIndex + 1) + "."));
                }
            }
            case "repair" -> {
                if (bp != null && GrandArchitectMod.ENABLE_PHASE_REPAIR) {
                    int queued = queueDamagedBlocks(level, bp, state);
                    if (queued > 0) {
                        state.status = "BUILDING";
                        tickWorkerActivity(level, level.getGameTime());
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
                tickWorkerActivity(level, level.getGameTime());
                player.sendOverlayMessage(Component.literal("§cProject reset to Planning."));
            }
            case "reload_custom" -> {
                int count = CustomBlueprintLoader.reloadAll();
                player.sendOverlayMessage(Component.literal("§bReloaded §e" + count + " §fcustom blueprint(s) — §b" + MonumentCatalog.all().size() + " §ftotal."));
            }
        }
        GrandArchitectMod.syncArchitectPanel(player, level, state.tablePos);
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

    public static void handleCommandControl(ServerLevel level, ServerPlayer player, String action, String arg) {
        if ("select".equals(action)) {
            BlockPos table = nearestTable(level, player.blockPosition(), 64);
            if (table == null) {
                player.sendSystemMessage(Component.literal("§eNo Drafting Table within 64 blocks."));
                return;
            }
            ProjectState state = getOrCreate(level, table);
            String fullId = arg.contains(":") ? arg : GrandArchitectMod.MOD_ID + ":" + arg;
            MonumentBlueprint found = null;
            for (MonumentBlueprint bp : MonumentCatalog.all()) {
                if (bp.id.equals(fullId) || bp.id.endsWith(":" + arg)) {
                    found = bp;
                    break;
                }
            }
            if (found == null) {
                player.sendSystemMessage(Component.literal("§cUnknown blueprint '" + arg + "'. Run /architect list."));
                return;
            }
            SitePropsManager.cleanupProps(level, state);
            state.repairQueue.clear();
            state.blueprintId = found.id;
            state.phaseIndex = 0;
            state.opCursor = 0;
            state.sitePrepped = false;
            state.status = "PLANNING";
            player.sendSystemMessage(Component.literal("§aSelected blueprint §e" + found.name + " §7(" + found.id + ")"));
            GrandArchitectMod.syncOpenScreensForTable(level, table);
            return;
        }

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
            case "start" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    state.creativeMode = player.isCreative();
                    SupplyDepotScanner.ScanReport report = SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
                    if (!state.creativeMode && !report.ready()) {
                        state.status = "WAITING_MATERIALS";
                        player.sendSystemMessage(Component.literal("§cMissing supplies: " + report.missingSummary()));
                    } else {
                        if (!state.sitePrepped) SitePrepEngine.prepareSite(level, bp, state);
                        SitePropsManager.placeAnchorFlags(level, bp, state);
                        if (state.phaseIndex < 3) SitePropsManager.placeConstructionProps(level, bp, state);
                        state.status = "BUILDING";
                        tickWorkerActivity(level, level.getGameTime());
                        player.sendSystemMessage(Component.literal("§aStarted building §e" + bp.name + " §fPhase " + (state.phaseIndex + 1)));
                    }
                }
            }
            case "shopping" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    player.sendSystemMessage(Component.literal(ShoppingListFormatter.summarizePhase(phase)));
                }
            }
            case "pause" -> {
                state.status = "PAUSED";
                tickWorkerActivity(level, level.getGameTime());
                player.sendSystemMessage(Component.literal("§eProject paused."));
            }
            case "resume" -> {
                state.status = "BUILDING";
                tickWorkerActivity(level, level.getGameTime());
                player.sendSystemMessage(Component.literal("§aProject resumed."));
            }
            case "repair" -> {
                int q = bp == null ? 0 : queueDamagedBlocks(level, bp, state);
                if (q > 0) state.status = "BUILDING";
                tickWorkerActivity(level, level.getGameTime());
                player.sendSystemMessage(Component.literal("§bRepair queued: §e" + q + " §fblock(s)."));
            }
        }
        GrandArchitectMod.syncOpenScreensForTable(level, table);
    }

    public static void handleMasonAction(ServerLevel level, ServerPlayer player, ModPayloads.MasonActionC2S pkt) {
        Entity entity = level.getEntity(pkt.entityId());
        if (!(entity instanceof Villager mason)) return;
        switch (pkt.action()) {
            case "toggle_pause" -> {
                UUID id = mason.getUUID();
                if (PAUSED_MASONS.contains(id)) {
                    PAUSED_MASONS.remove(id);
                    tickWorkerActivity(level, level.getGameTime());
                    player.sendOverlayMessage(Component.literal("§a" + mason.getName().getString() + " §fresumed work."));
                } else {
                    PAUSED_MASONS.add(id);
                    RETURN_ORDERS.remove(id);
                    mason.getNavigation().stop();
                    stopWorker(mason);
                    player.sendOverlayMessage(Component.literal("§e" + mason.getName().getString() + " §fpaused work."));
                }
            }
            case "return_table" -> {
                BlockPos table = nearestTable(level, mason.blockPosition(), 48);
                if (table != null) {
                    RETURN_ORDERS.put(mason.getUUID(), level.getGameTime() + 120L);
                    mason.getBrain().eraseMemory(MemoryModuleType.WALK_TARGET);
                    mason.getBrain().eraseMemory(MemoryModuleType.LOOK_TARGET);
                    mason.getNavigation().moveTo(table.getX() + 0.5, table.getY(), table.getZ() + 0.5, 0.72);
                    mason.getLookControl().setLookAt(table.getX() + 0.5, table.getY() + 0.6, table.getZ() + 0.5);
                    player.sendOverlayMessage(Component.literal("§bMason returning to Drafting Table."));
                } else {
                    player.sendOverlayMessage(Component.literal("§eNo Drafting Table found within 48 blocks."));
                }
            }
        }
        GrandArchitectMod.syncMasonPanel(player, mason);
    }

    private static void stopWorker(Villager villager) {
        if (villager instanceof ArchitectWorkerAccess access && access.ga$isWorking()) {
            access.ga$setWorking(false);
        }
        if (!villager.getMainHandItem().isEmpty()) {
            villager.setItemInHand(InteractionHand.MAIN_HAND, ItemStack.EMPTY);
        }
    }

    private static ItemStack vanillaTool(String path) {
        Item item = BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
        return new ItemStack(item);
    }

    private static SoundEvent masonWorkSound() {
        return BuiltInRegistries.SOUND_EVENT.getValue(Identifier.fromNamespaceAndPath("minecraft", "entity.villager.work_mason"));
    }

    private static BlockPos resolveSectorTarget(MonumentBlueprint bp, ProjectState state, int sectorIdx) {
        if (bp == null || state.phaseIndex >= bp.phases.size()) return state.origin;
        if (!state.repairQueue.isEmpty()) {
            return state.repairQueue.getFirst().worldPos();
        }
        BlueprintPhase phase = bp.phases.get(state.phaseIndex);
        if (phase.ops.isEmpty()) return state.origin;
        int start = Math.min(state.opCursor, phase.ops.size() - 1);
        int limit = Math.min(phase.ops.size(), start + 80);
        for (int i = start; i < limit; i++) {
            BlueprintPhase.BlockOp op = phase.ops.get(i);
            if (op.sector() == sectorIdx) {
                return bp.toWorldPos(state.origin, op.x(), op.y(), op.z(), state.facing);
            }
        }
        BlueprintPhase.BlockOp fallback = phase.ops.get(start);
        return bp.toWorldPos(state.origin, fallback.x(), fallback.y(), fallback.z(), state.facing);
    }

    private static void driveWorker(
        ServerLevel level,
        Villager v,
        BlockPos rawTarget,
        ItemStack heldTool,
        long now,
        int indexOffset,
        boolean emitBuildSound
    ) {
        v.getBrain().eraseMemory(MemoryModuleType.WALK_TARGET);
        v.getBrain().eraseMemory(MemoryModuleType.LOOK_TARGET);
        v.setItemInHand(InteractionHand.MAIN_HAND, heldTool);

        double tx = rawTarget.getX() + 0.5;
        double ty = Math.min(rawTarget.getY(), v.getBlockY() + 2);
        double tz = rawTarget.getZ() + 0.5;
        double distSq = v.distanceToSqr(tx, v.getY(), tz);
        boolean arrived = distSq <= 9.0 || (distSq <= 20.25 && v.getNavigation().isDone());

        if (!arrived) {
            if (v instanceof ArchitectWorkerAccess access) {
                access.ga$setWorking(false);
            }
            if (v.getNavigation().isDone() || (now + indexOffset * 3L) % 12L == 0L) {
                v.getNavigation().moveTo(tx, ty, tz, 0.72);
            }
            v.getLookControl().setLookAt(tx, rawTarget.getY() + 0.5, tz);
        } else {
            v.getNavigation().stop();
            v.getLookControl().setLookAt(tx, rawTarget.getY() + 0.5, tz);
            if (v instanceof ArchitectWorkerAccess access) {
                access.ga$setWorking(true);
            }
            long phaseTick = (now / 4L) + v.getId();
            if (phaseTick % 2L == 0L) {
                v.swing(InteractionHand.MAIN_HAND);
                if (GrandArchitectMod.ENABLE_PHASE_PARTICLES) {
                    double px = (v.getX() + tx) * 0.5;
                    double py = v.getY() + 1.05;
                    double pz = (v.getZ() + tz) * 0.5;
                    level.sendParticles(ParticleTypes.HAPPY_VILLAGER, px, py, pz, 2, 0.18, 0.18, 0.18, 0.02);
                }
            }
            if (emitBuildSound && phaseTick % 6L == 0L) {
                level.playSound(
                    null,
                    v.blockPosition(),
                    masonWorkSound(),
                    SoundSource.NEUTRAL,
                    0.25F,
                    0.95F + level.getRandom().nextFloat() * 0.15F
                );
            }
        }
    }

    public static void tickWorkerActivity(ServerLevel level, long now) {
        String dim = dimId(level);
        Set<UUID> workingUuids = new HashSet<>();

        for (ProjectState state : PROJECTS.values()) {
            if (!dim.equals(state.dimension) || !level.isLoaded(state.tablePos)) continue;
            boolean building = "BUILDING".equals(state.status);
            MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);

            for (int idx = 0; idx < state.crew.size(); idx++) {
                UUID masonId = state.crew.get(idx);
                if (!(level.getEntity(masonId) instanceof Villager mason) || !mason.isAlive()) continue;
                if (!building || PAUSED_MASONS.contains(masonId)) {
                    if (!workingUuids.contains(masonId)) {
                        stopWorker(mason);
                    }
                    continue;
                }
                workingUuids.add(masonId);
                BlockPos target = resolveSectorTarget(bp, state, idx % 4);
                driveWorker(level, mason, target, vanillaTool("iron_pickaxe"), now, idx, true);
            }

            List<Villager> architects = level.getEntitiesOfClass(
                Villager.class,
                new AABB(state.tablePos).inflate(32),
                v -> v.isAlive() && v.getVillagerData().profession().is(ModProfessions.ARCHITECT_KEY)
            );
            for (int i = 0; i < architects.size(); i++) {
                Villager arch = architects.get(i);
                if (!building) {
                    if (!workingUuids.contains(arch.getUUID())) {
                        stopWorker(arch);
                    }
                    continue;
                }
                workingUuids.add(arch.getUUID());
                BlockPos inspectPos = (now / 60L + i) % 2L == 0L ? state.tablePos : state.origin;
                driveWorker(level, arch, inspectPos, new ItemStack(ModBlocks.BLUEPRINT_SCROLL), now, i + 7, false);
            }
        }

        Iterator<Map.Entry<UUID, Long>> retIt = RETURN_ORDERS.entrySet().iterator();
        while (retIt.hasNext()) {
            Map.Entry<UUID, Long> entry = retIt.next();
            if (now > entry.getValue()) {
                retIt.remove();
                continue;
            }
            Entity e = level.getEntity(entry.getKey());
            if (!(e instanceof Villager v) || !v.isAlive()) {
                retIt.remove();
                continue;
            }
            if (workingUuids.contains(v.getUUID())) continue;
            BlockPos table = nearestTable(level, v.blockPosition(), 48);
            if (table == null) {
                retIt.remove();
                continue;
            }
            double distSq = v.distanceToSqr(table.getX() + 0.5, table.getY(), table.getZ() + 0.5);
            if (distSq <= 4.0) {
                v.getNavigation().stop();
                v.getLookControl().setLookAt(table.getX() + 0.5, table.getY() + 0.6, table.getZ() + 0.5);
                retIt.remove();
            } else {
                v.getBrain().eraseMemory(MemoryModuleType.WALK_TARGET);
                if (v.getNavigation().isDone() || now % 12L == 0L) {
                    v.getNavigation().moveTo(table.getX() + 0.5, table.getY(), table.getZ() + 0.5, 0.72);
                }
                v.getLookControl().setLookAt(table.getX() + 0.5, table.getY() + 0.6, table.getZ() + 0.5);
            }
        }
    }

    public static void tickLevel(ServerLevel level, long tick) {
        if (tick % 10 != 0) return;
        String dim = dimId(level);
        for (ProjectState state : PROJECTS.values()) {
            if (!dim.equals(state.dimension)) continue;
            if (!"BUILDING".equals(state.status)) continue;
            if (!level.isLoaded(state.tablePos)) continue;
            if (!state.crew.isEmpty()) {
                boolean anyActive = false;
                for (UUID masonId : state.crew) {
                    if (!PAUSED_MASONS.contains(masonId)) {
                        anyActive = true;
                        break;
                    }
                }
                if (!anyActive) continue;
            }
            MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
            if (bp == null) continue;
            if (state.phaseIndex >= bp.phases.size()) {
                state.status = "COMPLETE";
                GrandArchitectMod.syncOpenScreensForTable(level, state.tablePos);
                continue;
            }
            BlueprintPhase phase = bp.phases.get(state.phaseIndex);
            int placed = 0;
            while (placed < GrandArchitectMod.BLOCKS_PER_TICK && !state.repairQueue.isEmpty()) {
                ProjectState.RepairOp rop = state.repairQueue.getFirst();
                if (!level.isLoaded(rop.worldPos())) break;
                Identifier bid = Identifier.tryParse(rop.blockId());
                if (bid != null && BuiltInRegistries.BLOCK.containsKey(bid)) {
                    if (!state.creativeMode && !SupplyDepotScanner.consumeOne(level, state.tablePos, rop.blockId())) {
                        state.status = "WAITING_MATERIALS";
                        break;
                    }
                    Block block = BuiltInRegistries.BLOCK.getValue(bid);
                    level.setBlock(rop.worldPos(), block.defaultBlockState(), 3);
                    if (GrandArchitectMod.ENABLE_PHASE_PARTICLES) {
                        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, rop.worldPos().getX() + 0.5, rop.worldPos().getY() + 0.8, rop.worldPos().getZ() + 0.5, 1, 0.2, 0.2, 0.2, 0.01);
                    }
                }
                state.repairQueue.removeFirst();
                placed++;
            }
            if (!"BUILDING".equals(state.status)) {
                GrandArchitectMod.syncOpenScreensForTable(level, state.tablePos);
                continue;
            }
            while (placed < GrandArchitectMod.BLOCKS_PER_TICK && state.opCursor < phase.ops.size()) {
                BlueprintPhase.BlockOp op = phase.ops.get(state.opCursor);
                BlockPos target = bp.toWorldPos(state.origin, op.x(), op.y(), op.z(), state.facing);
                if (!level.isLoaded(target)) break;
                Identifier bid = Identifier.tryParse(op.blockId());
                if (bid != null && BuiltInRegistries.BLOCK.containsKey(bid)) {
                    if (!state.creativeMode && !SupplyDepotScanner.consumeOne(level, state.tablePos, op.blockId())) {
                        state.status = "WAITING_MATERIALS";
                        break;
                    }
                    Block block = BuiltInRegistries.BLOCK.getValue(bid);
                    level.setBlock(target, block.defaultBlockState(), 3);
                    if (GrandArchitectMod.ENABLE_PHASE_PARTICLES) {
                        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, target.getX() + 0.5, target.getY() + 0.8, target.getZ() + 0.5, 1, 0.2, 0.2, 0.2, 0.01);
                    }
                }
                state.opCursor++;
                placed++;
            }
            if ("BUILDING".equals(state.status) && state.opCursor >= phase.ops.size() && state.repairQueue.isEmpty()) {
                state.phaseIndex++;
                state.opCursor = 0;
                if (state.phaseIndex >= bp.phases.size()) {
                    SitePropsManager.cleanupProps(level, state);
                    state.status = "COMPLETE";
                } else {
                    BlueprintPhase nextPhase = bp.phases.get(state.phaseIndex);
                    boolean nextReady = state.creativeMode || SupplyDepotScanner.evaluatePhase(level, state.tablePos, nextPhase).ready();
                    if (nextReady) {
                        if (state.phaseIndex < 3) SitePropsManager.placeConstructionProps(level, bp, state);
                        state.status = "BUILDING";
                    } else {
                        state.status = "WAITING_MATERIALS";
                    }
                }
            }
            GrandArchitectMod.syncOpenScreensForTable(level, state.tablePos);
        }
    }

    private static void drawBoundsParticles(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        for (int x = 0; x < bp.width; x += 2) {
            BlockPos a = bp.toWorldPos(state.origin, x, 0, 0, state.facing);
            BlockPos b = bp.toWorldPos(state.origin, x, 0, bp.length - 1, state.facing);
            level.sendParticles(ParticleTypes.END_ROD, a.getX() + 0.5, a.getY() + 0.5, a.getZ() + 0.5, 1, 0, 0, 0, 0);
            level.sendParticles(ParticleTypes.END_ROD, b.getX() + 0.5, b.getY() + 0.5, b.getZ() + 0.5, 1, 0, 0, 0, 0);
        }
        for (int z = 0; z < bp.length; z += 2) {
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
    'Brigadier commands: /architect list, select, start, reload, prep, shopping, pause, resume, repair.',
    `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.StringArgumentType;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;

public final class GrandArchitectCommand {
    private GrandArchitectCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("architect")
            .then(Commands.literal("list").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bGrand Architect Catalog (§e" + MonumentCatalog.all().size() + "§b):"
                ), false);
                for (MonumentBlueprint bp : MonumentCatalog.all()) {
                    ctx.getSource().sendSuccess(() -> Component.literal(
                        " §e" + bp.id + " §7- " + bp.name + " [" + bp.width + "x" + bp.length + "x" + bp.height + "]"
                    ), false);
                }
                return MonumentCatalog.all().size();
            }))
            .then(Commands.literal("select")
                .then(Commands.argument("plan", StringArgumentType.word()).executes(ctx -> {
                    if (ctx.getSource().getPlayer() != null) {
                        ProjectScheduler.handleCommandControl(
                            ctx.getSource().getLevel(),
                            ctx.getSource().getPlayer(),
                            "select",
                            StringArgumentType.getString(ctx, "plan")
                        );
                    }
                    return 1;
                }))
            )
            .then(Commands.literal("start").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "start", "");
                }
                return 1;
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
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "prep", "");
                }
                return 1;
            }))
            .then(Commands.literal("shopping").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "shopping", "");
                }
                return 1;
            }))
            .then(Commands.literal("pause").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "pause", "");
                }
                return 1;
            }))
            .then(Commands.literal("resume").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "resume", "");
                }
                return 1;
            }))
            .then(Commands.literal("repair").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "repair", "");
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
    public ModScreenHandlers.ArchitectOpenPayload snapshot;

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
    'Tabbed Draftsman Parchment & Brass Command Panel with scrollable building selector and cursor-preserving live sync.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.util.FormattedCharSequence;
import net.minecraft.world.entity.player.Inventory;
import java.util.ArrayList;
import java.util.List;

public final class ArchitectCommandScreen extends AbstractContainerScreen<ArchitectCommandScreenHandler> {
    public record PlanEntry(String id, String name, String category, String dims, int blocks) {}

    private static final String[] DIRS = { "N", "E", "S", "W" };
    private static final int VISIBLE_PLANS = 4;

    private int activeTab = 0;
    private String selectedBlueprintId = "${modId}:stone_keep";
    private int dirIndex = 0;
    private int listScroll = 0;
    private EditBox xBox, yBox, zBox;
    private boolean initializedFromSnapshot = false;

    public ArchitectCommandScreen(ArchitectCommandScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, Component.empty(), 264, 234);
    }

    private List<PlanEntry> resolvePlans() {
        List<PlanEntry> plans = new ArrayList<>();
        String raw = this.menu.snapshot.availablePlans();
        if (raw != null && !raw.isBlank()) {
            for (String line : raw.split("\\n")) {
                String[] parts = line.split("\\\\|");
                if (parts.length >= 5) {
                    plans.add(new PlanEntry(parts[0], parts[1], parts[2], parts[3], parseIntSafe(parts[4], 0)));
                }
            }
        }
        if (plans.isEmpty()) {
            for (MonumentBlueprint bp : MonumentCatalog.all()) {
                plans.add(new PlanEntry(bp.id, bp.name, bp.category, bp.width + "x" + bp.length + "x" + bp.height, bp.totalBlocks()));
            }
        }
        return plans;
    }

    public void applySync(ModScreenHandlers.ArchitectOpenPayload payload) {
        String prevPlans = this.menu.snapshot.availablePlans();
        String prevSelected = this.selectedBlueprintId;
        String prevDir = DIRS[this.dirIndex];
        this.menu.snapshot = payload;
        this.selectedBlueprintId = payload.blueprintId();
        for (int i = 0; i < DIRS.length; i++) {
            if (DIRS[i].equals(payload.facing())) {
                this.dirIndex = i;
                break;
            }
        }
        boolean editingCoords = (xBox != null && xBox.isFocused())
            || (yBox != null && yBox.isFocused())
            || (zBox != null && zBox.isFocused());
        if (xBox != null && !xBox.isFocused()) xBox.setValue(String.valueOf(payload.originX()));
        if (yBox != null && !yBox.isFocused()) yBox.setValue(String.valueOf(payload.originY()));
        if (zBox != null && !zBox.isFocused()) zBox.setValue(String.valueOf(payload.originZ()));
        boolean uiNeedsRebuild = !payload.availablePlans().equals(prevPlans)
            || !this.selectedBlueprintId.equals(prevSelected)
            || !DIRS[this.dirIndex].equals(prevDir);
        if (activeTab == 0 && uiNeedsRebuild && !editingCoords) {
            this.rebuildWidgets();
        }
    }

    @Override
    protected void init() {
        super.init();
        this.titleLabelY = -9999;
        this.inventoryLabelY = -9999;

        ModScreenHandlers.ArchitectOpenPayload s = this.menu.snapshot;
        if (!initializedFromSnapshot) {
            selectedBlueprintId = s.blueprintId();
            for (int i = 0; i < DIRS.length; i++) {
                if (DIRS[i].equals(s.facing())) {
                    dirIndex = i;
                    break;
                }
            }
            initializedFromSnapshot = true;
        }

        int x = this.leftPos;
        int y = this.topPos;

        // Top tab bar (Projects, Phases, Crew, Codex)
        String[] tabs = { "Projects", "Phases", "Crew", "Codex" };
        for (int i = 0; i < tabs.length; i++) {
            final int tabIdx = i;
            String label = (i == activeTab) ? "[" + tabs[i] + "]" : tabs[i];
            this.addRenderableWidget(Button.builder(Component.literal(label), b -> {
                if (tabIdx == 3 && this.minecraft != null) {
                    this.minecraft.gui.setScreen(new ArchitectCodexScreen());
                    return;
                }
                activeTab = tabIdx;
                this.rebuildWidgets();
            }).bounds(x + 8 + i * 63, y + 24, 59, 16).build());
        }

        String oldX = xBox != null ? xBox.getValue() : String.valueOf(s.originX());
        String oldY = yBox != null ? yBox.getValue() : String.valueOf(s.originY());
        String oldZ = zBox != null ? zBox.getValue() : String.valueOf(s.originZ());

        xBox = new EditBox(this.font, x + 20, y + 134, 46, 16, Component.literal("X"));
        yBox = new EditBox(this.font, x + 80, y + 134, 34, 16, Component.literal("Y"));
        zBox = new EditBox(this.font, x + 128, y + 134, 46, 16, Component.literal("Z"));
        xBox.setMaxLength(8);
        yBox.setMaxLength(8);
        zBox.setMaxLength(8);
        xBox.setValue(oldX);
        yBox.setValue(oldY);
        zBox.setValue(oldZ);

        if (activeTab == 0) {
            List<PlanEntry> plans = resolvePlans();
            int maxScroll = Math.max(0, plans.size() - VISIBLE_PLANS);
            if (listScroll > maxScroll) listScroll = maxScroll;
            if (listScroll < 0) listScroll = 0;

            Button upBtn = this.addRenderableWidget(Button.builder(Component.literal("^"), b -> {
                if (listScroll > 0) {
                    listScroll--;
                    this.rebuildWidgets();
                }
            }).bounds(x + 220, y + 44, 16, 14).build());
            upBtn.active = listScroll > 0;

            Button downBtn = this.addRenderableWidget(Button.builder(Component.literal("v"), b -> {
                if (listScroll < maxScroll) {
                    listScroll++;
                    this.rebuildWidgets();
                }
            }).bounds(x + 238, y + 44, 16, 14).build());
            downBtn.active = listScroll < maxScroll;

            for (int row = 0; row < VISIBLE_PLANS; row++) {
                int idx = listScroll + row;
                if (idx >= plans.size()) break;
                PlanEntry entry = plans.get(idx);
                boolean isSelected = entry.id().equals(selectedBlueprintId);
                String cat = capitalize(entry.category());
                String rowText = (isSelected ? "> " : "  ") + entry.name() + " [" + cat + " " + entry.dims() + "]";
                String trimmed = this.font.plainSubstrByWidth(rowText, 236);
                this.addRenderableWidget(Button.builder(Component.literal(trimmed), b -> {
                    selectedBlueprintId = entry.id();
                    send("select_plan");
                    this.rebuildWidgets();
                }).bounds(x + 8, y + 60 + row * 18, 248, 16).build());
            }

            this.addRenderableWidget(xBox);
            this.addRenderableWidget(yBox);
            this.addRenderableWidget(zBox);

            this.addRenderableWidget(Button.builder(Component.literal("Here"), b -> {
                if (this.minecraft != null && this.minecraft.player != null) {
                    BlockPos p = this.minecraft.player.blockPosition();
                    xBox.setValue(String.valueOf(p.getX()));
                    yBox.setValue(String.valueOf(p.getY()));
                    zBox.setValue(String.valueOf(p.getZ()));
                    send("select_plan");
                }
            }).bounds(x + 178, y + 134, 34, 16).build());

            this.addRenderableWidget(Button.builder(Component.literal("Dir: " + DIRS[dirIndex]), b -> {
                dirIndex = (dirIndex + 1) % DIRS.length;
                b.setMessage(Component.literal("Dir: " + DIRS[dirIndex]));
                send("select_plan");
            }).bounds(x + 215, y + 134, 41, 16).build());

            this.addRenderableWidget(Button.builder(Component.literal("Preview"), b -> send("check_site")).bounds(x + 8, y + 156, 48, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Prep Site"), b -> send("prep_site")).bounds(x + 59, y + 156, 54, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Build"), b -> send("start_phase")).bounds(x + 116, y + 156, 42, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Shop List"), b -> send("shopping")).bounds(x + 161, y + 156, 54, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Reload"), b -> send("reload_custom")).bounds(x + 218, y + 156, 38, 18).build());
        } else if (activeTab == 1) {
            this.addRenderableWidget(Button.builder(Component.literal("Scan Chests"), b -> send("scan_chests")).bounds(x + 8, y + 156, 80, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Start Phase"), b -> send("start_phase")).bounds(x + 92, y + 156, 80, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Repair"), b -> send("repair")).bounds(x + 176, y + 156, 80, 18).build());

            this.addRenderableWidget(Button.builder(Component.literal("Pause"), b -> send("pause")).bounds(x + 8, y + 178, 80, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Resume"), b -> send("resume")).bounds(x + 92, y + 178, 80, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Reset Plan"), b -> send("cancel")).bounds(x + 176, y + 178, 80, 18).build());
        } else if (activeTab == 2) {
            this.addRenderableWidget(Button.builder(Component.literal("Recruit Mason"), b -> send("recruit")).bounds(x + 8, y + 156, 120, 20).build());
            this.addRenderableWidget(Button.builder(Component.literal("Dismiss Crew"), b -> send("dismiss")).bounds(x + 136, y + 156, 120, 20).build());
        }
    }

    private void send(String action) {
        int ox = parseIntSafe(xBox != null ? xBox.getValue() : null, this.menu.snapshot.originX());
        int oy = parseIntSafe(yBox != null ? yBox.getValue() : null, this.menu.snapshot.originY());
        int oz = parseIntSafe(zBox != null ? zBox.getValue() : null, this.menu.snapshot.originZ());
        ClientPlayNetworking.send(new ModPayloads.ArchitectActionC2S(
            this.menu.tablePos,
            action,
            selectedBlueprintId,
            ox, oy, oz,
            DIRS[dirIndex]
        ));
    }

    private static int parseIntSafe(String raw, int fallback) {
        if (raw == null) return fallback;
        try { return Integer.parseInt(raw.trim()); } catch (NumberFormatException ignored) { return fallback; }
    }

    private static String capitalize(String s) {
        if (s == null || s.isEmpty()) return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.ArchitectOpenPayload s = this.menu.snapshot;

        // Draftsman's Parchment & Brass Frame
        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 20, 0xFF1F3F5B);
        graphics.fill(x, y + 20, x + this.imageWidth, y + 22, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, "Grand Architect Table", x + 8, y + 6, 0xFFF4F1EA, false);
        int statusW = this.font.width(s.status());
        int statusCol = "BUILDING".equals(s.status()) ? 0xFF86EFAC
            : "WAITING_MATERIALS".equals(s.status()) ? 0xFFFCA5A5
            : "COMPLETE".equals(s.status()) ? 0xFFA7F3D0
            : 0xFFDFB252;
        graphics.text(this.font, s.status(), x + this.imageWidth - statusW - 8, y + 6, statusCol, false);

        List<PlanEntry> plans = resolvePlans();
        PlanEntry activePlan = plans.stream()
            .filter(p -> p.id().equals(selectedBlueprintId))
            .findFirst()
            .orElse(plans.isEmpty() ? null : plans.getFirst());

        if (activeTab == 0) {
            String pickerHeader = "Select Building (" + (listScroll + 1) + "-" + Math.min(plans.size(), listScroll + VISIBLE_PLANS) + " of " + plans.size() + "):";
            graphics.text(this.font, pickerHeader, x + 8, y + 47, 0xFF1F3F5B, false);

            // Highlight selected row border
            for (int row = 0; row < VISIBLE_PLANS; row++) {
                int idx = listScroll + row;
                if (idx >= plans.size()) break;
                if (plans.get(idx).id().equals(selectedBlueprintId)) {
                    graphics.outline(x + 7, y + 59 + row * 18, 250, 18, 0xFFDFB252);
                }
            }

            graphics.text(this.font, "X", x + 10, y + 138, 0xFF1F3F5B, false);
            graphics.text(this.font, "Y", x + 70, y + 138, 0xFF1F3F5B, false);
            graphics.text(this.font, "Z", x + 118, y + 138, 0xFF1F3F5B, false);

            // Status footer box
            graphics.fill(x + 8, y + 180, x + this.imageWidth - 8, y + this.imageHeight - 8, 0xFFEAE3D5);
            graphics.outline(x + 8, y + 180, this.imageWidth - 16, this.imageHeight - 188, 0xFFC5BAA6);

            String selLine = activePlan == null
                ? "Plan: " + selectedBlueprintId
                : "Selected: " + activePlan.name() + " (" + activePlan.blocks() + " blocks)";
            graphics.text(this.font, this.font.plainSubstrByWidth(selLine, this.imageWidth - 28), x + 14, y + 186, 0xFF1F3F5B, false);
            graphics.text(this.font, "Depots Linked: " + s.linkedDepots() + "  |  Readiness: " + s.readyPct() + "%", x + 14, y + 200, 0xFF2C261E, false);
            graphics.text(this.font, "Crew: " + s.crewCount() + "/" + GrandArchitectMod.MAX_CREW_SIZE + "  |  Phase " + (s.phaseIndex() + 1) + "/4 (" + s.phasePlaced() + "/" + s.phaseTotal() + ")", x + 14, y + 214, 0xFF1F3F5B, false);
        } else if (activeTab == 1) {
            String planTitle = activePlan != null ? activePlan.name() : s.blueprintId();
            graphics.text(this.font, this.font.plainSubstrByWidth("Project: " + planTitle, this.imageWidth - 16), x + 8, y + 48, 0xFF1F3F5B, false);
            graphics.text(this.font, "Phase " + (s.phaseIndex() + 1) + "/4 Progress: " + s.phasePlaced() + " / " + s.phaseTotal(), x + 8, y + 64, 0xFF2C261E, false);

            int barW = this.imageWidth - 16;
            int fillW = s.phaseTotal() == 0 ? barW : Math.min(barW, Math.round(barW * (s.phasePlaced() / (float) s.phaseTotal())));
            graphics.fill(x + 8, y + 78, x + 8 + barW, y + 88, 0xFFC8C2B6);
            graphics.fill(x + 8, y + 78, x + 8 + fillW, y + 88, 0xFF2B6F4B);

            graphics.text(this.font, "Supply Depot Readiness: " + s.readyPct() + "% (" + s.linkedDepots() + " containers)", x + 8, y + 96, 0xFF2C261E, false);

            graphics.fill(x + 8, y + 110, x + this.imageWidth - 8, y + 150, 0xFFEAE3D5);
            graphics.outline(x + 8, y + 110, this.imageWidth - 16, 40, 0xFFC5BAA6);
            int missColor = s.readyPct() == 100 ? 0xFF2B6F4B : 0xFFB23A2A;
            List<FormattedCharSequence> lines = this.font.split(Component.literal("Supplies: " + s.missingSummary()), this.imageWidth - 28);
            for (int li = 0; li < Math.min(3, lines.size()); li++) {
                graphics.text(this.font, lines.get(li), x + 14, y + 115 + li * 11, missColor, false);
            }
        } else if (activeTab == 2) {
            graphics.text(this.font, "Assigned Masons: " + s.crewCount() + " / " + GrandArchitectMod.MAX_CREW_SIZE, x + 8, y + 52, 0xFF1F3F5B, false);
            graphics.text(this.font, "Masons pickaxe & walk across 4 build sectors", x + 8, y + 72, 0xFF2C261E, false);
            graphics.text(this.font, "Grand Architect supervises with Blueprint Scroll", x + 8, y + 88, 0xFF2C261E, false);
            graphics.text(this.font, "Right-click any Mason to inspect, pause, or return.", x + 8, y + 108, 0xFF5E5649, false);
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
    public ModScreenHandlers.MasonOpenPayload snapshot;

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
    'Mason Engineer Status Panel opened when right-clicking a crew worker, with live S2C sync.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class MasonStatusScreen extends AbstractContainerScreen<MasonStatusScreenHandler> {
    private Button pauseButton;

    public MasonStatusScreen(MasonStatusScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, Component.empty(), 228, 150);
    }

    public void applySync(ModScreenHandlers.MasonOpenPayload payload) {
        this.menu.snapshot = payload;
        if (this.pauseButton != null) {
            this.pauseButton.setMessage(Component.literal(payload.paused() ? "Resume Work" : "Pause Work"));
        }
    }

    @Override
    protected void init() {
        super.init();
        this.titleLabelY = -9999;
        this.inventoryLabelY = -9999;

        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.MasonOpenPayload s = this.menu.snapshot;

        this.pauseButton = this.addRenderableWidget(Button.builder(
            Component.literal(s.paused() ? "Resume Work" : "Pause Work"),
            b -> ClientPlayNetworking.send(new ModPayloads.MasonActionC2S(this.menu.snapshot.entityId(), "toggle_pause"))
        ).bounds(x + 10, y + 114, 100, 20).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Return Table"),
            b -> ClientPlayNetworking.send(new ModPayloads.MasonActionC2S(this.menu.snapshot.entityId(), "return_table"))
        ).bounds(x + 118, y + 114, 100, 20).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.MasonOpenPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 20, 0xFF1F3F5B);
        graphics.fill(x, y + 20, x + this.imageWidth, y + 22, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        String header = this.font.plainSubstrByWidth(s.masonName() + " (Architect Mason)", this.imageWidth - 16);
        graphics.text(this.font, header, x + 8, y + 6, 0xFFF4F1EA, false);

        String proj = this.font.plainSubstrByWidth("Project: " + s.assignedProject(), this.imageWidth - 20);
        graphics.text(this.font, proj, x + 10, y + 32, 0xFF2C261E, false);
        graphics.text(this.font, "Phase: " + s.phaseNumber() + "/4  |  Sector: " + (s.sector() + 1), x + 10, y + 50, 0xFF1F3F5B, false);
        graphics.text(this.font, "Role: " + s.role() + "  |  Tool: Iron Pickaxe", x + 10, y + 68, 0xFF2C261E, false);
        graphics.text(this.font, "State: " + (s.paused() ? "PAUSED" : "ACTIVE"), x + 10, y + 86, s.paused() ? 0xFFB23A2A : 0xFF2B6F4B, false);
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
    `${javaBase}/ArchitectWorkerAccess.java`,
    'java',
    'common',
    'Duck interface syncing Grand Architect & Mason active work flag across server and client.',
    `package ${pkg};

public interface ArchitectWorkerAccess {
    boolean ga$isWorking();
    void ga$setWorking(boolean working);
}
`,
  );

  add(
    `${javaBase}/ArchitectRenderStateAccess.java`,
    'java',
    'client',
    'Render-state accessor carrying worker animation flag to VillagerRenderer.',
    `package ${pkg};

public interface ArchitectRenderStateAccess {
    boolean ga$isWorking();
    void ga$setWorking(boolean working);
}
`,
  );

  add(
    `${javaBase}/mixin/ArchitectVillagerEntityMixin.java`,
    'java',
    'mixin',
    'Defines synched entity data tracking active building/supervising animation state on villagers.',
    `package ${pkg}.mixin;

import ${pkg}.ArchitectWorkerAccess;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.world.entity.npc.villager.Villager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Villager.class)
public abstract class ArchitectVillagerEntityMixin implements ArchitectWorkerAccess {
    @Unique
    private static final EntityDataAccessor<Boolean> GA_WORKING =
        SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);

    @Inject(method = "defineSynchedData(Lnet/minecraft/network/syncher/SynchedEntityData$Builder;)V", at = @At("TAIL"))
    private void grandarchitect$defineWorkState(SynchedEntityData.Builder builder, CallbackInfo ci) {
        builder.define(GA_WORKING, false);
    }

    @Override
    public boolean ga$isWorking() {
        return ((Villager) (Object) this).getEntityData().get(GA_WORKING);
    }

    @Override
    public void ga$setWorking(boolean working) {
        Villager self = (Villager) (Object) this;
        if (self.getEntityData().get(GA_WORKING) != working) {
            self.getEntityData().set(GA_WORKING, working);
        }
    }
}
`,
  );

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
            // Profession overlay textures resolve from assets/${modId}/textures/entity/villager/profession/
        }
    }
}
`,
  );

  add(
    `${javaBase}/mixin/ArchitectVillagerRenderStateMixin.java`,
    'java',
    'mixin',
    'Stores worker animation state on VillagerRenderState.',
    `package ${pkg}.mixin;

import ${pkg}.ArchitectRenderStateAccess;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

@Mixin(VillagerRenderState.class)
public abstract class ArchitectVillagerRenderStateMixin implements ArchitectRenderStateAccess {
    @Unique
    private boolean gaWorking = false;

    @Override
    public boolean ga$isWorking() {
        return this.gaWorking;
    }

    @Override
    public void ga$setWorking(boolean working) {
        this.gaWorking = working;
    }
}
`,
  );

  add(
    `${javaBase}/mixin/ArchitectVillagerRendererMixin.java`,
    'java',
    'mixin',
    'Applies head-nod and work lean animation on active Masons and Grand Architects.',
    `package ${pkg}.mixin;

import ${pkg}.ArchitectRenderStateAccess;
import ${pkg}.ArchitectWorkerAccess;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.world.entity.npc.villager.Villager;
import org.joml.Quaternionf;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(VillagerRenderer.class)
public abstract class ArchitectVillagerRendererMixin {
    @Inject(
        method = "extractRenderState(Lnet/minecraft/world/entity/npc/villager/Villager;Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;F)V",
        at = @At("TAIL"),
        require = 0
    )
    private void grandarchitect$extractWorkState(
        Villager villager,
        VillagerRenderState state,
        float partialTick,
        CallbackInfo ci
    ) {
        if (!(villager instanceof ArchitectWorkerAccess va) || !(state instanceof ArchitectRenderStateAccess sa)) {
            return;
        }
        boolean working = va.ga$isWorking();
        sa.ga$setWorking(working);
        if (working) {
            state.xRot += (float) Math.sin(state.ageInTicks * 0.52F) * 14.0F;
        }
    }

    @Inject(
        method = "scale(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;Lcom/mojang/blaze3d/vertex/PoseStack;)V",
        at = @At("TAIL"),
        require = 0
    )
    private void grandarchitect$animateWorkingPose(
        VillagerRenderState state,
        PoseStack poseStack,
        CallbackInfo ci
    ) {
        if (!(state instanceof ArchitectRenderStateAccess sa) || !sa.ga$isWorking()) {
            return;
        }
        float wave = (float) Math.sin(state.ageInTicks * 0.52F);
        float absWave = Math.abs(wave);
        poseStack.translate(0.0F, -absWave * 0.04F, 0.0F);
        poseStack.scale(1.0F + absWave * 0.03F, 1.0F - absWave * 0.06F, 1.0F + absWave * 0.03F);
        poseStack.mulPose(new Quaternionf().rotateX((float) Math.toRadians(5.0F + wave * 9.0F)));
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

  for (const profId of ['grand_architect', 'architect_mason']) {
    add(
      `${assetsBase}/textures/entity/villager/profession/${profId}.png.mcmeta`,
      'json',
      'data',
      `Villager profession hat metadata for ${profId}.`,
      JSON.stringify({ villager: { hat: 'full' } }, null, 2) + '\n',
    );
  }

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

  for (const blk of ['drafting_table', 'supply_depot']) {
    add(
      `${dataBase}/loot_table/blocks/${blk}.json`,
      'json',
      'data',
      `Block drop loot table for ${blk}.`,
      JSON.stringify(
        {
          type: 'minecraft:block',
          pools: [
            {
              bonus_rolls: 0,
              conditions: [{ condition: 'minecraft:survives_explosion' }],
              entries: [{ type: 'minecraft:item', name: `${modId}:${blk}` }],
              rolls: 1,
            },
          ],
          random_sequence: `${modId}:blocks/${blk}`,
        },
        null,
        2,
      ) + '\n',
    );
  }

  add(
    `${resBase}/data/minecraft/tags/point_of_interest_type/acquirable_job_site.json`,
    'json',
    'data',
    'Allows unemployed villagers to acquire the Drafting Table POI.',
    JSON.stringify(
      {
        replace: false,
        values: [`${modId}:architect_poi`],
      },
      null,
      2,
    ) + '\n',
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
