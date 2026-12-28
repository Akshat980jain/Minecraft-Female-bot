import type { WorldModConfig } from '../types/expansionMods';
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
 * **Village World & Weather** (`villageworld`), combining:
 * 1. Road & Bridge Planner (Surveyor's Post, Road Lantern, Directional Signpost, dirt->cobble road upgrades, timber bridges)
 * 2. Pet & Barnkeeper Villagers (Feed Trough workstation, Barnkeeper profession + custom skin, animal herding, named pets)
 * 3. Dynamic Weather & Seasons Life (Storm Umbrella item, rain/snow comfort, dusk lantern glow, campfire huddling)
 */
export function generateWorldModFiles(config: WorldModConfig): GeneratedFile[] {
  const modId = sanitizeExpansionModId(config.modId, 'villageworld');
  const pkg = sanitizeExpansionPackage(config.packageName, 'com.example.villageworld');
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
    'GitHub Actions workflow compiling the standalone villageworld JAR.',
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
    'Build and in-game usage guide for Village World & Weather.',
    `# ${config.modName} (\`${modId}\`)

Standalone Fabric **${config.minecraftVersion}** mod combining **Road & Bridge Planner**, **Pet & Barnkeeper Villagers**, and **Dynamic Weather & Seasons Life**.

## Included Blocks, Items & Profession
- **Surveyor's Post** (\`${modId}:surveyors_post\`) — Right-click to upgrade nearby dirt paths into cobblestone/stone-brick roads, span shallow water with timber bridges, and place Road Lanterns.
- **Road Lantern** (\`${modId}:road_lantern\`) — Warm glowing village street lamp (light level 15).
- **Directional Signpost** (\`${modId}:directional_signpost\`) — Decorative wooden village trail signpost.
- **Feed Trough** (\`${modId}:feed_trough\`) — Job-site workstation that turns an unemployed villager into a **Barnkeeper**!
- **Barnkeeper Villager** — Custom 64×64 straw-hat & leather-apron skin; keeps nearby farm animals calm near the trough and names stray village cats/dogs.
- **Storm Umbrella** (\`${modId}:umbrella\`) — Right-click during rain/thunderstorms to shelter yourself with a brief weather comfort boost and rain-deflect particles.

## Commands
- \`/${modId} roads upgrade\` — Upgrades dirt paths around you to stone roads & places street lanterns.
- \`/${modId} barnkeeper herd\` — Gently guides nearby animals toward the nearest Feed Trough or your position.
- \`/${modId} weather status\` — Reports current weather, time of day, and active shelter/lantern rules.

## Build
Run \`./gradlew build\` (Java ${config.javaTarget} / Gradle 9.5.0) or push to GitHub to build via \`.github/workflows/build.yml\`.
`,
  );

  // --- Manifest & Mixins ---
  add(
    `${resBase}/fabric.mod.json`,
    'json',
    'config',
    'Fabric mod metadata manifest with Barnkeeper renderer mixins.',
    JSON.stringify(
      {
        schemaVersion: 1,
        id: modId,
        version: '${version}',
        name: config.modName,
        description:
          'Standalone Road & Bridge Planner, Pet & Barnkeeper Villagers, and Dynamic Weather & Seasons Life for Minecraft 26.2.',
        authors: ['VillagerMod Studio'],
        license: 'MIT',
        icon: `assets/${modId}/icon.png`,
        environment: '*',
        entrypoints: {
          main: [`${pkg}.VillageWorldMod`],
          client: [`${pkg}.WorldClient`],
        },
        mixins: [`${modId}.mixins.json`],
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

  add(
    `${resBase}/${modId}.mixins.json`,
    'json',
    'mixin',
    'Mixin config rendering the custom Barnkeeper villager skin cleanly.',
    JSON.stringify(
      {
        required: true,
        minVersion: '0.8',
        package: `${pkg}.mixin`,
        compatibilityLevel: `JAVA_${config.javaTarget}`,
        client: ['BarnkeeperRendererMixin', 'BarnkeeperOverlayMixin'],
        injectors: {
          defaultRequire: 1,
        },
      },
      null,
      2,
    ),
  );

  // --- POI Job-Site Tag ---
  add(
    `${resBase}/data/minecraft/tags/point_of_interest_type/acquirable_job_site.json`,
    'json',
    'data',
    'Allows unemployed villagers to claim the Feed Trough and become Barnkeepers.',
    JSON.stringify(
      {
        replace: false,
        values: [`${modId}:barnkeeper_poi`],
      },
      null,
      2,
    ),
  );

  // --- Java Sources ---
  add(
    `${javaBase}/VillageWorldMod.java`,
    'java',
    'common',
    'Main entrypoint registering blocks, Barnkeeper profession, ticks, and commands.',
    `package ${pkg};

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.event.player.UseEntityCallback;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuProvider;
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

public final class VillageWorldMod implements ModInitializer {
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_ROAD_UPGRADES = ${config.enableRoadUpgrades};
    public static final boolean ENABLE_RIVER_BRIDGES = ${config.enableRiverBridges};
    public static final boolean ENABLE_STREET_LANTERNS = ${config.enableStreetLanterns};
    public static final int LANTERN_SPACING = ${config.lanternSpacing};
    public static final boolean ENABLE_BARNKEEPER = ${config.enableBarnkeeperProfession};
    public static final boolean ENABLE_ANIMAL_HERDING = ${config.enableAnimalHerding};
    public static boolean ENABLE_NAMED_PETS = ${config.enableNamedVillagePets};
    public static int HERD_RADIUS = ${config.herdRadius};
    public static final boolean ENABLE_WEATHER_OUTFITS = ${config.enableWeatherOutfits};
    public static final boolean ENABLE_STORM_UMBRELLAS = ${config.enableStormUmbrellas};
    public static final boolean ENABLE_DUSK_LANTERNS = ${config.enableDuskLanterns};
    public static final boolean ENABLE_FIREPLACE_HUDDLING = ${config.enableFireplaceHuddling};

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    public static void openBarnkeeperPanel(ServerLevel level, ServerPlayer sp, BlockPos anchor, int entityId) {
        int animals = BarnkeeperService.countNearbyLivestock(level, anchor);
        String weather = level.isThundering() ? "Thunderstorm" : (level.isRaining() ? "Rain" : "Clear");
        String umbrella = ENABLE_STORM_UMBRELLAS ? "Umbrella ON" : "Umbrella OFF";
        var payload = new ModScreenHandlers.BarnkeeperPayload(
            anchor,
            entityId,
            animals,
            HERD_RADIUS,
            ENABLE_NAMED_PETS,
            weather + " / " + umbrella
        );
        sp.openMenu(new ExtendedMenuProvider<ModScreenHandlers.BarnkeeperPayload>() {
            @Override
            public ModScreenHandlers.BarnkeeperPayload getScreenOpeningData(ServerPlayer player) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal("Barnkeeper Field Desk");
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player player) {
                return new BarnkeeperScreenHandler(syncId, inv, payload);
            }
        });
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC ${config.minecraftVersion})", "${config.modName}", MOD_ID);
        ModBlocks.register();
        if (ENABLE_BARNKEEPER) {
            ModProfessions.register();
        }
        ModScreenHandlers.register();
        ModPayloads.registerServer();

        UseEntityCallback.EVENT.register((player, level, hand, entity, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            if (!(entity instanceof Villager villager)) return InteractionResult.PASS;
            if (villager.getVillagerData().profession().is(ModProfessions.BARNKEEPER_KEY)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openBarnkeeperPanel(serverLevel, sp, villager.blockPosition(), villager.getId());
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            if (ENABLE_ROAD_UPGRADES && level.getBlockState(pos).is(ModBlocks.SURVEYORS_POST)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    RoadPlannerService.planRoadsAround(serverLevel, pos, sp);
                }
                return InteractionResult.SUCCESS;
            }
            if (ENABLE_ANIMAL_HERDING && level.getBlockState(pos).is(ModBlocks.FEED_TROUGH)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openBarnkeeperPanel(serverLevel, sp, pos, -1);
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long ticks = server.getTickCount();
            if (ticks % 100 != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                BarnkeeperService.tickLevel(level, ticks);
                WeatherLifeService.tickLevel(level, ticks);
            }
        });

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            VillageWorldCommand.register(dispatcher)
        );
    }
}
`,
  );

  add(
    `${javaBase}/WorldClient.java`,
    'java',
    'client',
    'Client entrypoint registering the Barnkeeper Field Desk screen.',
    `package ${pkg};

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.gui.screens.MenuScreens;

public final class WorldClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.BARNKEEPER_HANDLER, BarnkeeperScreen::new);
    }
}
`,
  );

  add(
    `${javaBase}/ModScreenHandlers.java`,
    'java',
    'common',
    'Registers ExtendedMenuType for Barnkeeper Field Desk panel.',
    `package ${pkg};

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public static MenuType<BarnkeeperScreenHandler> BARNKEEPER_HANDLER;

    private ModScreenHandlers() {}

    public static void register() {
        BARNKEEPER_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWorldMod.id("barnkeeper_panel"),
            new ExtendedMenuType<>(BarnkeeperScreenHandler::new, BarnkeeperPayload.STREAM_CODEC)
        );
    }

    public record BarnkeeperPayload(
        BlockPos anchor,
        int entityId,
        int animalCount,
        int herdRadius,
        boolean namedPetsEnabled,
        String weatherStatus
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, BarnkeeperPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeInt(p.animalCount);
                    buf.writeInt(p.herdRadius);
                    buf.writeBoolean(p.namedPetsEnabled);
                    buf.writeUtf(p.weatherStatus, 64);
                },
                buf -> new BarnkeeperPayload(
                    buf.readBlockPos(),
                    buf.readInt(),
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
    'Serverbound payloads for Barnkeeper herding, pet naming, and Road & Bridge survey actions.',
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

    public record WorldActionC2S(BlockPos anchor, int entityId, String action, int value) implements CustomPacketPayload {
        public static final Type<WorldActionC2S> TYPE = new Type<>(VillageWorldMod.id("world_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WorldActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeUtf(p.action, 32);
                    buf.writeInt(p.value);
                },
                buf -> new WorldActionC2S(buf.readBlockPos(), buf.readInt(), buf.readUtf(32), buf.readInt())
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(WorldActionC2S.TYPE, WorldActionC2S.CODEC);
        ServerPlayNetworking.registerGlobalReceiver(WorldActionC2S.TYPE, (pkt, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> {
                switch (pkt.action()) {
                    case "herd" -> {
                        BarnkeeperService.herdAnimalsToward(level, pkt.anchor(), player);
                        VillageWorldMod.openBarnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "herd_radius" -> {
                        VillageWorldMod.HERD_RADIUS = Math.max(10, Math.min(36, VillageWorldMod.HERD_RADIUS + pkt.value()));
                        VillageWorldMod.openBarnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "toggle_pets" -> {
                        VillageWorldMod.ENABLE_NAMED_PETS = !VillageWorldMod.ENABLE_NAMED_PETS;
                        VillageWorldMod.openBarnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "survey_roads" -> {
                        RoadPlannerService.planRoadsAround(level, pkt.anchor(), player);
                        VillageWorldMod.openBarnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    default -> {}
                }
            });
        });
    }
}
`,
  );

  add(
    `${javaBase}/BarnkeeperScreenHandler.java`,
    'java',
    'common',
    'Container menu backing Barnkeeper Field Desk and 9-slot Feed & Lead tray.',
    `package ${pkg};

import net.minecraft.world.Container;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;

public final class BarnkeeperScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.BarnkeeperPayload snapshot;
    public final Container feedTray = new SimpleContainer(9);

    public BarnkeeperScreenHandler(int syncId, Inventory playerInv, ModScreenHandlers.BarnkeeperPayload payload) {
        super(ModScreenHandlers.BARNKEEPER_HANDLER, syncId);
        this.snapshot = payload;

        for (int col = 0; col < 9; col++) {
            this.addSlot(new Slot(this.feedTray, col, 29 + col * 18, 108));
        }
        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                this.addSlot(new Slot(playerInv, col + row * 9 + 9, 29 + col * 18, 138 + row * 18));
            }
        }
        for (int col = 0; col < 9; col++) {
            this.addSlot(new Slot(playerInv, col, 29 + col * 18, 196));
        }
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        ItemStack copy = ItemStack.EMPTY;
        Slot slot = this.slots.get(index);
        if (slot != null && slot.hasItem()) {
            ItemStack stack = slot.getItem();
            copy = stack.copy();
            if (index < 9) {
                if (!this.moveItemStackTo(stack, 9, this.slots.size(), true)) {
                    return ItemStack.EMPTY;
                }
            } else if (!this.moveItemStackTo(stack, 0, 9, false)) {
                return ItemStack.EMPTY;
            }
            if (stack.isEmpty()) {
                slot.setByPlayer(ItemStack.EMPTY);
            } else {
                slot.setChanged();
            }
        }
        return copy;
    }

    @Override
    public boolean stillValid(Player player) {
        return true;
    }

    @Override
    public void removed(Player player) {
        super.removed(player);
        this.clearContainer(player, this.feedTray);
    }
}
`,
  );

  add(
    `${javaBase}/BarnkeeperScreen.java`,
    'java',
    'client',
    'Forest Green & Parchment Barnkeeper Field Desk GUI with herding, survey trigger, and 9-slot Feed & Lead tray.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class BarnkeeperScreen extends AbstractContainerScreen<BarnkeeperScreenHandler> {
    public BarnkeeperScreen(BarnkeeperScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 220, 220);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.BarnkeeperPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(Component.literal("-"), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "herd_radius", -2))
        ).bounds(x + 128, y + 36, 20, 16).build());
        this.addRenderableWidget(Button.builder(Component.literal("+"), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "herd_radius", 2))
        ).bounds(x + 190, y + 36, 20, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Named Pets: " + (s.namedPetsEnabled() ? "ON" : "OFF")), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "toggle_pets", 0))
        ).bounds(x + 10, y + 56, 102, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Herd Animals"), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "herd", 0))
        ).bounds(x + 10, y + 76, 98, 18).build());
        this.addRenderableWidget(Button.builder(Component.literal("Survey Roads"), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "survey_roads", 0))
        ).bounds(x + 112, y + 76, 98, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.BarnkeeperPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF2B6F4B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF2F0E8);
        graphics.fill(x, y, x + this.imageWidth, y + 18, 0xFF2B6F4B);
        graphics.fill(x, y + 17, x + this.imageWidth, y + 19, 0xFFC59B3B);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF475248);

        graphics.text(this.font, "Barnkeeper Field Desk", x + 10, y + 5, 0xFFF4F7F2, false);
        graphics.text(this.font, "Livestock Nearby: " + s.animalCount(), x + 10, y + 24, 0xFF243026, false);
        graphics.text(this.font, "Herd Radius:", x + 10, y + 40, 0xFF243026, false);
        graphics.text(this.font, s.herdRadius() + "m", x + 158, y + 40, 0xFF2B6F4B, false);
        graphics.text(this.font, s.weatherStatus(), x + 116, y + 60, 0xFF4B6155, false);
        graphics.text(this.font, "Feed & Lead Tray", x + 29, y + 98, 0xFF4E5B50, false);
        graphics.text(this.font, "Inventory", x + 29, y + 128, 0xFF4E5B50, false);

        for (int col = 0; col < 9; col++) {
            drawSlotFrame(graphics, x + 28 + col * 18, y + 107);
        }
        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                drawSlotFrame(graphics, x + 28 + col * 18, y + 137 + row * 18);
            }
        }
        for (int col = 0; col < 9; col++) {
            drawSlotFrame(graphics, x + 28 + col * 18, y + 195);
        }
    }

    private void drawSlotFrame(GuiGraphicsExtractor graphics, int sx, int sy) {
        graphics.fill(sx, sy, sx + 18, sy + 18, 0xFF7B857C);
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFE2E6DD);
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
    'Registers Surveyor Post, Road Lantern, Directional Signpost, Feed Trough, and Umbrella item.',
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

