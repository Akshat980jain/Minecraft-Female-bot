import type { CharterModConfig } from '../types/expansionMods';
import {
  sanitizeExpansionModId,
  sanitizeExpansionPackage,
} from '../types/expansionMods';
import type { GeneratedFile } from '../types/mod';
import {
  buildGitAttributes,
  buildModGitIgnore,
  buildSingleModWorkflowYaml,
} from './githubCiGenerator';

/**
 * Generates the complete standalone Fabric 26.2 project for
 * **Village Charter & Life** (`villagecharter`), combining:
 * 1. Village Charter & Town Hall (registry, Hamlet -> Village -> Town -> City tiers, territory borders, perks)
 * 2. Villager Homes & Furniture (claimed doors, household nameplates, Claim Key, Oak Table)
 * 3. Festival & Market Days (scheduled bell gatherings, banner pole, dusk fireworks, trade perk notes)
 */
export function generateCharterModFiles(config: CharterModConfig): GeneratedFile[] {
  const modId = sanitizeExpansionModId(config.modId, 'villagecharter');
  const pkg = sanitizeExpansionPackage(config.packageName, 'com.example.villagecharter');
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
    'GitHub Actions workflow compiling the standalone villagecharter JAR.',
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
    'Build and in-game usage guide for Village Charter & Life.',
    `# ${config.modName} (\`${modId}\`)

Standalone Fabric **${config.minecraftVersion}** mod combining **Village Charter & Town Hall**, **Villager Homes & Furniture**, and **Festival & Market Days**.

## Included Blocks & Items
- **Charter Lectern** (\`${modId}:charter_lectern\`) — Town Hall centerpiece; right-click to inspect live village tier, population, beds, jobs, and happiness.
- **Village Charter Book** (\`${modId}:charter_book\`) — Portable charter summary viewer (opens the Town Hall panel).
- **Border Banner** (\`${modId}:border_banner\`) — Marks and pulses your village's claimed territory border.
- **House Signpost** (\`${modId}:house_signpost\`) — Labels claimed family doors with household names.
- **Claim Key** (\`${modId}:claim_key\`) — Right-click any door to claim or inspect its household link.
- **Oak Table** (\`${modId}:oak_table\`) — Cozy village dining/hall table with linen runner.
- **Festival Pole** (\`${modId}:festival_pole\`) — Centers scheduled Festival & Market Days with sparkles and dusk fireworks.

## Commands
- \`/${modId} status\` — Live population, beds, jobs, tier (Hamlet → Village → Town → City), and border radius.
- \`/${modId} homes\` — Lists claimed family doors near you.
- \`/${modId} festival start\` — Triggers an instant Festival & Market Day celebration around the nearest Charter Lectern or Festival Pole.
- \`/${modId} borders\` — Pulses golden border particles around the active village perimeter.

## Build
Run \`./gradlew build\` (Java ${config.javaTarget} / Gradle 9.5.0) or push to GitHub to build via \`.github/workflows/build.yml\`.
`,
  );

  // --- Manifest ---
  add(
    `${resBase}/fabric.mod.json`,
    'json',
    'config',
    'Fabric mod metadata manifest.',
    JSON.stringify(
      {
        schemaVersion: 1,
        id: modId,
        version: '${version}',
        name: config.modName,
        description:
          'Standalone Village Charter & Town Hall, Villager Homes & Furniture, and Festival & Market Days for Minecraft 26.2.',
        authors: ['VillagerMod Studio'],
        license: 'MIT',
        icon: `assets/${modId}/icon.png`,
        environment: '*',
        entrypoints: {
          main: [`${pkg}.VillageCharterMod`],
          client: [`${pkg}.VillageCharterClient`],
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
    `${javaBase}/VillageCharterMod.java`,
    'java',
    'common',
    'Main entrypoint registering blocks, items, events, commands, and village ticks.',
    `package ${pkg};

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.level.block.DoorBlock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class VillageCharterMod implements ModInitializer {
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_TERRITORY_BORDERS = ${config.enableTerritoryBorders};
    public static final boolean ENABLE_TOWN_PERKS = ${config.enableTownPerks};
    public static final int BASE_BORDER_RADIUS = ${config.baseBorderRadius};
    public static final int MAX_BORDER_RADIUS = ${config.maxBorderRadius};
    public static final boolean ENABLE_FAMILY_HOME_CLAIMS = ${config.enableFamilyHomeClaims};
    public static final boolean ENABLE_DOOR_NAMEPLATES = ${config.enableDoorNameplates};
    public static final boolean ENABLE_FESTIVAL_DAYS = ${config.enableFestivalDays};
    public static final int FESTIVAL_INTERVAL_DAYS = ${config.festivalIntervalDays};
    public static final boolean ENABLE_FESTIVAL_FIREWORKS = ${config.enableFestivalFireworks};
    public static final boolean ENABLE_MARKET_DISCOUNTS = ${config.enableMarketDiscounts};

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC ${config.minecraftVersion})", "${config.modName}", MOD_ID);
        ModBlocks.register();
        ModScreenHandlers.register();
        ModPayloads.registerServer();

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            if (level.getBlockState(pos).is(ModBlocks.CHARTER_LECTERN)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    ModBlocks.grantCharterBookOnce(sp);
                    VillageCharterService.registerTownHall(serverLevel, pos);
                    VillageCharterService.openCharterDashboard(serverLevel, sp, pos);
                }
                return InteractionResult.SUCCESS;
            }
            if (ENABLE_FAMILY_HOME_CLAIMS
                && player.getItemInHand(hand).is(ModBlocks.CLAIM_KEY)
                && level.getBlockState(pos).getBlock() instanceof DoorBlock) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    VillageCharterService.toggleDoorClaim(serverLevel, sp, pos);
                }
                return InteractionResult.SUCCESS;
            }
            if (level.getBlockState(pos).is(ModBlocks.FESTIVAL_POLE)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    VillageFestivalService.triggerFestival(serverLevel, pos, sp);
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long ticks = server.getTickCount();
            if (ticks % 40 != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                VillageCharterService.tickLevel(level, ticks);
                if (ENABLE_FESTIVAL_DAYS) {
                    VillageFestivalService.tickLevel(level, ticks);
                }
            }
        });

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            VillageCharterCommand.register(dispatcher)
        );
    }
}
`,
  );

  add(
    `${javaBase}/VillageCharterClient.java`,
    'java',
    'client',
    'Client entrypoint wiring the Charter Book screen opener.',
    `package ${pkg};

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class VillageCharterClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        CharterBookItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new CharterScreen());
        MenuScreens.register(ModScreenHandlers.DASHBOARD_HANDLER, CharterDashboardScreen::new);
    }
}
`,
  );

  add(
    `${javaBase}/ModScreenHandlers.java`,
    'java',
    'common',
    'Registers Charter Dashboard ExtendedMenuType.',
    `package ${pkg};

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public static MenuType<CharterDashboardScreenHandler> DASHBOARD_HANDLER;

    private ModScreenHandlers() {}

    public static void register() {
        DASHBOARD_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageCharterMod.id("charter_dashboard"),
            new ExtendedMenuType<>(CharterDashboardScreenHandler::new, DashboardPayload.STREAM_CODEC)
        );
    }

    public record DashboardPayload(
        BlockPos lecternPos,
        String tier,
        int population,
        int babies,
        int jobs,
        int beds,
        int happiness,
        int borderRadius,
        int claimedHomes
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, DashboardPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.lecternPos);
                    buf.writeUtf(p.tier, 32);
                    buf.writeInt(p.population);
                    buf.writeInt(p.babies);
                    buf.writeInt(p.jobs);
                    buf.writeInt(p.beds);
                    buf.writeInt(p.happiness);
                    buf.writeInt(p.borderRadius);
                    buf.writeInt(p.claimedHomes);
                },
                buf -> new DashboardPayload(
                    buf.readBlockPos(),
                    buf.readUtf(32),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt()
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
    'Handles Charter Dashboard actions from client GUI.',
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

    public record CharterActionC2S(BlockPos pos, String action) implements CustomPacketPayload {
        public static final Type<CharterActionC2S> TYPE = new Type<>(VillageCharterMod.id("charter_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, CharterActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.pos);
                    buf.writeUtf(p.action, 32);
                },
                buf -> new CharterActionC2S(buf.readBlockPos(), buf.readUtf(32))
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(CharterActionC2S.TYPE, CharterActionC2S.CODEC);
        ServerPlayNetworking.registerGlobalReceiver(CharterActionC2S.TYPE, (pkt, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> {
                if ("festival".equals(pkt.action())) {
                    VillageFestivalService.triggerFestival(level, pkt.pos(), player);
                }
                VillageCharterService.openCharterDashboard(level, player, pkt.pos());
            });
        });
    }
}
`,
  );

  add(
    `${javaBase}/CharterDashboardScreenHandler.java`,
    'java',
    'common',
    'Container menu backing the Town Charter Dashboard panel.',
    `package ${pkg};

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class CharterDashboardScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.DashboardPayload snapshot;

    public CharterDashboardScreenHandler(int syncId, Inventory playerInv, ModScreenHandlers.DashboardPayload payload) {
        super(ModScreenHandlers.DASHBOARD_HANDLER, syncId);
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
    `${javaBase}/CharterDashboardScreen.java`,
    'java',
    'client',
    'Royal Indigo & Gold Town Charter Dashboard GUI opened from the Charter Lectern.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class CharterDashboardScreen extends AbstractContainerScreen<CharterDashboardScreenHandler> {
    public CharterDashboardScreen(CharterDashboardScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 212, 148);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.DashboardPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(Component.literal("Trigger Festival"), b ->
            ClientPlayNetworking.send(new ModPayloads.CharterActionC2S(s.lecternPos(), "festival"))
        ).bounds(x + 8, y + 114, 94, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Guide Book"), b -> {
            if (this.minecraft != null) {
                this.minecraft.gui.setScreen(new CharterScreen());
            }
        }).bounds(x + 108, y + 114, 62, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("OK"), b -> this.onClose())
            .bounds(x + 174, y + 114, 30, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.DashboardPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF264587);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 16, 0xFF264587);
        graphics.fill(x, y + 15, x + this.imageWidth, y + 17, 0xFFD9AE43);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, "Town Charter — " + s.tier(), x + 8, y + 4, 0xFFF4F1EA, false);
        graphics.text(this.font, "Population: " + s.population() + " (" + s.babies() + " babies)", x + 8, y + 28, 0xFF2C261E, false);
        graphics.text(this.font, "Assigned Jobs: " + s.jobs() + "  |  Beds: " + s.beds(), x + 8, y + 44, 0xFF2C261E, false);
        graphics.text(this.font, "Happiness: " + s.happiness() + "%", x + 8, y + 60, 0xFF2B6F4B, false);
        graphics.text(this.font, "Border Radius: " + s.borderRadius() + "m", x + 8, y + 76, 0xFF264587, false);
        graphics.text(this.font, "Claimed Homes: " + s.claimedHomes(), x + 8, y + 92, 0xFF2C261E, false);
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
    `${javaBase}/ModBlocks.java`,
    'java',
    'common',
    'Registers Charter Lectern, House Signpost, Festival Pole, Oak Table, Charter Book, Border Banner, and Claim Key.',
    `package ${pkg};

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.block.state.BlockState;
import org.jspecify.annotations.Nullable;

public final class ModBlocks {
    public static final ResourceKey<Block> CHARTER_LECTERN_KEY = blockKey("charter_lectern");
    public static final ResourceKey<Block> HOUSE_SIGNPOST_KEY = blockKey("house_signpost");
    public static final ResourceKey<Block> FESTIVAL_POLE_KEY = blockKey("festival_pole");
    public static final ResourceKey<Block> OAK_TABLE_KEY = blockKey("oak_table");

    public static final Block CHARTER_LECTERN = registerBlock(
        CHARTER_LECTERN_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.LECTERN).setId(CHARTER_LECTERN_KEY).strength(2.6f).noOcclusion().sound(SoundType.WOOD)) {
            @Override
            public void setPlacedBy(Level level, BlockPos pos, BlockState state, @Nullable LivingEntity placer, ItemStack stack) {
                super.setPlacedBy(level, pos, state, placer, stack);
                if (!level.isClientSide() && placer instanceof Player player) {
                    grantCharterBookOnce(player);
                }
            }
        }
    );
    public static final Block HOUSE_SIGNPOST = registerBlock(
        HOUSE_SIGNPOST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(HOUSE_SIGNPOST_KEY).strength(1.8f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block FESTIVAL_POLE = registerBlock(
        FESTIVAL_POLE_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_FENCE).setId(FESTIVAL_POLE_KEY).strength(2.0f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block OAK_TABLE = registerBlock(
        OAK_TABLE_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(OAK_TABLE_KEY).strength(2.2f).noOcclusion().sound(SoundType.WOOD))
    );

    public static final Item CHARTER_LECTERN_ITEM = registerBlockItem("charter_lectern", CHARTER_LECTERN);
    public static final Item HOUSE_SIGNPOST_ITEM = registerBlockItem("house_signpost", HOUSE_SIGNPOST);
    public static final Item FESTIVAL_POLE_ITEM = registerBlockItem("festival_pole", FESTIVAL_POLE);
    public static final Item OAK_TABLE_ITEM = registerBlockItem("oak_table", OAK_TABLE);

    public static final ResourceKey<Item> CHARTER_BOOK_KEY = itemKey("charter_book");
    public static final ResourceKey<Item> BORDER_BANNER_KEY = itemKey("border_banner");
    public static final ResourceKey<Item> CLAIM_KEY_KEY = itemKey("claim_key");

    public static final Item CHARTER_BOOK = Registry.register(
        BuiltInRegistries.ITEM,
        CHARTER_BOOK_KEY,
        new CharterBookItem(new Item.Properties().setId(CHARTER_BOOK_KEY).stacksTo(1))
    );
    public static final Item BORDER_BANNER = Registry.register(
        BuiltInRegistries.ITEM,
        BORDER_BANNER_KEY,
        new Item(new Item.Properties().setId(BORDER_BANNER_KEY).stacksTo(16))
    );
    public static final Item CLAIM_KEY = Registry.register(
        BuiltInRegistries.ITEM,
        CLAIM_KEY_KEY,
        new Item(new Item.Properties().setId(CLAIM_KEY_KEY).stacksTo(1))
    );

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, VillageCharterMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, VillageCharterMod.id(name));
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

    public static void grantCharterBookOnce(Player player) {
        if (!player.addTag("charter_book_granted")) {
            return;
        }
        ItemStack book = new ItemStack(CHARTER_BOOK);
        if (!player.getInventory().add(book)) {
            player.drop(book, false);
        }
    }

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            VillageCharterMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + VillageCharterMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(CHARTER_LECTERN_ITEM))
                .displayItems((parameters, output) -> {
                    output.accept(CHARTER_LECTERN_ITEM);
                    output.accept(HOUSE_SIGNPOST_ITEM);
                    output.accept(FESTIVAL_POLE_ITEM);
                    output.accept(OAK_TABLE_ITEM);
                    output.accept(CHARTER_BOOK);
                    output.accept(BORDER_BANNER);
                    output.accept(CLAIM_KEY);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(out -> {
            out.accept(CHARTER_LECTERN_ITEM);
            out.accept(HOUSE_SIGNPOST_ITEM);
            out.accept(FESTIVAL_POLE_ITEM);
            out.accept(OAK_TABLE_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(out -> {
            out.accept(CHARTER_BOOK);
            out.accept(BORDER_BANNER);
            out.accept(CLAIM_KEY);
        });
    }
}
`,
  );

  add(
    `${javaBase}/CharterBookItem.java`,
    'java',
    'common',
    'Portable Charter Book item opening the client CharterScreen safely.',
    `package ${pkg};

import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class CharterBookItem extends Item {
    public static Runnable clientOpener = () -> {};

    public CharterBookItem(Properties properties) {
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
    `${javaBase}/CharterScreen.java`,
    'java',
    'client',
    'Complete 8-page open-book Charter Guide matching BuilderGuideScreen with crafting recipes, tiers, door claims, festivals, and commands.',
    `package ${pkg};

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

public final class CharterScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;

    // Royal Charter & Parchment palette
    private static final int COL_COVER_BLUE = 0xFF1F3E64;
    private static final int COL_COVER_DARK = 0xFF142840;
    private static final int COL_GOLD = 0xFFE6B23D;
    private static final int COL_AMBER = 0xFFC78D24;
    private static final int COL_PARCHMENT_LEFT = 0xFFEFE6D2;
    private static final int COL_PARCHMENT_RIGHT = 0xFFFAF5E9;
    private static final int COL_SPINE = 0xFFB9A47D;
    private static final int COL_INK_TITLE = 0xFF1A3554;
    private static final int COL_INK_BODY = 0xFF383228;
    private static final int COL_ACCENT_SEAL = 0xFF9F2A2A;
    private static final int COL_RIBBON_GOLD = 0xFFF4BE2D;
    private static final int COL_LEATHER = 0xFF5D331B;

    private static final String[] PAGE_TITLES = {
        "00 Introduction",
        "01 Town Hall",
        "02 Homes & Keys",
        "03 Banners & Hall",
        "04 Festivals",
        "05 Tier Growth",
        "06 Door Claims",
        "07 Commands"
    };

    private int page = 0;

    public CharterScreen() {
        super(Component.literal("Village Charter Guide"));
    }

    @Override
    protected void init() {
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("< Prev"), btn -> {
            if (page > 0) page--;
        }).bounds(left + 148, top + BOOK_H - 30, 58, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Close"), btn -> this.onClose())
            .bounds(left + 219, top + BOOK_H - 30, 56, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Next >"), btn -> {
            if (page < PAGE_TITLES.length - 1) page++;
        }).bounds(left + BOOK_W - 76, top + BOOK_H - 30, 58, 18).build());

        for (int i = 0; i < PAGE_TITLES.length; i++) {
            final int idx = i;
            this.addRenderableWidget(Button.builder(Component.literal(PAGE_TITLES[i]), btn -> page = idx)
                .bounds(left + 18, top + 34 + i * 20, 114, 18).build());
        }
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);

        int x = (this.width - BOOK_W) / 2;
        int y = (this.height - BOOK_H) / 2;

        // Outer royal blue board + dark border
        graphics.fill(x - 2, y - 2, x + BOOK_W + 2, y + BOOK_H + 2, COL_COVER_DARK);
        graphics.fill(x, y, x + BOOK_W, y + BOOK_H, COL_COVER_BLUE);

        // Gold L-corner brackets
        drawCornerBrackets(graphics, x, y, BOOK_W, BOOK_H);

        // Crimson & gold ribbon bookmark on bottom-left edge
        graphics.fill(x + 42, y + BOOK_H, x + 56, y + BOOK_H + 14, COL_ACCENT_SEAL);
        graphics.fill(x + 45, y + BOOK_H, x + 53, y + BOOK_H + 11, COL_RIBBON_GOLD);

        // Right leather clasp tab with wax seal
        graphics.fill(x + BOOK_W, y + BOOK_H / 2 - 20, x + BOOK_W + 8, y + BOOK_H / 2 + 20, COL_LEATHER);
        graphics.fill(x + BOOK_W + 2, y + BOOK_H / 2 - 6, x + BOOK_W + 6, y + BOOK_H / 2 + 6, COL_ACCENT_SEAL);

        // Gold inner trim & open parchment pages
        graphics.fill(x + 8, y + 8, x + BOOK_W - 8, y + BOOK_H - 8, COL_AMBER);
        graphics.fill(x + 11, y + 11, x + 138, y + BOOK_H - 11, COL_PARCHMENT_LEFT);
        graphics.fill(x + 138, y + 11, x + 140, y + BOOK_H - 11, COL_SPINE);
        graphics.fill(x + 140, y + 11, x + BOOK_W - 11, y + BOOK_H - 11, COL_PARCHMENT_RIGHT);

        // Left Contents heading
        graphics.text(this.font, "Charter Guide", x + 22, y + 19, COL_INK_TITLE, false);

        // Right Page Header & Body
        int rx = x + 150;
        int ry = y + 18;
        graphics.text(this.font, "PAGE " + (page + 1) + " / " + PAGE_TITLES.length, rx, ry, COL_ACCENT_SEAL, false);
        graphics.text(this.font, PAGE_TITLES[page], rx, ry + 11, COL_INK_TITLE, false);
        graphics.fill(rx, ry + 22, x + BOOK_W - 20, ry + 23, 0xFFD9C6A0);

        switch (page) {
            case 0 -> renderIntroPage(graphics, rx, ry + 30, mouseX, mouseY);
            case 1 -> renderTownHallRecipes(graphics, rx, ry + 29, mouseX, mouseY);
            case 2 -> renderHomeKeyRecipes(graphics, rx, ry + 29, mouseX, mouseY);
            case 3 -> renderBannerTableRecipes(graphics, rx, ry + 29, mouseX, mouseY);
            case 4 -> renderFestivalPage(graphics, rx, ry + 29, mouseX, mouseY);
            case 5 -> renderTierGrowthPage(graphics, rx, ry + 32);
            case 6 -> renderDoorClaimsPage(graphics, rx, ry + 32);
            case 7 -> renderCommandsPage(graphics, rx, ry + 32);
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
    }

    private void renderIntroPage(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        renderTextPage(graphics, rx, ry, new String[]{
            "Welcome to Village Charter & Life!",
            "Turn any settlement into a living",
            "town with borders, claimed homes,",
            "and festive market celebrations.",
            "",
            "Starter block — Charter Lectern:"
        });
        ItemStack[] lectern = {
            new ItemStack(Items.GOLD_INGOT), new ItemStack(Items.BOOK), new ItemStack(Items.GOLD_INGOT),
            ItemStack.EMPTY, new ItemStack(Items.LECTERN), ItemStack.EMPTY,
            new ItemStack(Items.DARK_OAK_PLANKS), new ItemStack(Items.DARK_OAK_PLANKS), new ItemStack(Items.DARK_OAK_PLANKS)
        };
        drawCraftingGrid(graphics, rx, ry + 75, lectern, new ItemStack(ModBlocks.CHARTER_LECTERN_ITEM), mouseX, mouseY);
    }

    private void renderTownHallRecipes(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        graphics.text(this.font, "Charter Lectern (Town Hall)", rx, ry, COL_INK_TITLE, false);
        ItemStack[] lectern = {
            new ItemStack(Items.GOLD_INGOT), new ItemStack(Items.BOOK), new ItemStack(Items.GOLD_INGOT),
            ItemStack.EMPTY, new ItemStack(Items.LECTERN), ItemStack.EMPTY,
            new ItemStack(Items.DARK_OAK_PLANKS), new ItemStack(Items.DARK_OAK_PLANKS), new ItemStack(Items.DARK_OAK_PLANKS)
        };
        drawCraftingGrid(graphics, rx, ry + 11, lectern, new ItemStack(ModBlocks.CHARTER_LECTERN_ITEM), mouseX, mouseY);

        int y2 = ry + 72;
        graphics.text(this.font, "Charter Book (Replacement)", rx, y2, COL_INK_TITLE, false);
        ItemStack[] book = {
            ItemStack.EMPTY, new ItemStack(Items.GOLD_NUGGET), ItemStack.EMPTY,
            new ItemStack(Items.PAPER), new ItemStack(Items.BOOK), new ItemStack(Items.PAPER),
            ItemStack.EMPTY, new ItemStack(Items.GOLD_NUGGET), ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, y2 + 11, book, new ItemStack(ModBlocks.CHARTER_BOOK), mouseX, mouseY);
    }

    private void renderHomeKeyRecipes(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        graphics.text(this.font, "House Claim Key (Door Claims)", rx, ry, COL_INK_TITLE, false);
        ItemStack[] key = {
            new ItemStack(Items.GOLD_INGOT), ItemStack.EMPTY, ItemStack.EMPTY,
            new ItemStack(Items.GOLD_INGOT), new ItemStack(Items.IRON_NUGGET), ItemStack.EMPTY,
            ItemStack.EMPTY, ItemStack.EMPTY, ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, ry + 11, key, new ItemStack(ModBlocks.CLAIM_KEY), mouseX, mouseY);

        int y2 = ry + 72;
        graphics.text(this.font, "House Signpost (2x)", rx, y2, COL_INK_TITLE, false);
        ItemStack[] sign = {
            ItemStack.EMPTY, new ItemStack(Items.OAK_SIGN), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.STICK), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.STICK), ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, y2 + 11, sign, new ItemStack(ModBlocks.HOUSE_SIGNPOST_ITEM, 2), mouseX, mouseY);
    }

    private static ItemStack vanillaStack(String path) {
        return new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path)));
    }

    private void renderBannerTableRecipes(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        graphics.text(this.font, "Border Banner (2x)", rx, ry, COL_INK_TITLE, false);
        ItemStack[] banner = {
            vanillaStack("blue_wool"), vanillaStack("blue_wool"), ItemStack.EMPTY,
            vanillaStack("blue_wool"), vanillaStack("blue_wool"), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.STICK), ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, ry + 11, banner, new ItemStack(ModBlocks.BORDER_BANNER, 2), mouseX, mouseY);

        int y2 = ry + 72;
        graphics.text(this.font, "Oak Hall Table", rx, y2, COL_INK_TITLE, false);
        ItemStack[] table = {
            new ItemStack(Items.OAK_PLANKS), new ItemStack(Items.OAK_PLANKS), new ItemStack(Items.OAK_PLANKS),
            new ItemStack(Items.STICK), ItemStack.EMPTY, new ItemStack(Items.STICK),
            ItemStack.EMPTY, ItemStack.EMPTY, ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, y2 + 11, table, new ItemStack(ModBlocks.OAK_TABLE_ITEM), mouseX, mouseY);
    }

    private void renderFestivalPage(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        graphics.text(this.font, "Festival Pole (2x)", rx, ry, COL_INK_TITLE, false);
        ItemStack[] pole = {
            ItemStack.EMPTY, vanillaStack("red_wool"), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.OAK_FENCE), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.OAK_FENCE), ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, ry + 11, pole, new ItemStack(ModBlocks.FESTIVAL_POLE_ITEM, 2), mouseX, mouseY);

        renderTextPage(graphics, rx, ry + 74, new String[]{
            "Right-click a Festival Pole anytime",
            "to ring the bell & launch fireworks.",
            "",
            "Auto festivals trigger every " + VillageCharterMod.FESTIVAL_INTERVAL_DAYS,
            "in-game days during morning hours."
        });
    }

    private void renderTierGrowthPage(GuiGraphicsExtractor graphics, int rx, int ry) {
        renderTextPage(graphics, rx, ry, new String[]{
            "Right-click your Charter Lectern to",
            "register Town Hall & view live stats:",
            "",
            "• Hamlet (base): " + VillageCharterMod.BASE_BORDER_RADIUS + "m border",
            "• Village (6+ pop & beds): +16m",
            "• Town (14+ pop & beds): +36m",
            "• City (26+ pop & beds): +64m",
            "",
            "Border cap: " + VillageCharterMod.MAX_BORDER_RADIUS + "m radius.",
            "Scans villagers in 48m & beds 24m."
        });
    }

    private void renderDoorClaimsPage(GuiGraphicsExtractor graphics, int rx, int ry) {
        renderTextPage(graphics, rx, ry, new String[]{
            "Claim family homes with a Claim Key:",
            "1. Hold the House Claim Key.",
            "2. Right-click any wooden DoorBlock.",
            "3. A household name is assigned!",
            "4. Right-click again to release.",
            "",
            "Happiness Formula:",
            "Base 45% +25% if beds >= pop,",
            "+4% per job, +3% per baby (max 100%)."
        });
    }

    private void renderCommandsPage(GuiGraphicsExtractor graphics, int rx, int ry) {
        renderTextPage(graphics, rx, ry, new String[]{
            "Commands:",
            "/${modId} status",
            "  Live tier, pop, beds & happiness",
            "/${modId} homes",
            "  Count claimed doors in dimension",
            "/${modId} borders",
            "  Pulse territory border preview",
            "/${modId} festival start",
            "  Trigger bell & festival fireworks",
            "",
            "Book granted on first Lectern use!"
        });
    }

    private void renderTextPage(GuiGraphicsExtractor graphics, int rx, int ry, String[] lines) {
        int lineY = ry;
        for (String line : lines) {
            graphics.text(this.font, line, rx, lineY, COL_INK_BODY, false);
            lineY += 12;
        }
    }

    private void drawCraftingGrid(GuiGraphicsExtractor graphics, int x, int y, ItemStack[] pattern, ItemStack output, int mouseX, int mouseY) {
        graphics.fill(x - 3, y - 3, x + 114, y + 57, 0xFFC6C6C6);
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                drawSlot(graphics, x + c * 18, y + r * 18, pattern[r * 3 + c], mouseX, mouseY);
            }
        }
        graphics.text(this.font, "->", x + 62, y + 22, 0xFF505050, false);
        drawSlot(graphics, x + 84, y + 18, output, mouseX, mouseY);
    }

    private void drawSlot(GuiGraphicsExtractor graphics, int sx, int sy, ItemStack stack, int mouseX, int mouseY) {
        graphics.fill(sx, sy, sx + 18, sy + 18, 0xFF373737);
        graphics.fill(sx + 1, sy + 1, sx + 18, sy + 18, 0xFFFFFFFF);
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFF8B8B8B);
        if (!stack.isEmpty()) {
            graphics.item(stack, sx + 1, sy + 1);
            if (mouseX >= sx && mouseX <= sx + 18 && mouseY >= sy && mouseY <= sy + 18) {
                graphics.setTooltipForNextFrame(this.font, stack, mouseX, mouseY);
            }
        }
    }

    private void drawCornerBrackets(GuiGraphicsExtractor graphics, int x, int y, int w, int h) {
        int l = 16;
        int t = 4;
        graphics.fill(x, y, x + l, y + t, COL_GOLD);
        graphics.fill(x, y, x + t, y + l, COL_GOLD);
        graphics.fill(x + w - l, y, x + w, y + t, COL_GOLD);
        graphics.fill(x + w - t, y, x + w, y + l, COL_GOLD);
        graphics.fill(x, y + h - t, x + l, y + h, COL_GOLD);
        graphics.fill(x, y + h - l, x + t, y + h, COL_GOLD);
        graphics.fill(x + w - l, y + h - t, x + w, y + h, COL_GOLD);
        graphics.fill(x + w - t, y + h - l, x + w, y + h, COL_GOLD);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
`,
  );

  add(
    `${javaBase}/VillageCharterService.java`,
    'java',
    'common',
    'Tracks Town Hall registries, tier progression, territory border particles, and door home claims.',
    `package ${pkg};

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
`,
  );

  add(
    `${javaBase}/VillageFestivalService.java`,
    'java',
    'common',
    'Schedules periodic Festival & Market Days with celebratory particles and bell chimes.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.level.Level;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public final class VillageFestivalService {
    private static final Map<ResourceKey<Level>, BlockPos> ACTIVE_FESTIVALS = new ConcurrentHashMap<>();
    private static final Map<ResourceKey<Level>, Long> LAST_FESTIVAL_DAY = new ConcurrentHashMap<>();

    private VillageFestivalService() {}

    public static void triggerFestival(ServerLevel level, BlockPos pos, ServerPlayer initiator) {
        ACTIVE_FESTIVALS.put(level.dimension(), pos.immutable());
        level.playSound(null, pos, SoundEvents.BELL_BLOCK, SoundSource.BLOCKS, 1.4f, 1.1f);
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, pos.getX() + 0.5, pos.getY() + 1.8, pos.getZ() + 0.5, 16, 1.5, 0.8, 1.5, 0.05);
        if (VillageCharterMod.ENABLE_FESTIVAL_FIREWORKS) {
            level.sendParticles(ParticleTypes.FIREWORK, pos.getX() + 0.5, pos.getY() + 4.5, pos.getZ() + 0.5, 22, 1.2, 0.8, 1.2, 0.08);
        }
        if (initiator != null) {
            initiator.sendSystemMessage(Component.literal(
                "§e[Festival Day] §fThe village bell rings! Market stalls are lively and families gather nearby."
            ));
        }
    }

    public static void tickLevel(ServerLevel level, long serverTicks) {
        long worldTime = level.getOverworldClockTime();
        long day = worldTime / 24000L;
        long timeOfDay = worldTime % 24000L;
        BlockPos festivalPos = ACTIVE_FESTIVALS.get(level.dimension());

        if (festivalPos != null && level.isLoaded(festivalPos)) {
            if (serverTicks % 80 == 0) {
                level.sendParticles(ParticleTypes.NOTE, festivalPos.getX() + 0.5, festivalPos.getY() + 2.2, festivalPos.getZ() + 0.5, 4, 1.2, 0.4, 1.2, 0.4);
            }
            if (VillageCharterMod.ENABLE_FESTIVAL_FIREWORKS && timeOfDay > 12500 && timeOfDay < 15000 && serverTicks % 200 == 0) {
                level.sendParticles(ParticleTypes.FIREWORK, festivalPos.getX() + 0.5, festivalPos.getY() + 6.0, festivalPos.getZ() + 0.5, 18, 2.0, 1.2, 2.0, 0.09);
            }
        }

        if (festivalPos != null && day > 0 && day % Math.max(1, VillageCharterMod.FESTIVAL_INTERVAL_DAYS) == 0) {
            long last = LAST_FESTIVAL_DAY.getOrDefault(level.dimension(), -1L);
            if (last != day && timeOfDay >= 1000 && timeOfDay <= 1400) {
                LAST_FESTIVAL_DAY.put(level.dimension(), day);
                triggerFestival(level, festivalPos, null);
            }
        }
    }
}
`,
  );

  add(
    `${javaBase}/VillageCharterCommand.java`,
    'java',
    'common',
    'Registers /villagecharter status, homes, borders, and festival commands.',
    `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class VillageCharterCommand {
    private VillageCharterCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(VillageCharterMod.MOD_ID)
            .then(Commands.literal("status").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                ServerLevel level = ctx.getSource().getLevel();
                VillageCharterService.sendCharterReport(level, player, player.blockPosition());
                return 1;
            }))
            .then(Commands.literal("homes").executes(ctx -> {
                ServerLevel level = ctx.getSource().getLevel();
                int count = VillageCharterService.getClaimCount(level);
                ctx.getSource().sendSuccess(() -> Component.literal("§a[Homes] §fClaimed family doors in this dimension: §e" + count), false);
                return 1;
            }))
            .then(Commands.literal("borders").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                ServerLevel level = ctx.getSource().getLevel();
                BlockPos pos = player.blockPosition();
                VillageCharterService.pulseBorders(level, pos, VillageCharterMod.BASE_BORDER_RADIUS);
                ctx.getSource().sendSuccess(() -> Component.literal("§6[Village Charter] §fPulsed territory border preview (" + VillageCharterMod.BASE_BORDER_RADIUS + "m)."), false);
                return 1;
            }))
            .then(Commands.literal("festival").then(Commands.literal("start").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                VillageFestivalService.triggerFestival(ctx.getSource().getLevel(), player.blockPosition(), player);
                return 1;
            })))
        );
    }
}
`,
  );

  // --- Localization ---
  add(
    `${assetsBase}/lang/en_us.json`,
    'json',
    'config',
    'English localization strings.',
    JSON.stringify(
      {
        [`itemGroup.${modId}.main`]: 'Village Charter',
        [`block.${modId}.charter_lectern`]: 'Charter Lectern',
        [`item.${modId}.charter_lectern`]: 'Charter Lectern',
        [`block.${modId}.house_signpost`]: 'House Signpost',
        [`item.${modId}.house_signpost`]: 'House Signpost',
        [`block.${modId}.festival_pole`]: 'Festival Pole',
        [`item.${modId}.festival_pole`]: 'Festival Pole',
        [`block.${modId}.oak_table`]: 'Oak Hall Table',
        [`item.${modId}.oak_table`]: 'Oak Hall Table',
        [`item.${modId}.charter_book`]: 'Village Charter Book',
        [`item.${modId}.border_banner`]: 'Border Banner',
        [`item.${modId}.claim_key`]: 'House Claim Key',
      },
      null,
      2,
    ),
  );

  // --- Blocks: blockstates, models, items, recipes ---
  const blockSpecs: Array<{ slug: string; textures: Record<string, string>; recipe: object }> = [
    {
      slug: 'charter_lectern',
      textures: {
        top: `${modId}:block/charter_lectern_top`,
        bottom: `${modId}:block/charter_lectern_side`,
        front: `${modId}:block/charter_lectern_front`,
        side: `${modId}:block/charter_lectern_side`,
      },
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: ['GBG', ' L ', 'PPP'],
        key: { G: 'minecraft:gold_ingot', B: 'minecraft:book', L: 'minecraft:lectern', P: 'minecraft:dark_oak_planks' },
        result: { id: `${modId}:charter_lectern`, count: 1 },
      },
    },
    {
      slug: 'house_signpost',
      textures: { all: `${modId}:block/house_signpost` },
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: [' P ', ' S ', ' S '],
        key: { P: 'minecraft:oak_sign', S: 'minecraft:stick' },
        result: { id: `${modId}:house_signpost`, count: 2 },
      },
    },
    {
      slug: 'festival_pole',
      textures: { all: `${modId}:block/festival_pole` },
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: [' R ', ' F ', ' F '],
        key: { R: 'minecraft:red_wool', F: 'minecraft:oak_fence' },
        result: { id: `${modId}:festival_pole`, count: 2 },
      },
    },
    {
      slug: 'oak_table',
      textures: { all: `${modId}:block/oak_table` },
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: ['PPP', 'S S'],
        key: { P: 'minecraft:oak_planks', S: 'minecraft:stick' },
        result: { id: `${modId}:oak_table`, count: 1 },
      },
    },
  ];

  const customBlockModels: Record<string, object> = {
    charter_lectern: {
      parent: 'minecraft:block/block',
      textures: {
        particle: `${modId}:block/charter_lectern_front`,
        top: `${modId}:block/charter_lectern_top`,
        front: `${modId}:block/charter_lectern_front`,
        side: `${modId}:block/charter_lectern_side`,
      },
      elements: [
        {
          name: 'base_plinth',
          from: [1, 0, 1],
          to: [15, 2, 15],
          faces: {
            north: { uv: [1, 13, 15, 16], texture: '#front' },
            south: { uv: [1, 13, 15, 16], texture: '#side' },
            east: { uv: [1, 13, 15, 16], texture: '#side' },
            west: { uv: [1, 13, 15, 16], texture: '#side' },
            up: { uv: [1, 1, 15, 15], texture: '#side' },
            down: { uv: [1, 1, 15, 15], texture: '#side', cullface: 'down' },
          },
        },
        {
          name: 'pedestal',
          from: [4, 2, 4],
          to: [12, 12, 12],
          faces: {
            north: { uv: [3, 3, 13, 13], texture: '#front' },
            south: { uv: [2, 3, 14, 13], texture: '#side' },
            east: { uv: [2, 3, 14, 13], texture: '#side' },
            west: { uv: [2, 3, 14, 13], texture: '#side' },
            up: { uv: [2, 2, 14, 14], texture: '#side' },
          },
        },
        {
          name: 'sloped_desk',
          from: [0, 11, 1],
          to: [16, 14, 15],
          rotation: { origin: [8, 12, 8], axis: 'x', angle: 22.5 },
          faces: {
            north: { uv: [0, 0, 16, 3], texture: '#side' },
            south: { uv: [0, 0, 16, 3], texture: '#side' },
            east: { uv: [1, 0, 15, 3], texture: '#side' },
            west: { uv: [1, 0, 15, 3], texture: '#side' },
            up: { uv: [0, 0, 16, 16], texture: '#top' },
            down: { uv: [0, 0, 16, 16], texture: '#side' },
          },
        },
      ],
    },
    oak_table: {
      parent: 'minecraft:block/block',
      textures: {
        particle: `${modId}:block/oak_table`,
        top: `${modId}:block/oak_table`,
      },
      elements: [
        {
          name: 'tabletop',
          from: [0, 13, 0],
          to: [16, 16, 16],
          faces: {
            north: { uv: [0, 0, 16, 3], texture: '#top' },
            south: { uv: [0, 0, 16, 3], texture: '#top' },
            east: { uv: [0, 0, 16, 3], texture: '#top' },
            west: { uv: [0, 0, 16, 3], texture: '#top' },
            up: { uv: [0, 0, 16, 16], texture: '#top' },
            down: { uv: [0, 0, 16, 16], texture: '#top' },
          },
        },
        ...[
          [1, 1, 3, 3],
          [13, 1, 15, 3],
          [1, 13, 3, 15],
          [13, 13, 15, 15],
        ].map(([x0, z0, x1, z1], idx) => ({
          name: `leg_${idx}`,
          from: [x0, 0, z0],
          to: [x1, 13, z1],
          faces: {
            north: { uv: [0, 0, 2, 13], texture: '#top' },
            south: { uv: [0, 0, 2, 13], texture: '#top' },
            east: { uv: [0, 0, 2, 13], texture: '#top' },
            west: { uv: [0, 0, 2, 13], texture: '#top' },
            down: { uv: [0, 0, 2, 2], texture: '#top', cullface: 'down' },
          },
        })),
      ],
    },
    festival_pole: {
      parent: 'minecraft:block/block',
      textures: {
        particle: `${modId}:block/festival_pole`,
        pole: `${modId}:block/festival_pole`,
      },
      elements: [
        {
          name: 'base_plinth',
          from: [5, 0, 5],
          to: [11, 2, 11],
          faces: {
            north: { uv: [0, 14, 16, 16], texture: '#pole' },
            south: { uv: [0, 14, 16, 16], texture: '#pole' },
            east: { uv: [0, 14, 16, 16], texture: '#pole' },
            west: { uv: [0, 14, 16, 16], texture: '#pole' },
            up: { uv: [0, 14, 16, 16], texture: '#pole' },
            down: { uv: [0, 14, 16, 16], texture: '#pole', cullface: 'down' },
          },
        },
        {
          name: 'shaft',
          from: [6.5, 2, 6.5],
          to: [9.5, 14, 9.5],
          faces: {
            north: { uv: [3, 2, 13, 14], texture: '#pole' },
            south: { uv: [3, 2, 13, 14], texture: '#pole' },
            east: { uv: [3, 2, 13, 14], texture: '#pole' },
            west: { uv: [3, 2, 13, 14], texture: '#pole' },
          },
        },
        {
          name: 'finial',
          from: [5.5, 14, 5.5],
          to: [10.5, 16, 10.5],
          faces: {
            north: { uv: [0, 0, 16, 2], texture: '#pole' },
            south: { uv: [0, 0, 16, 2], texture: '#pole' },
            east: { uv: [0, 0, 16, 2], texture: '#pole' },
            west: { uv: [0, 0, 16, 2], texture: '#pole' },
            up: { uv: [0, 0, 16, 2], texture: '#pole' },
            down: { uv: [0, 0, 16, 2], texture: '#pole' },
          },
        },
        {
          name: 'ribbon_upper',
          from: [9.5, 10, 7.5],
          to: [15.5, 13.5, 8.5],
          faces: {
            north: { uv: [2, 2, 14, 6], texture: '#pole' },
            south: { uv: [2, 2, 14, 6], texture: '#pole' },
            east: { uv: [2, 2, 3, 6], texture: '#pole' },
            up: { uv: [2, 2, 14, 3], texture: '#pole' },
            down: { uv: [2, 5, 14, 6], texture: '#pole' },
          },
        },
        {
          name: 'ribbon_lower',
          from: [9.5, 6, 7.5],
          to: [14.5, 9, 8.5],
          faces: {
            north: { uv: [2, 7, 14, 11], texture: '#pole' },
            south: { uv: [2, 7, 14, 11], texture: '#pole' },
            east: { uv: [2, 7, 3, 11], texture: '#pole' },
            up: { uv: [2, 7, 14, 8], texture: '#pole' },
            down: { uv: [2, 10, 14, 11], texture: '#pole' },
          },
        },
      ],
    },
    house_signpost: {
      parent: 'minecraft:block/block',
      textures: {
        particle: `${modId}:block/house_signpost`,
        sign: `${modId}:block/house_signpost`,
      },
      elements: [
        {
          name: 'footing',
          from: [5, 0, 5],
          to: [11, 2, 11],
          faces: {
            north: { uv: [0, 14, 16, 16], texture: '#sign' },
            south: { uv: [0, 14, 16, 16], texture: '#sign' },
            east: { uv: [0, 14, 16, 16], texture: '#sign' },
            west: { uv: [0, 14, 16, 16], texture: '#sign' },
            up: { uv: [0, 0, 16, 2], texture: '#sign' },
            down: { uv: [0, 14, 16, 16], texture: '#sign', cullface: 'down' },
          },
        },
        {
          name: 'post',
          from: [7, 2, 7],
          to: [9, 15, 9],
          faces: {
            north: { uv: [0, 0, 2, 16], texture: '#sign' },
            south: { uv: [0, 0, 2, 16], texture: '#sign' },
            east: { uv: [0, 0, 2, 16], texture: '#sign' },
            west: { uv: [0, 0, 2, 16], texture: '#sign' },
            up: { uv: [0, 0, 2, 2], texture: '#sign' },
          },
        },
        {
          name: 'crossbar',
          from: [2, 12.5, 6.5],
          to: [14, 14.5, 9.5],
          faces: {
            north: { uv: [0, 0, 16, 2], texture: '#sign' },
            south: { uv: [0, 0, 16, 2], texture: '#sign' },
            east: { uv: [0, 0, 3, 2], texture: '#sign' },
            west: { uv: [0, 0, 3, 2], texture: '#sign' },
            up: { uv: [0, 0, 16, 2], texture: '#sign' },
            down: { uv: [0, 14, 16, 16], texture: '#sign' },
          },
        },
        {
          name: 'hanging_plaque',
          from: [2.5, 6, 7.2],
          to: [13.5, 12, 8.8],
          faces: {
            north: { uv: [0, 0, 16, 16], texture: '#sign' },
            south: { uv: [0, 0, 16, 16], texture: '#sign' },
            east: { uv: [0, 0, 2, 16], texture: '#sign' },
            west: { uv: [0, 0, 2, 16], texture: '#sign' },
            up: { uv: [0, 0, 16, 2], texture: '#sign' },
            down: { uv: [0, 14, 16, 16], texture: '#sign' },
          },
        },
      ],
    },
  };

  for (const b of blockSpecs) {
    add(
      `${assetsBase}/blockstates/${b.slug}.json`,
      'json',
      'config',
      `Blockstate for ${b.slug}.`,
      JSON.stringify({ variants: { '': { model: `${modId}:block/${b.slug}` } } }, null, 2),
    );
    const modelJson =
      customBlockModels[b.slug] ??
      (b.textures.all
        ? { parent: 'minecraft:block/cube_all', textures: { all: b.textures.all } }
        : {
            parent: 'minecraft:block/cube',
            textures: {
              particle: b.textures.front,
              north: b.textures.front,
              south: b.textures.side,
              east: b.textures.side,
              west: b.textures.side,
              up: b.textures.top,
              down: b.textures.bottom,
            },
          });
    add(
      `${assetsBase}/models/block/${b.slug}.json`,
      'json',
      'config',
      `Block model for ${b.slug}.`,
      JSON.stringify(modelJson, null, 2),
    );
    add(
      `${assetsBase}/models/item/${b.slug}.json`,
      'json',
      'config',
      `Item model for ${b.slug}.`,
      JSON.stringify({ parent: `${modId}:block/${b.slug}` }, null, 2),
    );
    add(
      `${assetsBase}/items/${b.slug}.json`,
      'json',
      'config',
      `MC 26.2 client item definition for ${b.slug}.`,
      JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:block/${b.slug}` } }, null, 2),
    );
    add(
      `${dataBase}/recipe/${b.slug}.json`,
      'json',
      'data',
      `Crafting recipe for ${b.slug}.`,
      JSON.stringify(b.recipe, null, 2),
    );
  }

  // --- Standalone Items ---
  const itemSpecs: Array<{ slug: string; recipe: object }> = [
    {
      slug: 'charter_book',
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: [' G ', 'PBP', ' G '],
        key: { G: 'minecraft:gold_nugget', P: 'minecraft:paper', B: 'minecraft:book' },
        result: { id: `${modId}:charter_book`, count: 1 },
      },
    },
    {
      slug: 'border_banner',
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: ['WW', 'WW', ' S'],
        key: { W: 'minecraft:blue_wool', S: 'minecraft:stick' },
        result: { id: `${modId}:border_banner`, count: 2 },
      },
    },
    {
      slug: 'claim_key',
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: ['G ', 'GI'],
        key: { G: 'minecraft:gold_ingot', I: 'minecraft:iron_nugget' },
        result: { id: `${modId}:claim_key`, count: 1 },
      },
    },
  ];

  for (const item of itemSpecs) {
    add(
      `${assetsBase}/models/item/${item.slug}.json`,
      'json',
      'config',
      `Item model for ${item.slug}.`,
      JSON.stringify({ parent: 'minecraft:item/generated', textures: { layer0: `${modId}:item/${item.slug}` } }, null, 2),
    );
    add(
      `${assetsBase}/items/${item.slug}.json`,
      'json',
      'config',
      `MC 26.2 client item definition for ${item.slug}.`,
      JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:item/${item.slug}` } }, null, 2),
    );
    add(
      `${dataBase}/recipe/${item.slug}.json`,
      'json',
      'data',
      `Crafting recipe for ${item.slug}.`,
      JSON.stringify(item.recipe, null, 2),
    );
  }

  // --- Patchouli-compatible complete Charter Guide Book JSON (optional Patchouli; standalone GUI works without it) ---
  const bookBase = `${dataBase}/patchouli_books/charter_book`;
  add(
    `${bookBase}/book.json`,
    'json',
    'data',
    'Patchouli book definition matching the standalone 8-page Village Charter Guide.',
    JSON.stringify(
      {
        name: 'Village Charter Guide',
        landing_text:
          'Complete field guide for Town Halls, territory borders, family door claims, festivals, and Charter crafting recipes.',
        version: 1,
        use_resource_pack: true,
        model: `${modId}:charter_book`,
        book_texture: 'patchouli:textures/gui/book_blue.png',
        creative_tab: 'minecraft:tools_and_utilities',
        show_progress: true,
      },
      null,
      2,
    ),
  );

  const charterCategories = [
    { id: 'overview', name: '1. Getting Started', description: 'Register your Town Hall, earn tiers, and grow borders.', icon: `${modId}:charter_lectern`, sortnum: 1 },
    { id: 'crafting', name: '2. Blocks & Recipes', description: 'All Charter blocks, furnishings, banners, and keys.', icon: `${modId}:charter_book`, sortnum: 2 },
    { id: 'governance', name: '3. Homes & Festivals', description: 'Claim family doors, celebrate festivals, and run commands.', icon: `${modId}:festival_pole`, sortnum: 3 },
  ];
  for (const cat of charterCategories) {
    add(
      `${bookBase}/en_us/categories/${cat.id}.json`,
      'json',
      'data',
      `Charter Guide category: ${cat.name}.`,
      JSON.stringify({ name: cat.name, description: cat.description, icon: cat.icon, sortnum: cat.sortnum }, null, 2),
    );
  }

  const charterEntries: Array<{ category: string; id: string; name: string; icon: string; sortnum: number; pages: object[] }> = [
    {
      category: 'overview',
      id: 'welcome',
      name: 'Welcome & Town Hall',
      icon: `${modId}:charter_lectern`,
      sortnum: 0,
      pages: [
        {
          type: 'patchouli:text',
          title: 'Village Charter & Life',
          text: 'Place a Charter Lectern in the center of your village to register it as a Town Hall. Right-click the lectern anytime to receive a live report showing tier, population, babies, jobs, beds, happiness, and border radius.',
        },
        {
          type: 'patchouli:crafting',
          recipe: `${modId}:charter_lectern`,
          text: 'The Charter Lectern grants you a Village Charter Book automatically the first time you place or use it.',
        },
        {
          type: 'patchouli:crafting',
          recipe: `${modId}:charter_book`,
          text: 'Craft a replacement Village Charter Book anytime if lost.',
        },
      ],
    },
    {
      category: 'overview',
      id: 'tier_progression',
      name: 'Tier Progression & Borders',
      icon: `${modId}:border_banner`,
      sortnum: 1,
      pages: [
        {
          type: 'patchouli:text',
          title: 'Settlement Tiers',
          text: `$(li)Hamlet (base): ${config.baseBorderRadius}m border radius$(li)Village (6+ pop & 6+ beds): +16m border$(li)Town (14+ pop & 14+ beds): +36m border$(li)City (26+ pop & 26+ beds): +64m border (capped at ${config.maxBorderRadius}m).`,
        },
        {
          type: 'patchouli:text',
          title: 'Happiness Formula',
          text: 'Happiness starts at 45%, adds +25% when beds match or exceed population, +4% per employed villager, and +3% per baby villager (capped at 100%).',
        },
      ],
    },
    {
      category: 'crafting',
      id: 'furnishings',
      name: 'Signposts, Tables & Banners',
      icon: `${modId}:oak_table`,
      sortnum: 0,
      pages: [
        { type: 'patchouli:crafting', recipe: `${modId}:house_signpost`, text: 'Mark claimed villager homes along streets.' },
        { type: 'patchouli:crafting', recipe: `${modId}:oak_table`, text: 'Furnish town halls, inns, and meeting rooms.' },
        { type: 'patchouli:crafting', recipe: `${modId}:border_banner`, text: 'Place around your town edge to mark territory.' },
      ],
    },
    {
      category: 'governance',
      id: 'homes_and_claims',
      name: 'Claiming Family Homes',
      icon: `${modId}:claim_key`,
      sortnum: 0,
      pages: [
        { type: 'patchouli:crafting', recipe: `${modId}:claim_key`, text: 'Craft a House Claim Key to assign or release villager doors.' },
        {
          type: 'patchouli:text',
          title: 'How Door Claims Work',
          text: 'Hold the House Claim Key and right-click any wooden door to claim it for a household (Oakridge, Meadowbrook, Sunhearth, Cobblecrest, Pinegate, or Honeywell). Right-click the same door again to release it.',
        },
      ],
    },
    {
      category: 'governance',
      id: 'festivals_and_commands',
      name: 'Festivals & Commands',
      icon: `${modId}:festival_pole`,
      sortnum: 1,
      pages: [
        { type: 'patchouli:crafting', recipe: `${modId}:festival_pole`, text: 'Right-click a Festival Pole to ring the bell and celebrate with fireworks.' },
        {
          type: 'patchouli:text',
          title: 'Festival Schedule',
          text: `Automatic Festival Days celebrate every ${config.festivalIntervalDays} in-game days during morning hours, with evening fireworks when enabled.`,
        },
        {
          type: 'patchouli:text',
          title: 'Commands',
          text: `$(li)/${modId} status — Live stats report$(li)/${modId} homes — Count claimed doors$(li)/${modId} borders — Pulse territory preview$(li)/${modId} festival start — Trigger a festival`,
        },
      ],
    },
  ];
  for (const entry of charterEntries) {
    add(
      `${bookBase}/en_us/entries/${entry.category}/${entry.id}.json`,
      'json',
      'data',
      `Charter Guide entry: ${entry.name}.`,
      JSON.stringify(
        {
          name: entry.name,
          category: `${modId}:${entry.category}`,
          icon: entry.icon,
          sortnum: entry.sortnum,
          pages: entry.pages,
        },
        null,
        2,
      ),
    );
  }

  return files;
}

