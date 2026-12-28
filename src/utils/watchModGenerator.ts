import type { WatchModConfig } from '../types/expansionMods';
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
 * **Village Watch & Hearth** (`villagewatch`), combining:
 * 1. Village Watch & Patrols (Guard Post POI, Watch Captain skin, Training Dummy, dusk patrols & Watch Horn alerts)
 * 2. Tavern & Hearth (Hearth Kettle POI, Innkeeper skin, warm Hearth Stew buffs & evening gatherings)
 * 3. Market & Notice Board (bounty & shift Notice Board, market bell chimes & caravan restocks)
 */
export function generateWatchModFiles(config: WatchModConfig): GeneratedFile[] {
  const modId = sanitizeExpansionModId(config.modId, 'villagewatch');
  const pkg = sanitizeExpansionPackage(config.packageName, 'com.example.villagewatch');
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
    'GitHub Actions workflow compiling the standalone villagewatch JAR.',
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
    'Build and in-game usage guide for Village Watch & Hearth.',
    `# ${config.modName} (\`${modId}\`)

Standalone Fabric **${config.minecraftVersion}** mod combining **Village Watch & Patrols**, **Tavern & Hearth**, and **Market Notice Board**.

## Included Blocks, Items & Professions
- **Guard Post** (\`${modId}:guard_post\`) — Job-site workstation turning an unemployed villager into a **Watch Captain**!
- **Training Dummy** (\`${modId}:training_dummy\`) — Sparring post where guards drill at dawn.
- **Hearth Kettle** (\`${modId}:hearth_kettle\`) — Job-site workstation turning an unemployed villager into a **Tavern Innkeeper**!
- **Notice Board** (\`${modId}:notice_board\`) — Right-click to inspect active guard shifts, bounty postings, and tavern specials.
- **Watch Horn** (\`${modId}:watch_horn\`) — Right-click to sound the watch rally chime and alert nearby defenders.
- **Hearth Stew** (\`${modId}:hearth_stew\`) — Warm tavern meal granting comfort and regeneration after storms.
- **Custom 64×64 Villager Skins** — \`watch_captain.png\` (burgundy surcoat & steel helm) and \`innkeeper.png\` (amber vest & linen apron).

## Commands
- \`/${modId} status\` — Reports active patrol radius, hearth warmth duration, and nearby watch/tavern staff.
- \`/${modId} horn\` — Sounds the watch horn rally alert around your village.
- \`/${modId} board\` — Prints today's guard shift, bounty note, and Hearth Stew special.

## Build
Run \`./gradlew build\` (Java ${config.javaTarget} / Gradle 9.5.0) or push to GitHub to build via \`.github/workflows/build.yml\`.
`,
  );

  // --- Manifest & Mixins ---
  add(
    `${resBase}/fabric.mod.json`,
    'json',
    'config',
    'Fabric mod metadata manifest with Watch Captain & Innkeeper mixins.',
    JSON.stringify(
      {
        schemaVersion: 1,
        id: modId,
        version: '${version}',
        name: config.modName,
        description:
          'Standalone Village Watch patrols, Tavern Innkeeper hearth stews, and Notice Board bounties for Minecraft 26.2.',
        authors: ['VillagerMod Studio'],
        license: 'MIT',
        icon: `assets/${modId}/icon.png`,
        environment: '*',
        entrypoints: {
          main: [`${pkg}.VillageWatchMod`],
          client: [`${pkg}.WatchClient`],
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
    'Mixin config rendering custom Watch Captain and Tavern Innkeeper skins.',
    JSON.stringify(
      {
        required: true,
        minVersion: '0.8',
        package: `${pkg}.mixin`,
        compatibilityLevel: `JAVA_${config.javaTarget}`,
        client: ['WatchVillagerRendererMixin', 'WatchVillagerOverlayMixin'],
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
    'Allows unemployed villagers to claim the Guard Post or Hearth Kettle.',
    JSON.stringify(
      {
        replace: false,
        values: [`${modId}:watch_captain_poi`, `${modId}:innkeeper_poi`],
      },
      null,
      2,
    ),
  );

  // --- Java Sources ---
  add(
    `${javaBase}/VillageWatchMod.java`,
    'java',
    'common',
    'Main entrypoint registering blocks, Watch Captain & Innkeeper professions, ticks, and commands.',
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

public final class VillageWatchMod implements ModInitializer {
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_GUARD_PROFESSION = ${config.enableGuardProfession};
    public static boolean ENABLE_DUSK_PATROLS = ${config.enableDuskPatrols};
    public static final boolean ENABLE_RAID_HORN = ${config.enableRaidHornAlerts};
    public static boolean ENABLE_TRAINING_SPARRING = ${config.enableTrainingSparring};
    public static int PATROL_RADIUS = ${config.patrolRadius};
    public static final boolean ENABLE_INNKEEPER_PROFESSION = ${config.enableInnkeeperProfession};
    public static final boolean ENABLE_HEARTH_STEW_BUFFS = ${config.enableHearthStewBuffs};
    public static boolean ENABLE_EVENING_GATHERINGS = ${config.enableEveningGatherings};
    public static int STEW_WARMTH_SECONDS = ${config.stewWarmthSeconds};
    public static final boolean ENABLE_NOTICE_BOARD = ${config.enableNoticeBoardBounties};
    public static final boolean ENABLE_MARKET_BELL = ${config.enableMarketBellChimes};
    public static final boolean ENABLE_CARAVAN_RESTOCKS = ${config.enableCaravanRestocks};

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    public static void openWatchCaptainPanel(ServerLevel level, ServerPlayer sp, BlockPos anchor, int entityId) {
        int garrison = WatchPatrolService.countNearbyGuards(level, anchor);
        var payload = new ModScreenHandlers.WatchCaptainPayload(
            anchor,
            entityId,
            garrison,
            PATROL_RADIUS,
            ENABLE_DUSK_PATROLS,
            ENABLE_TRAINING_SPARRING
        );
        sp.openMenu(new ExtendedMenuProvider<ModScreenHandlers.WatchCaptainPayload>() {
            @Override
            public ModScreenHandlers.WatchCaptainPayload getScreenOpeningData(ServerPlayer player) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal("Watch Captain Command");
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player player) {
                return new WatchCaptainScreenHandler(syncId, inv, payload);
            }
        });
    }

    public static void openInnkeeperPanel(ServerLevel level, ServerPlayer sp, BlockPos anchor, int entityId) {
        int warmed = TavernHearthService.countNearbyVillagers(level, anchor);
        String caravanStatus = ENABLE_CARAVAN_RESTOCKS ? "Active (Next restock at dusk)" : "Paused";
        var payload = new ModScreenHandlers.InnkeeperPayload(
            anchor,
            entityId,
            warmed,
            STEW_WARMTH_SECONDS,
            ENABLE_EVENING_GATHERINGS,
            caravanStatus
        );
        sp.openMenu(new ExtendedMenuProvider<ModScreenHandlers.InnkeeperPayload>() {
            @Override
            public ModScreenHandlers.InnkeeperPayload getScreenOpeningData(ServerPlayer player) {
                return payload;
            }

            @Override
            public Component getDisplayName() {
                return Component.literal("Tavern Innkeeper Pantry");
            }

            @Override
            public AbstractContainerMenu createMenu(int syncId, Inventory inv, Player player) {
                return new InnkeeperScreenHandler(syncId, inv, payload);
            }
        });
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC ${config.minecraftVersion})", "${config.modName}", MOD_ID);
        ModBlocks.register();
        if (ENABLE_GUARD_PROFESSION || ENABLE_INNKEEPER_PROFESSION) {
            ModProfessions.register();
        }
        ModScreenHandlers.register();
        ModPayloads.registerServer();

        UseEntityCallback.EVENT.register((player, level, hand, entity, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            if (!(entity instanceof Villager villager)) return InteractionResult.PASS;
            if (villager.getVillagerData().profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openWatchCaptainPanel(serverLevel, sp, villager.blockPosition(), villager.getId());
                }
                return InteractionResult.SUCCESS;
            }
            if (villager.getVillagerData().profession().is(ModProfessions.INNKEEPER_KEY)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openInnkeeperPanel(serverLevel, sp, villager.blockPosition(), villager.getId());
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            if (level.getBlockState(pos).is(ModBlocks.GUARD_POST)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openWatchCaptainPanel(serverLevel, sp, pos, -1);
                }
                return InteractionResult.SUCCESS;
            }
            if (level.getBlockState(pos).is(ModBlocks.HEARTH_KETTLE)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    openInnkeeperPanel(serverLevel, sp, pos, -1);
                }
                return InteractionResult.SUCCESS;
            }
            if (ENABLE_NOTICE_BOARD && level.getBlockState(pos).is(ModBlocks.NOTICE_BOARD)) {
                if (!level.isClientSide() && player instanceof ServerPlayer sp) {
                    TavernHearthService.sendNoticeBoardDigest(sp, level.getOverworldClockTime());
                }
                return InteractionResult.SUCCESS;
            }
            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long ticks = server.getTickCount();
            if (ticks % 120 != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                WatchPatrolService.tickLevel(level, ticks);
                TavernHearthService.tickLevel(level, ticks);
            }
        });

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            VillageWatchCommand.register(dispatcher)
        );
    }
}
`,
  );

  add(
    `${javaBase}/WatchClient.java`,
    'java',
    'client',
    'Client entrypoint registering Watch Captain and Tavern Innkeeper GUI screens.',
    `package ${pkg};

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.gui.screens.MenuScreens;

public final class WatchClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.WATCH_CAPTAIN_HANDLER, WatchCaptainScreen::new);
        MenuScreens.register(ModScreenHandlers.INNKEEPER_HANDLER, InnkeeperScreen::new);
    }
}
`,
  );

  add(
    `${javaBase}/ModScreenHandlers.java`,
    'java',
    'common',
    'Registers ExtendedMenuTypes for Watch Captain Command and Tavern Innkeeper Pantry.',
    `package ${pkg};

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public static MenuType<WatchCaptainScreenHandler> WATCH_CAPTAIN_HANDLER;
    public static MenuType<InnkeeperScreenHandler> INNKEEPER_HANDLER;

    private ModScreenHandlers() {}

    public static void register() {
        WATCH_CAPTAIN_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWatchMod.id("watch_captain_panel"),
            new ExtendedMenuType<>(WatchCaptainScreenHandler::new, WatchCaptainPayload.STREAM_CODEC)
        );
        INNKEEPER_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWatchMod.id("innkeeper_panel"),
            new ExtendedMenuType<>(InnkeeperScreenHandler::new, InnkeeperPayload.STREAM_CODEC)
        );
    }

    public record WatchCaptainPayload(
        BlockPos anchor,
        int entityId,
        int garrisonCount,
        int patrolRadius,
        boolean duskPatrols,
        boolean sparringEnabled
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, WatchCaptainPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeInt(p.garrisonCount);
                    buf.writeInt(p.patrolRadius);
                    buf.writeBoolean(p.duskPatrols);
                    buf.writeBoolean(p.sparringEnabled);
                },
                buf -> new WatchCaptainPayload(
                    buf.readBlockPos(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readBoolean(),
                    buf.readBoolean()
                )
            );
    }

    public record InnkeeperPayload(
        BlockPos anchor,
        int entityId,
        int warmedCount,
        int stewWarmthSeconds,
        boolean eveningGatherings,
        String caravanStatus
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, InnkeeperPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeInt(p.warmedCount);
                    buf.writeInt(p.stewWarmthSeconds);
                    buf.writeBoolean(p.eveningGatherings);
                    buf.writeUtf(p.caravanStatus, 64);
                },
                buf -> new InnkeeperPayload(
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
    'Serverbound payloads handling Watch Captain and Tavern Innkeeper GUI controls.',
    `package ${pkg};

import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;

public final class ModPayloads {
    private ModPayloads() {}

    public record WatchActionC2S(BlockPos anchor, int entityId, String action, int value) implements CustomPacketPayload {
        public static final Type<WatchActionC2S> TYPE = new Type<>(VillageWatchMod.id("watch_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WatchActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeUtf(p.action, 32);
                    buf.writeInt(p.value);
                },
                buf -> new WatchActionC2S(buf.readBlockPos(), buf.readInt(), buf.readUtf(32), buf.readInt())
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(WatchActionC2S.TYPE, WatchActionC2S.CODEC);
        ServerPlayNetworking.registerGlobalReceiver(WatchActionC2S.TYPE, (pkt, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> {
                switch (pkt.action()) {
                    case "rally" -> {
                        WatchPatrolService.rallyGuardsNear(level, pkt.anchor(), player, false);
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "horn" -> {
                        if (!SoundEvents.GOAT_HORN_SOUND_VARIANTS.isEmpty()) {
                            level.playSound(null, pkt.anchor(), SoundEvents.GOAT_HORN_SOUND_VARIANTS.get(0).value(), SoundSource.PLAYERS, 1.0f, 1.0f);
                        }
                        level.sendParticles(ParticleTypes.NOTE, pkt.anchor().getX() + 0.5, pkt.anchor().getY() + 2.0, pkt.anchor().getZ() + 0.5, 8, 0.8, 0.3, 0.8, 0.05);
                        WatchPatrolService.rallyGuardsNear(level, pkt.anchor(), player, true);
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "patrol_radius" -> {
                        VillageWatchMod.PATROL_RADIUS = Math.max(12, Math.min(48, VillageWatchMod.PATROL_RADIUS + pkt.value()));
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "toggle_dusk" -> {
                        VillageWatchMod.ENABLE_DUSK_PATROLS = !VillageWatchMod.ENABLE_DUSK_PATROLS;
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "toggle_sparring" -> {
                        VillageWatchMod.ENABLE_TRAINING_SPARRING = !VillageWatchMod.ENABLE_TRAINING_SPARRING;
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "serve_warmth" -> {
                        TavernHearthService.serveWarmthAround(level, pkt.anchor(), player);
                        VillageWatchMod.openInnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "stew_duration" -> {
                        VillageWatchMod.STEW_WARMTH_SECONDS = Math.max(10, Math.min(180, VillageWatchMod.STEW_WARMTH_SECONDS + pkt.value()));
                        VillageWatchMod.openInnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "toggle_gathering" -> {
                        VillageWatchMod.ENABLE_EVENING_GATHERINGS = !VillageWatchMod.ENABLE_EVENING_GATHERINGS;
                        VillageWatchMod.openInnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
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
    `${javaBase}/WatchCaptainScreenHandler.java`,
    'java',
    'common',
    'Container menu backing Watch Captain Command panel and 9-slot Gear Supply tray.',
    `package ${pkg};

import net.minecraft.world.Container;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;

public final class WatchCaptainScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.WatchCaptainPayload snapshot;
    public final Container gearTray = new SimpleContainer(9);

    public WatchCaptainScreenHandler(int syncId, Inventory playerInv, ModScreenHandlers.WatchCaptainPayload payload) {
        super(ModScreenHandlers.WATCH_CAPTAIN_HANDLER, syncId);
        this.snapshot = payload;

        for (int col = 0; col < 9; col++) {
            this.addSlot(new Slot(this.gearTray, col, 29 + col * 18, 108));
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
        this.clearContainer(player, this.gearTray);
    }
}
`,
  );

  add(
    `${javaBase}/WatchCaptainScreen.java`,
    'java',
    'client',
    'Crimson & Steel Watch Captain Command GUI with garrison controls and 9-slot Gear Supply tray.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class WatchCaptainScreen extends AbstractContainerScreen<WatchCaptainScreenHandler> {
    public WatchCaptainScreen(WatchCaptainScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 220, 220);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WatchCaptainPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(Component.literal("-"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "patrol_radius", -4))
        ).bounds(x + 128, y + 36, 20, 16).build());
        this.addRenderableWidget(Button.builder(Component.literal("+"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "patrol_radius", 4))
        ).bounds(x + 190, y + 36, 20, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Dusk: " + (s.duskPatrols() ? "ON" : "OFF")), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "toggle_dusk", 0))
        ).bounds(x + 10, y + 56, 98, 16).build());
        this.addRenderableWidget(Button.builder(Component.literal("Sparring: " + (s.sparringEnabled() ? "ON" : "OFF")), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "toggle_sparring", 0))
        ).bounds(x + 112, y + 56, 98, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Rally Guards"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "rally", 0))
        ).bounds(x + 10, y + 76, 98, 18).build());
        this.addRenderableWidget(Button.builder(Component.literal("Raise Horn"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "horn", 0))
        ).bounds(x + 112, y + 76, 98, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WatchCaptainPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF7B2424);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF2ECE4);
        graphics.fill(x, y, x + this.imageWidth, y + 18, 0xFF7B2424);
        graphics.fill(x, y + 17, x + this.imageWidth, y + 19, 0xFFD9AE43);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF4A3F35);

        graphics.text(this.font, "Watch Captain Command", x + 10, y + 5, 0xFFF4F1EA, false);
        graphics.text(this.font, "Garrison Nearby: " + s.garrisonCount() + " Watch Captain" + (s.garrisonCount() == 1 ? "" : "s"), x + 10, y + 24, 0xFF2B221D, false);
        graphics.text(this.font, "Patrol Radius:", x + 10, y + 40, 0xFF2B221D, false);
        graphics.text(this.font, s.patrolRadius() + "m", x + 158, y + 40, 0xFF7B2424, false);
        graphics.text(this.font, "Gear Supply Tray", x + 29, y + 98, 0xFF5A4E44, false);
        graphics.text(this.font, "Inventory", x + 29, y + 128, 0xFF5A4E44, false);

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
        graphics.fill(sx, sy, sx + 18, sy + 18, 0xFF8B8074);
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFE3DACF);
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
    `${javaBase}/InnkeeperScreenHandler.java`,
    'java',
    'common',
    'Container menu backing Tavern Innkeeper Pantry panel and 9-slot Pantry Ingredient tray.',
    `package ${pkg};

import net.minecraft.world.Container;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;

public final class InnkeeperScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.InnkeeperPayload snapshot;
    public final Container pantryTray = new SimpleContainer(9);

    public InnkeeperScreenHandler(int syncId, Inventory playerInv, ModScreenHandlers.InnkeeperPayload payload) {
        super(ModScreenHandlers.INNKEEPER_HANDLER, syncId);
        this.snapshot = payload;

        for (int col = 0; col < 9; col++) {
            this.addSlot(new Slot(this.pantryTray, col, 29 + col * 18, 108));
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
        this.clearContainer(player, this.pantryTray);
    }
}
`,
  );

  add(
    `${javaBase}/InnkeeperScreen.java`,
    'java',
    'client',
    'Warm Amber Tavern Innkeeper Pantry GUI with warmth controls and 9-slot Pantry Ingredient tray.',
    `package ${pkg};

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class InnkeeperScreen extends AbstractContainerScreen<InnkeeperScreenHandler> {
    public InnkeeperScreen(InnkeeperScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 220, 220);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.InnkeeperPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(Component.literal("-"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "stew_duration", -10))
        ).bounds(x + 128, y + 36, 20, 16).build());
        this.addRenderableWidget(Button.builder(Component.literal("+"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "stew_duration", 10))
        ).bounds(x + 190, y + 36, 20, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Gatherings: " + (s.eveningGatherings() ? "ON" : "OFF")), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "toggle_gathering", 0))
        ).bounds(x + 10, y + 56, 106, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Serve Warmth"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "serve_warmth", 0))
        ).bounds(x + 10, y + 76, 198, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.InnkeeperPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF9C521A);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF7F0E3);
        graphics.fill(x, y, x + this.imageWidth, y + 18, 0xFF9C521A);
        graphics.fill(x, y + 17, x + this.imageWidth, y + 19, 0xFFE3B14B);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF5A4633);

        graphics.text(this.font, "Tavern Innkeeper Pantry", x + 10, y + 5, 0xFFFFF8EC, false);
        graphics.text(this.font, "Locals Nearby: " + s.warmedCount() + " villager" + (s.warmedCount() == 1 ? "" : "s"), x + 10, y + 24, 0xFF33261B, false);
        graphics.text(this.font, "Stew Warmth:", x + 10, y + 40, 0xFF33261B, false);
        graphics.text(this.font, s.stewWarmthSeconds() + "s", x + 158, y + 40, 0xFF9C521A, false);
        graphics.text(this.font, s.caravanStatus(), x + 120, y + 60, 0xFF6B5A49, false);
        graphics.text(this.font, "Pantry Ingredient Tray", x + 29, y + 98, 0xFF5A4E44, false);
        graphics.text(this.font, "Inventory", x + 29, y + 128, 0xFF5A4E44, false);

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
        graphics.fill(sx, sy, sx + 18, sy + 18, 0xFF8B8074);
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFE9E0D2);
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
    'Registers Guard Post, Training Dummy, Hearth Kettle, Notice Board, Watch Horn, and Hearth Stew.',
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
    public static final ResourceKey<Block> GUARD_POST_KEY = blockKey("guard_post");
    public static final ResourceKey<Block> TRAINING_DUMMY_KEY = blockKey("training_dummy");
    public static final ResourceKey<Block> HEARTH_KETTLE_KEY = blockKey("hearth_kettle");
    public static final ResourceKey<Block> NOTICE_BOARD_KEY = blockKey("notice_board");

    public static final Block GUARD_POST = registerBlock(
        GUARD_POST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(GUARD_POST_KEY).strength(2.6f).noOcclusion().lightLevel(state -> 12).sound(SoundType.WOOD))
    );
    public static final Block TRAINING_DUMMY = registerBlock(
        TRAINING_DUMMY_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.HAY_BLOCK).setId(TRAINING_DUMMY_KEY).strength(1.6f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block HEARTH_KETTLE = registerBlock(
        HEARTH_KETTLE_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.CAULDRON).setId(HEARTH_KETTLE_KEY).strength(2.5f).noOcclusion().lightLevel(state -> 13).sound(SoundType.METAL))
    );
    public static final Block NOTICE_BOARD = registerBlock(
        NOTICE_BOARD_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(NOTICE_BOARD_KEY).strength(2.0f).noOcclusion().sound(SoundType.WOOD))
    );

    public static final Item GUARD_POST_ITEM = registerBlockItem("guard_post", GUARD_POST);
    public static final Item TRAINING_DUMMY_ITEM = registerBlockItem("training_dummy", TRAINING_DUMMY);
    public static final Item HEARTH_KETTLE_ITEM = registerBlockItem("hearth_kettle", HEARTH_KETTLE);
    public static final Item NOTICE_BOARD_ITEM = registerBlockItem("notice_board", NOTICE_BOARD);

    public static final ResourceKey<Item> WATCH_HORN_KEY = itemKey("watch_horn");
    public static final Item WATCH_HORN = Registry.register(
        BuiltInRegistries.ITEM,
        WATCH_HORN_KEY,
        new WatchHornItem(new Item.Properties().setId(WATCH_HORN_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> HEARTH_STEW_KEY = itemKey("hearth_stew");
    public static final Item HEARTH_STEW = Registry.register(
        BuiltInRegistries.ITEM,
        HEARTH_STEW_KEY,
        new HearthStewItem(new Item.Properties().setId(HEARTH_STEW_KEY).stacksTo(16))
    );

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            VillageWatchMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + VillageWatchMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(GUARD_POST_ITEM))
                .displayItems((parameters, output) -> {
                    output.accept(GUARD_POST_ITEM);
                    output.accept(TRAINING_DUMMY_ITEM);
                    output.accept(HEARTH_KETTLE_ITEM);
                    output.accept(NOTICE_BOARD_ITEM);
                    output.accept(WATCH_HORN);
                    output.accept(HEARTH_STEW);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(GUARD_POST_ITEM);
            entries.accept(TRAINING_DUMMY_ITEM);
            entries.accept(HEARTH_KETTLE_ITEM);
            entries.accept(NOTICE_BOARD_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(WATCH_HORN);
            entries.accept(HEARTH_STEW);
        });
    }

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, VillageWatchMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, VillageWatchMod.id(name));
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
    `${javaBase}/ModProfessions.java`,
    'java',
    'common',
    'Registers Watch Captain and Tavern Innkeeper VillagerProfessions and job-site POIs.',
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
    public static final ResourceKey<PoiType> WATCH_CAPTAIN_POI_KEY =
        ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, VillageWatchMod.id("watch_captain_poi"));
    public static final ResourceKey<VillagerProfession> WATCH_CAPTAIN_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, VillageWatchMod.id("watch_captain"));

    public static final ResourceKey<PoiType> INNKEEPER_POI_KEY =
        ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, VillageWatchMod.id("innkeeper_poi"));
    public static final ResourceKey<VillagerProfession> INNKEEPER_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, VillageWatchMod.id("innkeeper"));

    private ModProfessions() {}

    public static void register() {
        if (VillageWatchMod.ENABLE_GUARD_PROFESSION) {
            PoiHelper.register(
                VillageWatchMod.id("watch_captain_poi"),
                1,
                1,
                ModBlocks.GUARD_POST
            );
            Registry.register(
                BuiltInRegistries.VILLAGER_PROFESSION,
                WATCH_CAPTAIN_KEY,
                new VillagerProfession(
                    Component.translatable("entity.minecraft.villager." + VillageWatchMod.MOD_ID + ".watch_captain"),
                    holder -> holder.is(WATCH_CAPTAIN_POI_KEY),
                    holder -> holder.is(WATCH_CAPTAIN_POI_KEY),
                    ImmutableSet.of(),
                    ImmutableSet.of(),
                    SoundEvents.ARMOR_EQUIP_IRON.value(),
                    Int2ObjectMaps.emptyMap()
                )
            );
        }

        if (VillageWatchMod.ENABLE_INNKEEPER_PROFESSION) {
            PoiHelper.register(
                VillageWatchMod.id("innkeeper_poi"),
                1,
                1,
                ModBlocks.HEARTH_KETTLE
            );
            Registry.register(
                BuiltInRegistries.VILLAGER_PROFESSION,
                INNKEEPER_KEY,
                new VillagerProfession(
                    Component.translatable("entity.minecraft.villager." + VillageWatchMod.MOD_ID + ".innkeeper"),
                    holder -> holder.is(INNKEEPER_POI_KEY),
                    holder -> holder.is(INNKEEPER_POI_KEY),
                    ImmutableSet.of(),
                    ImmutableSet.of(),
                    SoundEvents.CAMPFIRE_CRACKLE,
                    Int2ObjectMaps.emptyMap()
                )
            );
        }
    }
}
`,
  );

  add(
    `${javaBase}/WatchHornItem.java`,
    'java',
    'common',
    'Sounds the brass Watch Horn and rallies nearby watch guards and villagers.',
    `package ${pkg};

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
import net.minecraft.world.level.Level;