public final class ModBlocks {
    public static final ResourceKey<Block> SURVEYORS_POST_KEY = blockKey("surveyors_post");
    public static final ResourceKey<Block> ROAD_LANTERN_KEY = blockKey("road_lantern");
    public static final ResourceKey<Block> DIRECTIONAL_SIGNPOST_KEY = blockKey("directional_signpost");
    public static final ResourceKey<Block> FEED_TROUGH_KEY = blockKey("feed_trough");

    public static final Block SURVEYORS_POST = registerBlock(
        SURVEYORS_POST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(SURVEYORS_POST_KEY).strength(2.4f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block ROAD_LANTERN = registerBlock(
        ROAD_LANTERN_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.LANTERN).setId(ROAD_LANTERN_KEY).strength(2.0f).noOcclusion().lightLevel(state -> 15).sound(SoundType.LANTERN))
    );
    public static final Block DIRECTIONAL_SIGNPOST = registerBlock(
        DIRECTIONAL_SIGNPOST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_FENCE).setId(DIRECTIONAL_SIGNPOST_KEY).strength(1.8f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block FEED_TROUGH = registerBlock(
        FEED_TROUGH_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.COMPOSTER).setId(FEED_TROUGH_KEY).strength(2.2f).noOcclusion().sound(SoundType.WOOD))
    );

    public static final Item SURVEYORS_POST_ITEM = registerBlockItem("surveyors_post", SURVEYORS_POST);
    public static final Item ROAD_LANTERN_ITEM = registerBlockItem("road_lantern", ROAD_LANTERN);
    public static final Item DIRECTIONAL_SIGNPOST_ITEM = registerBlockItem("directional_signpost", DIRECTIONAL_SIGNPOST);
    public static final Item FEED_TROUGH_ITEM = registerBlockItem("feed_trough", FEED_TROUGH);

    public static final ResourceKey<Item> UMBRELLA_KEY = itemKey("umbrella");
    public static final Item UMBRELLA = Registry.register(
        BuiltInRegistries.ITEM,
        UMBRELLA_KEY,
        new UmbrellaItem(new Item.Properties().setId(UMBRELLA_KEY).stacksTo(1))
    );

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, VillageWorldMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, VillageWorldMod.id(name));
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

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            VillageWorldMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + VillageWorldMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(SURVEYORS_POST_ITEM))
                .displayItems((parameters, output) -> {
                    output.accept(SURVEYORS_POST_ITEM);
                    output.accept(ROAD_LANTERN_ITEM);
                    output.accept(DIRECTIONAL_SIGNPOST_ITEM);
                    output.accept(FEED_TROUGH_ITEM);
                    output.accept(UMBRELLA);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(out -> {
            out.accept(SURVEYORS_POST_ITEM);
            out.accept(ROAD_LANTERN_ITEM);
            out.accept(DIRECTIONAL_SIGNPOST_ITEM);
            out.accept(FEED_TROUGH_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(out ->
            out.accept(UMBRELLA)
        );
    }
}
`,
  );

  add(
    `${javaBase}/ModProfessions.java`,
    'java',
    'common',
    'Registers the Barnkeeper villager profession linked to the Feed Trough POI.',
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
    public static final ResourceKey<PoiType> BARNKEEPER_POI_KEY =
        ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, VillageWorldMod.id("barnkeeper_poi"));
    public static final ResourceKey<VillagerProfession> BARNKEEPER_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, VillageWorldMod.id("barnkeeper"));

    public static PoiType BARNKEEPER_POI;
    public static VillagerProfession BARNKEEPER;

    public static void register() {
        BARNKEEPER_POI = PoiHelper.register(
            VillageWorldMod.id("barnkeeper_poi"),
            1, 1,
            ModBlocks.FEED_TROUGH
        );
        BARNKEEPER = Registry.register(
            BuiltInRegistries.VILLAGER_PROFESSION,
            BARNKEEPER_KEY,
            new VillagerProfession(
                Component.translatable("entity.minecraft.villager.${modId}.barnkeeper"),
                holder -> holder.is(BARNKEEPER_POI_KEY),
                holder -> holder.is(BARNKEEPER_POI_KEY),
                ImmutableSet.of(),
                ImmutableSet.of(),
                SoundEvents.VILLAGER_WORK_FARMER,
                Int2ObjectMaps.emptyMap()
            )
        );
    }
}
`,
  );

  add(
    `${javaBase}/UmbrellaItem.java`,
    'java',
    'common',
    'Storm Umbrella item sheltering the player during rain and thunderstorms.',
    `package ${pkg};

import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class UmbrellaItem extends Item {
    public UmbrellaItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel) {
            if (level.isRaining()) {
                player.addEffect(new MobEffectInstance(MobEffects.SPEED, 200, 0, true, false));
                serverLevel.sendParticles(ParticleTypes.SPLASH, player.getX(), player.getY() + 2.2, player.getZ(), 10, 0.45, 0.1, 0.45, 0.04);
                player.sendSystemMessage(Component.literal("§b[Umbrella] §fSheltered from the rain — brisk walking speed granted."));
            } else {
                player.sendSystemMessage(Component.literal("§e[Umbrella] §fSkies are clear right now. Hold it when storms roll in!"));
            }
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  add(
    `${javaBase}/RoadPlannerService.java`,
    'java',
    'common',
    'Upgrades dirt/grass paths to cobblestone roads, builds simple timber bridges, and adds street lanterns.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

public final class RoadPlannerService {
    private RoadPlannerService() {}

    public static void planRoadsAround(ServerLevel level, BlockPos center, ServerPlayer player) {
        int radius = 12;
        int upgraded = 0;
        int bridges = 0;
        int lanterns = 0;
        int spacing = Math.max(4, VillageWorldMod.LANTERN_SPACING);

        for (int dx = -radius; dx <= radius; dx++) {
            for (int dz = -radius; dz <= radius; dz++) {
                if (Math.abs(dx) + Math.abs(dz) > radius + 4) continue;
                for (int dy = -2; dy <= 2; dy++) {
                    BlockPos pos = center.offset(dx, dy, dz);
                    BlockState state = level.getBlockState(pos);
                    if (state.is(Blocks.DIRT_PATH)) {
                        BlockState road = ((dx + dz) % 2 == 0)
                            ? Blocks.COBBLESTONE.defaultBlockState()
                            : Blocks.STONE_BRICKS.defaultBlockState();
                        level.setBlock(pos, road, 3);
                        upgraded++;
                        if (VillageWorldMod.ENABLE_STREET_LANTERNS
                            && Math.abs(dx) % spacing == 0
                            && Math.abs(dz) % spacing == 0
                            && level.isEmptyBlock(pos.above())
                            && level.isEmptyBlock(pos.above(2))) {
                            level.setBlock(pos.above(), Blocks.OAK_FENCE.defaultBlockState(), 3);
                            level.setBlock(pos.above(2), ModBlocks.ROAD_LANTERN.defaultBlockState(), 3);
                            lanterns++;
                        }
                    } else if (VillageWorldMod.ENABLE_RIVER_BRIDGES
                        && dy == -1
                        && (Math.abs(dx) <= 1 || Math.abs(dz) <= 1)
                        && state.is(Blocks.WATER)
                        && level.isEmptyBlock(pos.above())) {
                        level.setBlock(pos.above(), Blocks.OAK_PLANKS.defaultBlockState(), 3);
                        bridges++;
                    }
                }
            }
        }

        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, center.getX() + 0.5, center.getY() + 1.5, center.getZ() + 0.5, 10, 1.0, 0.5, 1.0, 0.04);
        if (player != null) {
            player.sendSystemMessage(Component.literal(
                "§a[Road Planner] §fUpgraded §e" + upgraded + "§f path blocks, added §e" + bridges + "§f bridge planks, and placed §e" + lanterns + "§f road lanterns."
            ));
        }
    }
}
`,
  );

  add(
    `${javaBase}/BarnkeeperService.java`,
    'java',
    'common',
    'Herds farm animals toward Feed Troughs and gives stray village pets warm names.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.animal.Animal;
import net.minecraft.world.phys.AABB;
import java.util.List;

public final class BarnkeeperService {
    private static final String[] PET_NAMES = {
        "Milo", "Biscuit", "Clover", "Barnaby", "Daisy", "Pippin", "Willow", "Pepper"
    };

    private BarnkeeperService() {}

    public static int countNearbyLivestock(ServerLevel level, BlockPos target) {
        AABB box = new AABB(target).inflate(VillageWorldMod.HERD_RADIUS, 8, VillageWorldMod.HERD_RADIUS);
        int count = 0;
        for (Animal animal : level.getEntitiesOfClass(Animal.class, box)) {
            if (isFarmLivestock(animal)) count++;
        }
        return count;
    }

    public static void herdAnimalsToward(ServerLevel level, BlockPos target, ServerPlayer player) {
        AABB box = new AABB(target).inflate(VillageWorldMod.HERD_RADIUS, 8, VillageWorldMod.HERD_RADIUS);
        List<Animal> animals = level.getEntitiesOfClass(Animal.class, box);
        int herded = 0;
        int named = 0;
        for (Animal animal : animals) {
            if (isFarmLivestock(animal)) {
                animal.getNavigation().moveTo(target.getX() + 0.5, target.getY() + 0.2, target.getZ() + 0.5, 1.15);
                herded++;
            } else if (VillageWorldMod.ENABLE_NAMED_PETS && isVillagePet(animal) && !animal.hasCustomName()) {
                String name = PET_NAMES[Math.abs(animal.getUUID().hashCode()) % PET_NAMES.length];
                animal.setCustomName(Component.literal(name));
                animal.setCustomNameVisible(false);
                named++;
            }
        }
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, target.getX() + 0.5, target.getY() + 1.0, target.getZ() + 0.5, 8, 0.6, 0.3, 0.6, 0.02);
        if (player != null) {
            player.sendSystemMessage(Component.literal(
                "§a[Barnkeeper] §fGuided §e" + herded + "§f farm animals toward the Feed Trough"
                    + (named > 0 ? " and named §e" + named + "§f village pets!" : ".")
            ));
        }
    }

    public static void tickLevel(ServerLevel level, long ticks) {
        if (!VillageWorldMod.ENABLE_NAMED_PETS || ticks % 600 != 0) return;
        for (ServerPlayer player : level.players()) {
            AABB box = new AABB(player.blockPosition()).inflate(18, 6, 18);
            for (Animal animal : level.getEntitiesOfClass(Animal.class, box)) {
                if (isVillagePet(animal) && !animal.hasCustomName()) {
                    String name = PET_NAMES[Math.abs(animal.getUUID().hashCode()) % PET_NAMES.length];
                    animal.setCustomName(Component.literal(name));
                }
            }
        }
    }

    private static boolean isFarmLivestock(Animal a) {
        EntityType<?> t = a.getType();
        return t == EntityTypes.SHEEP || t == EntityTypes.COW || t == EntityTypes.CHICKEN || t == EntityTypes.PIG;
    }

    private static boolean isVillagePet(Animal a) {
        EntityType<?> t = a.getType();
        return t == EntityTypes.CAT || t == EntityTypes.WOLF;
    }
}
`,
  );

  add(
    `${javaBase}/WeatherLifeService.java`,
    'java',
    'common',
    'Adds dusk lantern sparkle and campfire/storm comfort behavior for nearby villagers.',
    `package ${pkg};

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.AABB;

public final class WeatherLifeService {
    private WeatherLifeService() {}

    public static void tickLevel(ServerLevel level, long ticks) {
        long timeOfDay = level.getOverworldClockTime() % 24000L;
        boolean duskOrNight = timeOfDay >= 12000L && timeOfDay <= 23000L;
        boolean raining = level.isRaining();
        if (!duskOrNight && !raining) return;

        for (ServerPlayer player : level.players()) {
            BlockPos center = player.blockPosition();
            if (VillageWorldMod.ENABLE_DUSK_LANTERNS && duskOrNight && ticks % 200 == 0) {
                level.sendParticles(ParticleTypes.FLAME, center.getX() + 0.5, center.getY() + 2.0, center.getZ() + 0.5, 1, 2.5, 0.8, 2.5, 0.01);
            }
            if (VillageWorldMod.ENABLE_FIREPLACE_HUDDLING && raining && ticks % 200 == 0) {
                BlockPos campfire = findNearbyCampfire(level, center, 10);
                if (campfire != null) {
                    AABB box = new AABB(campfire).inflate(12, 5, 12);
                    for (Villager v : level.getEntitiesOfClass(Villager.class, box)) {
                        if (!v.isSleeping()) {
                            v.getNavigation().moveTo(campfire.getX() + 1.5, campfire.getY(), campfire.getZ() + 1.5, 0.65);
                        }
                    }
                }
            }
        }
    }

    private static BlockPos findNearbyCampfire(ServerLevel level, BlockPos center, int radius) {
        for (int dx = -radius; dx <= radius; dx += 2) {
            for (int dz = -radius; dz <= radius; dz += 2) {
                for (int dy = -2; dy <= 2; dy++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    if (level.getBlockState(p).is(Blocks.CAMPFIRE)) return p;
                }
            }
        }
        return null;
    }
}
`,
  );

  add(
    `${javaBase}/VillageWorldCommand.java`,
    'java',
    'common',
    'Registers /villageworld roads, barnkeeper, and weather commands.',
    `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class VillageWorldCommand {
    private VillageWorldCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(VillageWorldMod.MOD_ID)
            .then(Commands.literal("roads").then(Commands.literal("upgrade").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                RoadPlannerService.planRoadsAround(ctx.getSource().getLevel(), player.blockPosition(), player);
                return 1;
            })))
            .then(Commands.literal("barnkeeper").then(Commands.literal("herd").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                BarnkeeperService.herdAnimalsToward(ctx.getSource().getLevel(), player.blockPosition(), player);
                return 1;
            })))
            .then(Commands.literal("weather").then(Commands.literal("status").executes(ctx -> {
                ServerLevel level = ctx.getSource().getLevel();
                String wx = level.isThundering() ? "Thunderstorm" : (level.isRaining() ? "Rain" : "Clear");
                long time = level.getOverworldClockTime() % 24000L;
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§b[Village World] §fWeather: §e" + wx + " §7| Time: §f" + time + " ticks"
                        + " §7| Umbrella Shield: §a" + (VillageWorldMod.ENABLE_STORM_UMBRELLAS ? "ON" : "OFF")
                        + " §7| Dusk Lanterns: §a" + (VillageWorldMod.ENABLE_DUSK_LANTERNS ? "ON" : "OFF")
                ), false);
                return 1;
            })))
        );
    }
}
`,
  );

  // --- Client Mixins for Barnkeeper custom skin ---
  add(
    `${javaBase}/mixin/BarnkeeperRendererMixin.java`,
    'java',
    'mixin',
    'Applies the custom straw-hat Barnkeeper texture (barnkeeper.png) cleanly.',
    `package ${pkg}.mixin;