public final class WatchHornItem extends Item {
    public WatchHornItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!SoundEvents.GOAT_HORN_SOUND_VARIANTS.isEmpty()) {
            level.playSound(null, player.blockPosition(), SoundEvents.GOAT_HORN_SOUND_VARIANTS.get(0).value(), SoundSource.PLAYERS, 1.0f, 1.0f);
        }
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            serverLevel.sendParticles(ParticleTypes.NOTE, sp.getX(), sp.getY() + 2.0, sp.getZ(), 8, 0.8, 0.3, 0.8, 0.05);
            WatchPatrolService.rallyGuardsNear(serverLevel, sp.blockPosition(), sp, true);
            sp.getCooldowns().addCooldown(player.getItemInHand(hand), 80);
            sp.sendOverlayMessage(Component.literal("§cWatch Horn: §fSounded the village watch call!"));
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  add(
    `${javaBase}/HearthStewItem.java`,
    'java',
    'common',
    'Warm tavern stew item granting brief comfort and regeneration buffs.',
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
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;

public final class HearthStewItem extends Item {
    public HearthStewItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            int ticks = VillageWatchMod.STEW_WARMTH_SECONDS * 20;
            if (VillageWatchMod.ENABLE_HEARTH_STEW_BUFFS) {
                sp.addEffect(new MobEffectInstance(MobEffects.REGENERATION, Math.min(ticks, 200), 0, true, false));
                sp.addEffect(new MobEffectInstance(MobEffects.SATURATION, 40, 0, true, false));
            }
            level.playSound(null, sp.blockPosition(), SoundEvents.GENERIC_EAT.value(), SoundSource.PLAYERS, 0.9f, 1.0f);
            serverLevel.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, sp.getX(), sp.getY() + 1.4, sp.getZ(), 5, 0.25, 0.2, 0.25, 0.01);
            sp.sendSystemMessage(Component.literal("§6[Hearth] §fWarmed by a steaming bowl of Hearth Stew."));
            if (!sp.getAbilities().instabuild) {
                stack.shrink(1);
            }
        }
        return InteractionResult.SUCCESS;
    }
}
`,
  );

  add(
    `${javaBase}/WatchPatrolService.java`,
    'java',
    'common',
    'Manages dusk patrols, training dummy sparring cues, and watch horn rallies.',
    `package ${pkg};

import java.util.List;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

public final class WatchPatrolService {
    private WatchPatrolService() {}

    public static int countNearbyGuards(ServerLevel level, BlockPos center) {
        AABB box = new AABB(center).inflate(VillageWatchMod.PATROL_RADIUS, 8, VillageWatchMod.PATROL_RADIUS);
        int guards = 0;
        for (Villager v : level.getEntitiesOfClass(Villager.class, box)) {
            if (v.getVillagerData().profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
                guards++;
            }
        }
        return guards;
    }

    public static void rallyGuardsNear(ServerLevel level, BlockPos center, ServerPlayer player, boolean alertMode) {
        AABB box = new AABB(center).inflate(VillageWatchMod.PATROL_RADIUS, 8, VillageWatchMod.PATROL_RADIUS);
        List<Villager> villagers = level.getEntitiesOfClass(Villager.class, box);
        int guards = 0;
        for (Villager v : villagers) {
            if (v.getVillagerData().profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
                v.getNavigation().moveTo(center.getX() + 0.5, center.getY() + 0.1, center.getZ() + 0.5, alertMode ? 1.05 : 0.78);
                guards++;
            }
        }
        level.sendParticles(
            alertMode ? ParticleTypes.CRIT : ParticleTypes.FLAME,
            center.getX() + 0.5,
            center.getY() + 1.3,
            center.getZ() + 0.5,
            8,
            0.5,
            0.35,
            0.5,
            0.02
        );
        if (player != null) {
            player.sendSystemMessage(Component.literal(
                "§c[Village Watch] §fRallied §e" + guards + "§f Watch Captain" + (guards == 1 ? "" : "s")
                    + " within §e" + VillageWatchMod.PATROL_RADIUS + "m§f."
            ));
        }
    }