import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.resources.Identifier;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import ${pkg}.ModProfessions;
import ${pkg}.VillageWorldMod;

@Mixin(VillagerRenderer.class)
public abstract class BarnkeeperRendererMixin {
    @Unique private static final Identifier BARNKEEPER_TEX = VillageWorldMod.id("textures/entity/barnkeeper.png");

    @Inject(method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;)Lnet/minecraft/resources/Identifier;", at = @At("HEAD"), cancellable = true)
    private void villageWorld$swapBarnkeeperTex(VillagerRenderState state, CallbackInfoReturnable<Identifier> cir) {
        if (state.villagerData != null && state.villagerData.profession().is(ModProfessions.BARNKEEPER_KEY)) {
            cir.setReturnValue(BARNKEEPER_TEX);
        }
    }
}
`,
  );

  add(
    `${javaBase}/mixin/BarnkeeperOverlayMixin.java`,
    'java',
    'mixin',
    'Hides vanilla profession robes on Barnkeepers so the custom skin renders sharply.',
    `package ${pkg}.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.layers.VillagerProfessionLayer;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import net.minecraft.client.renderer.entity.state.VillagerDataHolderRenderState;
import net.minecraft.world.entity.npc.villager.VillagerData;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import ${pkg}.ModProfessions;

@Mixin(VillagerProfessionLayer.class)
public abstract class BarnkeeperOverlayMixin {
    @Inject(
        method = "submit(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;ILnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V",
        at = @At("HEAD"),
        cancellable = true
    )
    private void villageWorld$hideOverlay(
        PoseStack poseStack,
        SubmitNodeCollector submitNodeCollector,
        int lightCoords,
        LivingEntityRenderState state,
        float yRot,
        float xRot,
        CallbackInfo ci
    ) {
        if (state instanceof VillagerDataHolderRenderState holder) {
            VillagerData data = holder.getVillagerData();
            if (data != null && data.profession().is(ModProfessions.BARNKEEPER_KEY)) {
                ci.cancel();
            }
        }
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
        [`itemGroup.${modId}.main`]: 'Village World',
        [`block.${modId}.surveyors_post`]: "Surveyor's Post",
        [`item.${modId}.surveyors_post`]: "Surveyor's Post",
        [`block.${modId}.road_lantern`]: 'Road Lantern',
        [`item.${modId}.road_lantern`]: 'Road Lantern',
        [`block.${modId}.directional_signpost`]: 'Directional Signpost',
        [`item.${modId}.directional_signpost`]: 'Directional Signpost',
        [`block.${modId}.feed_trough`]: 'Feed Trough',
        [`item.${modId}.feed_trough`]: 'Feed Trough',
        [`item.${modId}.umbrella`]: 'Storm Umbrella',
        [`entity.minecraft.villager.${modId}.barnkeeper`]: 'Barnkeeper',
      },
      null,
      2,
    ),
  );

  // --- Blocks: blockstates, models, items, recipes ---
  const blockSpecs: Array<{ slug: string; textures: Record<string, string>; recipe: object }> = [
    {
      slug: 'surveyors_post',
      textures: {
        top: `${modId}:block/surveyors_post_top`,
        bottom: `${modId}:block/surveyors_post_side`,
        side: `${modId}:block/surveyors_post_side`,
      },
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: [' C ', ' P ', ' S '],
        key: { C: 'minecraft:compass', P: 'minecraft:oak_planks', S: 'minecraft:cobblestone' },
        result: { id: `${modId}:surveyors_post`, count: 1 },
      },
    },
    {
      slug: 'road_lantern',
      textures: { all: `${modId}:block/road_lantern` },
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: [' I ', ' L ', ' S '],
        key: { I: 'minecraft:iron_nugget', L: 'minecraft:lantern', S: 'minecraft:oak_fence' },
        result: { id: `${modId}:road_lantern`, count: 2 },
      },
    },
    {
      slug: 'directional_signpost',
      textures: { all: `${modId}:block/directional_signpost` },
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: ['PS', ' S', ' S'],
        key: { P: 'minecraft:oak_sign', S: 'minecraft:stick' },
        result: { id: `${modId}:directional_signpost`, count: 2 },
      },
    },
    {
      slug: 'feed_trough',
      textures: {
        top: `${modId}:block/feed_trough_top`,
        bottom: `${modId}:block/feed_trough_side`,
        side: `${modId}:block/feed_trough_side`,
      },
      recipe: {
        type: 'minecraft:crafting_shaped',
        pattern: ['PWP', 'PPP'],
        key: { P: 'minecraft:oak_planks', W: 'minecraft:wheat' },
        result: { id: `${modId}:feed_trough`, count: 1 },
      },
    },
  ];

  const customBlockModels: Record<string, object> = {
    feed_trough: {
      parent: 'minecraft:block/block',
      textures: {
        particle: `${modId}:block/feed_trough_side`,
        top: `${modId}:block/feed_trough_top`,
        side: `${modId}:block/feed_trough_side`,
      },
      elements: [
        {
          name: 'basin_floor',
          from: [1, 4, 3],
          to: [15, 6, 13],
          faces: {
            north: { uv: [1, 13, 15, 16], texture: '#side' },
            south: { uv: [1, 13, 15, 16], texture: '#side' },
            east: { uv: [3, 13, 13, 16], texture: '#side' },
            west: { uv: [3, 13, 13, 16], texture: '#side' },
            up: { uv: [1, 3, 15, 13], texture: '#top' },
            down: { uv: [1, 3, 15, 13], texture: '#side' },
          },
        },
        {
          name: 'hay_fill',
          from: [2, 6, 4],
          to: [14, 9, 12],
          faces: {
            up: { uv: [2, 4, 14, 12], texture: '#top' },
          },
        },
        {
          name: 'wall_north',
          from: [0, 5, 2],
          to: [16, 11, 4],
          faces: {
            north: { uv: [0, 1, 16, 12], texture: '#side' },
            south: { uv: [0, 1, 16, 12], texture: '#side' },
            east: { uv: [0, 1, 2, 12], texture: '#side' },
            west: { uv: [0, 1, 2, 12], texture: '#side' },
            up: { uv: [0, 0, 16, 2], texture: '#side' },
            down: { uv: [0, 0, 16, 2], texture: '#side' },
          },
        },
        {
          name: 'wall_south',
          from: [0, 5, 12],
          to: [16, 11, 14],
          faces: {
            north: { uv: [0, 1, 16, 12], texture: '#side' },
            south: { uv: [0, 1, 16, 12], texture: '#side' },
            east: { uv: [0, 1, 2, 12], texture: '#side' },
            west: { uv: [0, 1, 2, 12], texture: '#side' },
            up: { uv: [0, 0, 16, 2], texture: '#side' },
            down: { uv: [0, 0, 16, 2], texture: '#side' },
          },
        },
        {
          name: 'wall_west',
          from: [0, 5, 4],
          to: [2, 11, 12],
          faces: {
            east: { uv: [4, 1, 12, 12], texture: '#side' },
            west: { uv: [4, 1, 12, 12], texture: '#side' },
            up: { uv: [0, 4, 2, 12], texture: '#side' },
            down: { uv: [0, 4, 2, 12], texture: '#side' },
          },
        },
        {
          name: 'wall_east',
          from: [14, 5, 4],
          to: [16, 11, 12],
          faces: {
            east: { uv: [4, 1, 12, 12], texture: '#side' },
            west: { uv: [4, 1, 12, 12], texture: '#side' },
            up: { uv: [14, 4, 16, 12], texture: '#side' },
            down: { uv: [14, 4, 16, 12], texture: '#side' },
          },
        },
        ...[
          [1, 2, 3, 4],
          [13, 2, 15, 4],
          [1, 12, 3, 14],
          [13, 12, 15, 14],
        ].map(([x0, z0, x1, z1], idx) => ({
          name: `leg_${idx}`,
          from: [x0, 0, z0],
          to: [x1, 5, z1],
          faces: {
            north: { uv: [0, 12, 2, 16], texture: '#side' },
            south: { uv: [0, 12, 2, 16], texture: '#side' },
            east: { uv: [0, 12, 2, 16], texture: '#side' },
            west: { uv: [0, 12, 2, 16], texture: '#side' },
            down: { uv: [0, 0, 2, 2], texture: '#side', cullface: 'down' },
          },
        })),
      ],
    },
    surveyors_post: {
      parent: 'minecraft:block/block',
      textures: {
        particle: `${modId}:block/surveyors_post_side`,
        top: `${modId}:block/surveyors_post_top`,
        side: `${modId}:block/surveyors_post_side`,
      },
      elements: [
        {
          name: 'cobble_footing',
          from: [2, 0, 2],
          to: [14, 4, 14],
          faces: {
            north: { uv: [2, 12, 14, 16], texture: '#side' },
            south: { uv: [2, 12, 14, 16], texture: '#side' },
            east: { uv: [2, 12, 14, 16], texture: '#side' },
            west: { uv: [2, 12, 14, 16], texture: '#side' },
            up: { uv: [2, 2, 14, 14], texture: '#side' },
            down: { uv: [2, 2, 14, 14], texture: '#side', cullface: 'down' },
          },
        },
        {
          name: 'oak_pedestal',
          from: [4, 4, 4],
          to: [12, 13, 12],
          faces: {
            north: { uv: [4, 3, 12, 12], texture: '#side' },
            south: { uv: [4, 3, 12, 12], texture: '#side' },
            east: { uv: [4, 3, 12, 12], texture: '#side' },
            west: { uv: [4, 3, 12, 12], texture: '#side' },
          },
        },
        {
          name: 'compass_table',
          from: [1, 13, 1],
          to: [15, 16, 15],
          faces: {
            north: { uv: [1, 0, 15, 3], texture: '#side' },
            south: { uv: [1, 0, 15, 3], texture: '#side' },
            east: { uv: [1, 0, 15, 3], texture: '#side' },
            west: { uv: [1, 0, 15, 3], texture: '#side' },
            up: { uv: [0, 0, 16, 16], texture: '#top' },
            down: { uv: [1, 1, 15, 15], texture: '#side' },
          },
        },
      ],
    },
    road_lantern: {
      parent: 'minecraft:block/block',
      textures: {
        particle: `${modId}:block/road_lantern`,
        lamp: `${modId}:block/road_lantern`,
        wood: `${modId}:block/surveyors_post_side`,
      },
      elements: [
        {
          name: 'base',
          from: [5, 0, 5],
          to: [11, 2, 11],
          faces: {
            north: { uv: [2, 12, 14, 16], texture: '#wood' },
            south: { uv: [2, 12, 14, 16], texture: '#wood' },
            east: { uv: [2, 12, 14, 16], texture: '#wood' },
            west: { uv: [2, 12, 14, 16], texture: '#wood' },
            up: { uv: [2, 12, 14, 16], texture: '#wood' },
            down: { uv: [2, 12, 14, 16], texture: '#wood', cullface: 'down' },
          },
        },
        {
          name: 'post',
          from: [6.5, 2, 6.5],
          to: [9.5, 11, 9.5],
          faces: {
            north: { uv: [4, 4, 12, 12], texture: '#wood' },
            south: { uv: [4, 4, 12, 12], texture: '#wood' },
            east: { uv: [4, 4, 12, 12], texture: '#wood' },
            west: { uv: [4, 4, 12, 12], texture: '#wood' },
          },
        },
        {
          name: 'lantern_glass',
          from: [4.5, 11, 4.5],
          to: [11.5, 15, 11.5],
          faces: {
            north: { uv: [2, 2, 14, 14], texture: '#lamp' },
            south: { uv: [2, 2, 14, 14], texture: '#lamp' },
            east: { uv: [2, 2, 14, 14], texture: '#lamp' },
            west: { uv: [2, 2, 14, 14], texture: '#lamp' },
            down: { uv: [0, 0, 16, 16], texture: '#lamp' },
          },
        },
        {
          name: 'cap',
          from: [4, 15, 4],
          to: [12, 16, 12],
          faces: {
            north: { uv: [0, 0, 16, 2], texture: '#lamp' },
            south: { uv: [0, 0, 16, 2], texture: '#lamp' },
            east: { uv: [0, 0, 16, 2], texture: '#lamp' },
            west: { uv: [0, 0, 16, 2], texture: '#lamp' },
            up: { uv: [0, 0, 16, 2], texture: '#lamp' },
            down: { uv: [0, 0, 16, 2], texture: '#lamp' },
          },
        },
      ],
    },
    directional_signpost: {
      parent: 'minecraft:block/block',
      textures: {
        particle: `${modId}:block/directional_signpost`,
        sign: `${modId}:block/directional_signpost`,
        wood: `${modId}:block/surveyors_post_side`,
      },
      elements: [
        {
          name: 'footing',
          from: [5, 0, 5],
          to: [11, 2, 11],
          faces: {
            north: { uv: [2, 12, 14, 16], texture: '#wood' },
            south: { uv: [2, 12, 14, 16], texture: '#wood' },
            east: { uv: [2, 12, 14, 16], texture: '#wood' },
            west: { uv: [2, 12, 14, 16], texture: '#wood' },
            up: { uv: [2, 12, 14, 16], texture: '#wood' },
            down: { uv: [2, 12, 14, 16], texture: '#wood', cullface: 'down' },
          },
        },
        {
          name: 'post',
          from: [6.5, 2, 6.5],
          to: [9.5, 16, 9.5],
          faces: {
            north: { uv: [4, 4, 12, 12], texture: '#wood' },
            south: { uv: [4, 4, 12, 12], texture: '#wood' },
            east: { uv: [4, 4, 12, 12], texture: '#wood' },
            west: { uv: [4, 4, 12, 12], texture: '#wood' },
            up: { uv: [4, 4, 12, 12], texture: '#wood' },
          },
        },
        {
          name: 'arrow_upper',
          from: [7, 11, 5.5],
          to: [15.5, 14, 7.5],
          faces: {
            north: { uv: [1, 3, 15, 7], texture: '#sign' },
            south: { uv: [1, 3, 15, 7], texture: '#sign' },
            east: { uv: [13, 3, 15, 7], texture: '#sign' },
            up: { uv: [1, 3, 15, 4], texture: '#sign' },
            down: { uv: [1, 6, 15, 7], texture: '#sign' },
          },
        },
        {
          name: 'arrow_lower',
          from: [0.5, 7, 8.5],
          to: [9, 10, 10.5],
          faces: {
            north: { uv: [1, 9, 15, 13], texture: '#sign' },
            south: { uv: [1, 9, 15, 13], texture: '#sign' },
            west: { uv: [1, 9, 3, 13], texture: '#sign' },
            up: { uv: [1, 9, 15, 10], texture: '#sign' },
            down: { uv: [1, 12, 15, 13], texture: '#sign' },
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
            parent: 'minecraft:block/cube_top',
            textures: {
              top: b.textures.top,
              bottom: b.textures.bottom,
              side: b.textures.side,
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

  // --- Umbrella Item ---
  add(
    `${assetsBase}/models/item/umbrella.json`,
    'json',
    'config',
    'Item model for Storm Umbrella.',
    JSON.stringify({ parent: 'minecraft:item/generated', textures: { layer0: `${modId}:item/umbrella` } }, null, 2),
  );
  add(
    `${assetsBase}/items/umbrella.json`,
    'json',
    'config',
    'MC 26.2 client item definition for Storm Umbrella.',
    JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:item/umbrella` } }, null, 2),
  );
  add(
    `${dataBase}/recipe/umbrella.json`,
    'json',
    'data',
    'Crafting recipe for Storm Umbrella.',
    JSON.stringify(
      {
        type: 'minecraft:crafting_shaped',
        pattern: ['RRR', ' S ', ' S '],
        key: { R: 'minecraft:red_wool', S: 'minecraft:stick' },
        result: { id: `${modId}:umbrella`, count: 1 },
      },
      null,
      2,
    ),
  );

  return files;
}