    public static void tickLevel(ServerLevel level, long ticks) {
        if (!VillageWatchMod.ENABLE_DUSK_PATROLS || ticks % 240 != 0) return;
        long tod = level.getOverworldClockTime() % 24000L;
        if (tod < 11500L || tod > 23500L) return;
        for (ServerPlayer player : level.players()) {
            BlockPos c = player.blockPosition();
            level.sendParticles(ParticleTypes.FLAME, c.getX() + 0.5, c.getY() + 2.2, c.getZ() + 0.5, 1, 3.0, 0.4, 3.0, 0.008);
        }
    }
}
`,
  );

  add(
    `${javaBase}/TavernHearthService.java`,
    'java',
    'common',
    'Handles evening Hearth Kettle gatherings, warmth pulses, and Notice Board shift reports.',
    `package ${pkg};

import java.util.List;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

public final class TavernHearthService {
    private TavernHearthService() {}

    public static int countNearbyVillagers(ServerLevel level, BlockPos kettlePos) {
        AABB box = new AABB(kettlePos).inflate(10, 4, 10);
        return level.getEntitiesOfClass(Villager.class, box).size();
    }

    public static void serveWarmthAround(ServerLevel level, BlockPos kettlePos, ServerPlayer player) {
        if (VillageWatchMod.ENABLE_HEARTH_STEW_BUFFS && player != null) {
            player.addEffect(new MobEffectInstance(MobEffects.REGENERATION, Math.min(VillageWatchMod.STEW_WARMTH_SECONDS * 20, 200), 0, true, false));
        }
        AABB box = new AABB(kettlePos).inflate(10, 4, 10);
        List<Villager> locals = level.getEntitiesOfClass(Villager.class, box);
        for (Villager v : locals) {
            if (!v.isSleeping()) {
                v.getNavigation().moveTo(kettlePos.getX() + 1.2, kettlePos.getY(), kettlePos.getZ() + 1.2, 0.65);
            }
        }
        level.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, kettlePos.getX() + 0.5, kettlePos.getY() + 1.2, kettlePos.getZ() + 0.5, 6, 0.25, 0.2, 0.25, 0.015);
        if (player != null) {
            player.sendSystemMessage(Component.literal("§6[Hearth Kettle] §fShared steaming stew warmth with §e" + locals.size() + "§f nearby villagers."));
        }
    }

    public static void sendNoticeBoardDigest(ServerPlayer player, long dayTime) {
        long tod = dayTime % 24000L;
        String shift = tod < 4000L ? "Morning Drill"
            : tod < 10000L ? "Market Bell"
            : tod < 14000L ? "Dusk Patrol"
            : "Hearth Evening";
        player.sendSystemMessage(Component.literal("§e[Notice Board] §fShift: §6" + shift + " §7| §fPatrol: §e" + VillageWatchMod.PATROL_RADIUS + "m §7| §fSpecial: §6Hearth Stew"));
    }

    public static void tickLevel(ServerLevel level, long ticks) {
        if (!VillageWatchMod.ENABLE_EVENING_GATHERINGS || ticks % 240 != 0) return;
        long tod = level.getOverworldClockTime() % 24000L;
        if (tod < 12000L || tod > 21000L) return;
        for (ServerPlayer player : level.players()) {
            BlockPos c = player.blockPosition();
            level.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, c.getX() + 0.5, c.getY() + 1.8, c.getZ() + 0.5, 1, 2.0, 0.3, 2.0, 0.01);
        }
    }
}
`,
  );

  add(
    `${javaBase}/VillageWatchCommand.java`,
    'java',
    'common',
    'Registers /villagewatch status, horn, and board commands.',
    `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class VillageWatchCommand {
    private VillageWatchCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(VillageWatchMod.MOD_ID)
            .then(Commands.literal("status").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§c[Village Watch & Hearth] §fPatrol radius: §e" + VillageWatchMod.PATROL_RADIUS
                        + "m §7| §fHearth warmth: §6" + VillageWatchMod.STEW_WARMTH_SECONDS + "s"
                ), false);
                return 1;
            }))
            .then(Commands.literal("horn").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                ServerLevel level = ctx.getSource().getLevel();
                WatchPatrolService.rallyGuardsNear(level, player.blockPosition(), player, true);
                return 1;
            }))
            .then(Commands.literal("board").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                TavernHearthService.sendNoticeBoardDigest(player, ctx.getSource().getLevel().getOverworldClockTime());
                return 1;
            }))
        );
    }
}
`,
  );

  add(
    `${javaBase}/mixin/WatchVillagerRendererMixin.java`,
    'java',
    'mixin',
    'Applies custom Watch Captain and Tavern Innkeeper 64x64 skins.',
    `package ${pkg}.mixin;

import ${pkg}.ModProfessions;
import ${pkg}.VillageWatchMod;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.resources.Identifier;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(VillagerRenderer.class)
public abstract class WatchVillagerRendererMixin {
    @Unique
    private static final Identifier WATCH_CAPTAIN_TEX = VillageWatchMod.id("textures/entity/watch_captain.png");
    @Unique
    private static final Identifier INNKEEPER_TEX = VillageWatchMod.id("textures/entity/innkeeper.png");

    @Inject(method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;)Lnet/minecraft/resources/Identifier;", at = @At("HEAD"), cancellable = true)
    private void villagewatch$swapCustomTexture(VillagerRenderState state, CallbackInfoReturnable<Identifier> cir) {
        if (state.villagerData == null) return;
        if (state.villagerData.profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
            cir.setReturnValue(WATCH_CAPTAIN_TEX);
        } else if (state.villagerData.profession().is(ModProfessions.INNKEEPER_KEY)) {
            cir.setReturnValue(INNKEEPER_TEX);
        }
    }
}
`,
  );

  add(
    `${javaBase}/mixin/WatchVillagerOverlayMixin.java`,
    'java',
    'mixin',
    'Prevents vanilla profession coat overlay from covering custom Watch Captain & Innkeeper art.',
    `package ${pkg}.mixin;

import ${pkg}.ModProfessions;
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

/**
 * VillagerProfessionLayer's generic parameter S erases to LivingEntityRenderState in MC 26.2 bytecode,
 * so we inject on the exact erased descriptor and guard with instanceof VillagerDataHolderRenderState.
 */
@Mixin(VillagerProfessionLayer.class)
public abstract class WatchVillagerOverlayMixin {
    @Inject(
        method = "submit(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;ILnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V",
        at = @At("HEAD"),
        cancellable = true
    )
    private void villagewatch$skipVanillaOverlay(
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
            if (data != null && (data.profession().is(ModProfessions.WATCH_CAPTAIN_KEY)
                || data.profession().is(ModProfessions.INNKEEPER_KEY))) {
                ci.cancel();
            }
        }
    }
}
`,
  );

  // --- Language file ---
  add(
    `${assetsBase}/lang/en_us.json`,
    'json',
    'data',
    'English translations for blocks, items, and custom villager professions.',
    JSON.stringify(
      {
        [`itemGroup.${modId}.main`]: 'Village Watch',
        [`block.${modId}.guard_post`]: 'Guard Post',
        [`item.${modId}.guard_post`]: 'Guard Post',
        [`block.${modId}.training_dummy`]: 'Training Dummy',
        [`item.${modId}.training_dummy`]: 'Training Dummy',
        [`block.${modId}.hearth_kettle`]: 'Hearth Kettle',
        [`item.${modId}.hearth_kettle`]: 'Hearth Kettle',
        [`block.${modId}.notice_board`]: 'Notice Board',
        [`item.${modId}.notice_board`]: 'Notice Board',
        [`item.${modId}.watch_horn`]: 'Brass Watch Horn',
        [`item.${modId}.hearth_stew`]: 'Hearth Stew',
        [`entity.minecraft.villager.${modId}.watch_captain`]: 'Watch Captain',
        [`entity.minecraft.villager.${modId}.innkeeper`]: 'Tavern Innkeeper',
      },
      null,
      2,
    ),
  );

  // --- Blockstates & Item Definitions ---
  for (const block of ['guard_post', 'training_dummy', 'hearth_kettle', 'notice_board']) {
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
      `Item definition for ${block}.`,
      JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:block/${block}` } }, null, 2),
    );
  }
  for (const item of ['watch_horn', 'hearth_stew']) {
    add(
      `${assetsBase}/items/${item}.json`,
      'json',
      'config',
      `Item definition for ${item}.`,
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

  // --- Multi-Element 3D Block Models ---
  add(
    `${assetsBase}/models/block/guard_post.json`,
    'json',
    'config',
    'Multi-element 3D block model for the Guard Post workstation.',
    JSON.stringify(
      {
        textures: {
          top: `${modId}:block/guard_post_top`,
          side: `${modId}:block/guard_post_side`,
          particle: `${modId}:block/guard_post_side`,
        },
        elements: [
          {
            from: [1, 0, 1],
            to: [15, 3, 15],
            faces: {
              north: { texture: '#side' }, south: { texture: '#side' },
              east: { texture: '#side' }, west: { texture: '#side' },
              up: { texture: '#top' }, down: { texture: '#side' },
            },
          },
          {
            from: [3, 3, 3],
            to: [13, 13, 13],
            faces: {
              north: { texture: '#side' }, south: { texture: '#side' },
              east: { texture: '#side' }, west: { texture: '#side' },
              up: { texture: '#top' }, down: { texture: '#side' },
            },
          },
          {
            from: [2, 13, 2],
            to: [14, 16, 14],
            faces: {
              north: { texture: '#side' }, south: { texture: '#side' },
              east: { texture: '#side' }, west: { texture: '#side' },
              up: { texture: '#top' }, down: { texture: '#side' },
            },
          },
        ],
      },
      null,
      2,
    ),
  );

  add(
    `${assetsBase}/models/block/training_dummy.json`,
    'json',
    'config',
    'Multi-element 3D block model for the Training Dummy.',
    JSON.stringify(
      {
        textures: {
          body: `${modId}:block/training_dummy`,
          particle: `${modId}:block/training_dummy`,
        },
        elements: [
          { from: [6, 0, 6], to: [10, 6, 10], faces: { north: { texture: '#body' }, south: { texture: '#body' }, east: { texture: '#body' }, west: { texture: '#body' }, up: { texture: '#body' }, down: { texture: '#body' } } },
          { from: [4, 6, 5], to: [12, 14, 11], faces: { north: { texture: '#body' }, south: { texture: '#body' }, east: { texture: '#body' }, west: { texture: '#body' }, up: { texture: '#body' }, down: { texture: '#body' } } },
          { from: [1, 10, 7], to: [15, 12, 9], faces: { north: { texture: '#body' }, south: { texture: '#body' }, east: { texture: '#body' }, west: { texture: '#body' }, up: { texture: '#body' }, down: { texture: '#body' } } },
        ],
      },
      null,
      2,
    ),
  );

  add(
    `${assetsBase}/models/block/hearth_kettle.json`,
    'json',
    'config',
    'Multi-element 3D block model for the Hearth Kettle cauldron workstation.',
    JSON.stringify(
      {
        textures: {
          top: `${modId}:block/hearth_kettle_top`,
          side: `${modId}:block/hearth_kettle_side`,
          particle: `${modId}:block/hearth_kettle_side`,
        },
        elements: [
          { from: [2, 0, 2], to: [14, 3, 14], faces: { north: { texture: '#side' }, south: { texture: '#side' }, east: { texture: '#side' }, west: { texture: '#side' }, up: { texture: '#side' }, down: { texture: '#side' } } },
          { from: [3, 3, 3], to: [13, 12, 13], faces: { north: { texture: '#side' }, south: { texture: '#side' }, east: { texture: '#side' }, west: { texture: '#side' }, up: { texture: '#top' }, down: { texture: '#side' } } },
          { from: [2, 12, 2], to: [14, 14, 14], faces: { north: { texture: '#side' }, south: { texture: '#side' }, east: { texture: '#side' }, west: { texture: '#side' }, up: { texture: '#top' }, down: { texture: '#side' } } },
        ],
      },
      null,
      2,
    ),
  );

  add(
    `${assetsBase}/models/block/notice_board.json`,
    'json',
    'config',
    'Multi-element 3D block model for the Village Notice Board.',
    JSON.stringify(
      {
        textures: {
          board: `${modId}:block/notice_board`,
          particle: `${modId}:block/notice_board`,
        },
        elements: [
          { from: [6, 0, 7], to: [10, 6, 9], faces: { north: { texture: '#board' }, south: { texture: '#board' }, east: { texture: '#board' }, west: { texture: '#board' }, up: { texture: '#board' }, down: { texture: '#board' } } },
          { from: [1, 5, 6], to: [15, 15, 10], faces: { north: { texture: '#board' }, south: { texture: '#board' }, east: { texture: '#board' }, west: { texture: '#board' }, up: { texture: '#board' }, down: { texture: '#board' } } },
          { from: [0, 14, 5], to: [16, 16, 11], faces: { north: { texture: '#board' }, south: { texture: '#board' }, east: { texture: '#board' }, west: { texture: '#board' }, up: { texture: '#board' }, down: { texture: '#board' } } },
        ],
      },
      null,
      2,
    ),
  );

  // --- Crafting Recipes ---
  const recipes: Array<{ id: string; pattern: string[]; key: Record<string, string>; result: string; count?: number }> = [
    {
      id: 'guard_post',
      pattern: ['ISI', 'PLP', 'CCC'],
      key: { I: 'minecraft:iron_ingot', S: 'minecraft:shield', P: 'minecraft:oak_planks', L: 'minecraft:lantern', C: 'minecraft:cobblestone' },
      result: `${modId}:guard_post`,
    },
    {
      id: 'training_dummy',
      pattern: [' H ', 'SHS', ' P '],
      key: { H: 'minecraft:hay_block', S: 'minecraft:stick', P: 'minecraft:oak_planks' },
      result: `${modId}:training_dummy`,
    },
    {
      id: 'hearth_kettle',
      pattern: ['I I', 'ICI', ' F '],
      key: { I: 'minecraft:iron_ingot', C: 'minecraft:cauldron', F: 'minecraft:campfire' },
      result: `${modId}:hearth_kettle`,
    },
    {
      id: 'notice_board',
      pattern: ['PPP', 'S S', ' S '],
      key: { P: 'minecraft:paper', S: 'minecraft:oak_planks' },
      result: `${modId}:notice_board`,
    },
    {
      id: 'watch_horn',
      pattern: [' GI', 'GIG', 'G  '],
      key: { G: 'minecraft:gold_ingot', I: 'minecraft:iron_ingot' },
      result: `${modId}:watch_horn`,
    },
    {
      id: 'hearth_stew',
      pattern: [' C ', 'MBM', ' W '],
      key: { C: 'minecraft:carrot', M: 'minecraft:brown_mushroom', B: 'minecraft:baked_potato', W: 'minecraft:bowl' },
      result: `${modId}:hearth_stew`,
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
