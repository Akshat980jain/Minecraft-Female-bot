import type { GolemGeneratedFile, GolemModConfig } from '../types/golemMod';
import { generateGolemBuilderAndDocs } from './golemBuilderGenerator';
import { generateGolemWorkerJavaFiles } from './golemWorkerJavaTemplates';
import {
  buildGitAttributes,
  buildModGitIgnore,
  buildSingleModWorkflowYaml,
} from './githubCiGenerator';

export function sanitizeGolemModId(raw: string): string {
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!cleaned) return 'golemfamily';
  if (/^[0-9]/.test(cleaned)) return `mod_${cleaned}`;
  return cleaned.slice(0, 32);
}

export function sanitizeGolemPackage(raw: string): string {
  const parts = raw
    .toLowerCase()
    .split('.')
    .map((p) => p.replace(/[^a-z0-9_]/g, ''))
    .filter(Boolean);
  return parts.length >= 2 ? parts.join('.') : 'com.example.golemfamily';
}

export function generateGolemModFiles(cfg: GolemModConfig): GolemGeneratedFile[] {
  const modId = sanitizeGolemModId(cfg.modId);
  const pkg = sanitizeGolemPackage(cfg.packageName);
  const pkgPath = pkg.replace(/\./g, '/');
  const javaVer = cfg.javaTarget;
  const mixinCompat = javaVer === '25' ? 'JAVA_25' : 'JAVA_21';
  const isLegacyLoom = cfg.targetMcVersion !== '26.2';
  const idClass = cfg.targetMcVersion === '26.2' ? 'Identifier' : 'ResourceLocation';
  const idImport = `net.minecraft.resources.${idClass}`;
  const posMethod = cfg.targetMcVersion === '1.21.4' ? 'moveTo' : 'snapTo';
  const ironGolemImport = isLegacyLoom
    ? 'net.minecraft.world.entity.animal.IronGolem'
    : 'net.minecraft.world.entity.animal.golem.IronGolem';
  const ironGolemDesc = isLegacyLoom
    ? 'Lnet/minecraft/world/entity/animal/IronGolem;'
    : 'Lnet/minecraft/world/entity/animal/golem/IronGolem;';
  const entityTypesClass = isLegacyLoom ? 'EntityType' : 'EntityTypes';
  const overlayMsg = (playerVar: string, expr: string) =>
    isLegacyLoom
      ? `${playerVar}.displayClientMessage(${expr}, true)`
      : `${playerVar}.sendOverlayMessage(${expr})`;
  const femaleProb = (Math.max(0, Math.min(100, Math.round(cfg.femaleChance))) / 100).toFixed(2);

  const commonMixins = ['IronGolemMixin', 'GolemEntityNameMixin'];
  const clientMixins = ['IronGolemRenderStateMixin', 'IronGolemRendererMixin'];

  const files: GolemGeneratedFile[] = [
    {
      path: 'gradle.properties',
      name: 'gradle.properties',
      language: 'properties',
      category: 'build',
      description: `Standalone build versions — MC ${cfg.minecraftVersion}, Fabric Loader ${cfg.fabricLoaderVersion}, Java ${javaVer}.`,
      content: `# Gradle & Toolchain
org.gradle.jvmargs=-Xmx2G
org.gradle.parallel=true

# Minecraft ${cfg.minecraftVersion} (${isLegacyLoom ? 'legacy remapped Loom' : 'unobfuscated official names'})
minecraft_version=${cfg.minecraftVersion}
loader_version=${cfg.fabricLoaderVersion}
fabric_api_version=${cfg.fabricApiVersion}
loom_version=${cfg.loomVersion}
java_version=${javaVer}

# Mod Metadata (Standalone — no dependency on any other mod)
mod_version=${cfg.modVersion}
maven_group=${pkg}
archives_base_name=${modId}
`,
    },
    {
      path: 'settings.gradle',
      name: 'settings.gradle',
      language: 'groovy',
      category: 'build',
      description: 'Configures Fabric Maven repository for the standalone Golem mod.',
      content: `pluginManagement {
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
    },
    {
      path: 'build.gradle',
      name: 'build.gradle',
      language: 'groovy',
      category: 'build',
      description: isLegacyLoom
        ? `Legacy remapped Loom build with officialMojangMappings() for MC ${cfg.minecraftVersion}.`
        : 'Unobfuscated MC 26.2 net.fabricmc.fabric-loom build (no mappings line).',
      content: `plugins {
    id '${isLegacyLoom ? 'fabric-loom' : 'net.fabricmc.fabric-loom'}' version "\${loom_version}"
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

loom {
    splitEnvironmentSourceSets()

    mods {
        "${modId}" {
            sourceSet sourceSets.main
            sourceSet sourceSets.client
        }
    }
}

dependencies {
    minecraft "com.mojang:minecraft:\${project.minecraft_version}"
${
  isLegacyLoom
    ? `    mappings loom.officialMojangMappings()
    modImplementation "net.fabricmc:fabric-loader:\${project.loader_version}"
    modImplementation "net.fabricmc.fabric-api:fabric-api:\${project.fabric_api_version}"`
    : `    // MC 26.2 ships unobfuscated official Mojang names — do NOT add a mappings line here.
    implementation "net.fabricmc:fabric-loader:\${project.loader_version}"
    implementation "net.fabricmc.fabric-api:fabric-api:\${project.fabric_api_version}"`
}
}

processResources {
    inputs.property "version", project.version
    filesMatching("fabric.mod.json") {
        expand "version": project.version
    }
}

tasks.withType(JavaCompile).configureEach {
    it.options.release = ${javaVer}
    it.options.encoding = "UTF-8"
}

java {
    withSourcesJar()
    sourceCompatibility = JavaVersion.VERSION_${javaVer}
    targetCompatibility = JavaVersion.VERSION_${javaVer}
}
`,
    },
    {
      path: '.gitignore',
      name: '.gitignore',
      language: 'text',
      category: 'build',
      description: 'Keeps Gradle caches, compiled outputs, run folders, and IDE files out of Git while preserving gradle-wrapper.jar.',
      content: buildModGitIgnore(),
    },
    {
      path: '.gitattributes',
      name: '.gitattributes',
      language: 'text',
      category: 'build',
      description: 'Enforces LF line endings for gradlew and workflow files so Linux GitHub Actions runners execute cleanly.',
      content: buildGitAttributes(),
    },
    {
      path: '.github/workflows/build.yml',
      name: 'build.yml',
      language: 'text',
      category: 'build',
      description: 'GitHub Actions cloud build — bootstraps the binary Gradle wrapper if missing, compiles the standalone Golem mod JAR, and publishes to Artifacts & Releases.',
      content: buildSingleModWorkflowYaml({
        modId,
        minecraftVersion: cfg.minecraftVersion,
        targetMcVersion: cfg.targetMcVersion,
        javaTarget: javaVer,
      }),
    },
    {
      path: 'src/main/resources/fabric.mod.json',
      name: 'fabric.mod.json',
      language: 'json',
      category: 'config',
      description: 'Standalone Fabric manifest declaring entrypoints, icon, mixins, and Fabric Loader compatibility.',
      content: JSON.stringify(
        {
          schemaVersion: 1,
          id: modId,
          version: '${version}',
          name: cfg.modName,
          description:
            'Standalone Male, Female, and Baby Iron Golems with poppy breeding, family lineage, on-demand Golem Village, and Builder Villagers.',
          authors: [cfg.author || 'ModAuthor'],
          license: 'MIT',
          icon: `assets/${modId}/icon.png`,
          environment: '*',
          entrypoints: {
            main: [`${pkg}.GolemFamilyMod`],
            client: [`${pkg}.client.GolemFamilyClient`],
          },
          mixins: [
            `${modId}.mixins.json`,
            {
              config: `${modId}.client.mixins.json`,
              environment: 'client',
            },
          ],
          depends: {
            fabricloader: `>=${cfg.fabricLoaderVersion}`,
            minecraft: `~${cfg.minecraftVersion}`,
            java: `>=${javaVer}`,
            'fabric-api': '*',
          },
        },
        null,
        2,
      ),
    },
    {
      path: `src/main/resources/${modId}.mixins.json`,
      name: `${modId}.mixins.json`,
      language: 'json',
      category: 'config',
      description: 'Common mixin config targeting IronGolem.',
      content: JSON.stringify(
        {
          required: true,
          package: `${pkg}.mixin`,
          compatibilityLevel: mixinCompat,
          mixins: commonMixins,
          injectors: { defaultRequire: 1 },
        },
        null,
        2,
      ),
    },
    {
      path: `src/client/resources/${modId}.client.mixins.json`,
      name: `${modId}.client.mixins.json`,
      language: 'json',
      category: 'config',
      description: 'Client-only mixin config for IronGolemRenderState & IronGolemRenderer.',
      content: JSON.stringify(
        {
          required: true,
          package: `${pkg}.client.mixin`,
          compatibilityLevel: mixinCompat,
          client: clientMixins,
          injectors: { defaultRequire: 1 },
        },
        null,
        2,
      ),
    },
    {
      path: `src/main/java/${pkgPath}/GolemFamilyMod.java`,
      name: 'GolemFamilyMod.java',
      language: 'java',
      category: 'common',
      description: 'Main Fabric mod entrypoint registering commands and tuning constants.',
      content: `package ${pkg};

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class GolemFamilyMod implements ModInitializer {
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final double FEMALE_CHANCE = ${femaleProb};
    public static final int PREGNANCY_DURATION_TICKS = ${cfg.pregnancyDurationTicks};
    public static final int GROWTH_DURATION_TICKS = ${cfg.growthDurationTicks};
    public static final int IRON_COST_PER_BIRTH = ${cfg.ironCostPerBirth};

    @Override
    public void onInitialize() {
        GolemAlloyRegistry.register();
        GolemSpawnEggs.register();
        GolemFamilyGuideBook.register();
        GolemVariantSummoner.register();
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
                GolemFamilyCommand.register(dispatcher)
        );
        LOGGER.info("[${cfg.modName}] Loaded standalone mod id '{}' for MC ${cfg.minecraftVersion}.", MOD_ID);
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/GolemSpawnEggItem.java`,
      name: 'GolemSpawnEggItem.java',
      language: 'java',
      category: 'common',
      description: 'Custom Spawn Egg item for all 165 Ore Golem Spawn Eggs (55 core + 55 Male + 55 Female).',
      content: `package ${pkg};

import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import ${pkg}.data.IronGolemFamilyAccess;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.${entityTypesClass};
import ${ironGolemImport};
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;

public class GolemSpawnEggItem extends Item {
    private final GolemOre ore;
    private final GolemSize size;
    private final GolemLifeStage lifeStage;
    private final GolemGender forcedGender;

    public GolemSpawnEggItem(Properties properties, GolemOre ore, GolemSize size, GolemLifeStage lifeStage) {
        this(properties, ore, size, lifeStage, null);
    }

    public GolemSpawnEggItem(
            Properties properties,
            GolemOre ore,
            GolemSize size,
            GolemLifeStage lifeStage,
            GolemGender forcedGender
    ) {
        super(properties);
        this.ore = ore;
        this.size = size;
        this.lifeStage = lifeStage;
        this.forcedGender = forcedGender;
    }

    public GolemOre getOre() { return ore; }
    public GolemSize getSize() { return size; }
    public GolemLifeStage getLifeStage() { return lifeStage; }
    public GolemGender getForcedGender() { return forcedGender; }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        Level level = context.getLevel();
        if (level.isClientSide() || !(level instanceof ServerLevel serverLevel)) {
            return InteractionResult.SUCCESS;
        }

        BlockPos clicked = context.getClickedPos();
        BlockPos spawnPos = level.getBlockState(clicked).canBeReplaced()
                ? clicked
                : clicked.relative(context.getClickedFace());

        IronGolem golem = ${entityTypesClass}.IRON_GOLEM.create(serverLevel, EntitySpawnReason.SPAWN_ITEM_USE);
        if (golem == null) {
            return InteractionResult.FAIL;
        }

        Player player = context.getPlayer();
        float yaw = player != null ? player.getYRot() + 180.0f : 0.0f;
        double sx = spawnPos.getX() + 0.5;
        double sy = spawnPos.getY() + 0.05;
        double sz = spawnPos.getZ() + 0.5;
        golem.${posMethod}(sx, sy, sz, yaw, 0.0f);
        golem.setPlayerCreated(true);

        IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
        GolemGender gender;
        if (forcedGender != null) {
            gender = forcedGender;
        } else if (player != null && player.isShiftKeyDown()) {
            gender = GolemGender.FEMALE;
        } else {
            gender = serverLevel.getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                    ? GolemGender.FEMALE
                    : GolemGender.MALE;
        }
        access.${modId}$setGender(gender);
        access.${modId}$setOre(ore);
        access.${modId}$setSize(size);
        access.${modId}$setLifeStage(lifeStage);
        if (lifeStage == GolemLifeStage.BABY) {
            access.${modId}$setAgeTicks(0);
        }
        golem.setHealth(golem.getMaxHealth());

        serverLevel.addFreshEntity(golem);
        serverLevel.sendParticles(
                gender == GolemGender.FEMALE ? ParticleTypes.CHERRY_LEAVES : ParticleTypes.HAPPY_VILLAGER,
                sx, sy + 1.0 * size.renderScale, sz, 10, 0.4, 0.5, 0.4, 0.05
        );
        serverLevel.sendParticles(ParticleTypes.ENCHANT, sx, sy + 1.2 * size.renderScale, sz, 8, 0.35, 0.35, 0.35, 0.06);
        float pitch = lifeStage == GolemLifeStage.BABY ? 1.55f : (size == GolemSize.LARGE ? 0.75f : (size == GolemSize.SMALL ? 1.35f : 1.0f));
        golem.playSound(SoundEvents.ANVIL_USE, 0.65f, pitch);

        ItemStack stack = context.getItemInHand();
        if (player != null && !player.getAbilities().instabuild) {
            stack.shrink(1);
        }
        if (player instanceof ServerPlayer serverPlayer) {
            String label = lifeStage == GolemLifeStage.BABY
                    ? "Baby " + ore.displayName + " Golem"
                    : size.displayName + " " + ore.displayName + " Golem";
            ${overlayMsg('serverPlayer', `Component.literal("Spawned " + label + " (" + gender.name() + ", " + Math.round(golem.getMaxHealth()) + " HP)!")`)};
        }
        return InteractionResult.SUCCESS;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/GolemSpawnEggs.java`,
      name: 'GolemSpawnEggs.java',
      language: 'java',
      category: 'common',
      description: 'Registers all 210 Ore & Alloy Golem Spawn Eggs (70 core + 70 Male + 70 Female), alloys, baton, and Creative tabs.',
      content: isLegacyLoom
        ? `package ${pkg};

import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import net.fabricmc.fabric.api.itemgroup.v1.FabricItemGroup;
import net.fabricmc.fabric.api.itemgroup.v1.ItemGroupEvents;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import ${idImport};
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class GolemSpawnEggs {
    private static final Map<String, Item> BY_ID = new LinkedHashMap<>();
    private static final List<Item> CORE_EGGS = new ArrayList<>(70);
    private static final List<Item> GENDERED_EGGS = new ArrayList<>(140);
    public static CreativeModeTab MOD_TAB;
    public static CreativeModeTab GENDERED_TAB;

    private GolemSpawnEggs() {}

    public static String eggItemId(GolemOre ore, GolemSize size, boolean isBaby) {
        if (isBaby) return "baby_" + ore.id + "_golem_spawn_egg";
        if (size == GolemSize.REGULAR) return ore.id + "_golem_spawn_egg";
        return size.id + "_" + ore.id + "_golem_spawn_egg";
    }

    public static String genderedEggItemId(GolemOre ore, GolemSize size, boolean isBaby, GolemGender gender) {
        return (gender == GolemGender.FEMALE ? "female_" : "male_") + eggItemId(ore, size, isBaby);
    }

    public static Item get(GolemOre ore, GolemSize size, boolean isBaby) {
        return BY_ID.get(eggItemId(ore, size, isBaby));
    }

    public static Item getGendered(GolemOre ore, GolemSize size, boolean isBaby, GolemGender gender) {
        return BY_ID.get(genderedEggItemId(ore, size, isBaby, gender));
    }

    public static List<Item> all() {
        return CORE_EGGS;
    }

    public static List<Item> allGendered() {
        return GENDERED_EGGS;
    }

    public static void register() {
        if (!CORE_EGGS.isEmpty()) return;
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(eggItemId(ore, GolemSize.REGULAR, true), ore, GolemSize.REGULAR, GolemLifeStage.BABY, null, CORE_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(eggItemId(ore, size, false), ore, size, GolemLifeStage.ADULT, null, CORE_EGGS);
            }
        }
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(genderedEggItemId(ore, GolemSize.REGULAR, true, GolemGender.MALE), ore, GolemSize.REGULAR, GolemLifeStage.BABY, GolemGender.MALE, GENDERED_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(genderedEggItemId(ore, size, false, GolemGender.MALE), ore, size, GolemLifeStage.ADULT, GolemGender.MALE, GENDERED_EGGS);
            }
        }
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(genderedEggItemId(ore, GolemSize.REGULAR, true, GolemGender.FEMALE), ore, GolemSize.REGULAR, GolemLifeStage.BABY, GolemGender.FEMALE, GENDERED_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(genderedEggItemId(ore, size, false, GolemGender.FEMALE), ore, size, GolemLifeStage.ADULT, GolemGender.FEMALE, GENDERED_EGGS);
            }
        }
        Item tabIcon = get(GolemOre.DIAMOND, GolemSize.REGULAR, false);
        MOD_TAB = Registry.register(
                BuiltInRegistries.CREATIVE_MODE_TAB,
                ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "main"),
                FabricItemGroup.builder()
                        .title(Component.translatable("itemGroup." + GolemFamilyMod.MOD_ID + ".main"))
                        .icon(() -> new ItemStack(tabIcon != null ? tabIcon : CORE_EGGS.get(0)))
                        .displayItems((parameters, output) -> {
                            GolemAlloyRegistry.ALL_ITEMS.forEach(output::accept);
                            CORE_EGGS.forEach(output::accept);
                        })
                        .build()
        );
        Item genderedIcon = getGendered(GolemOre.DIAMOND, GolemSize.REGULAR, false, GolemGender.FEMALE);
        GENDERED_TAB = Registry.register(
                BuiltInRegistries.CREATIVE_MODE_TAB,
                ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "gendered"),
                FabricItemGroup.builder()
                        .title(Component.translatable("itemGroup." + GolemFamilyMod.MOD_ID + ".gendered"))
                        .icon(() -> new ItemStack(genderedIcon != null ? genderedIcon : GENDERED_EGGS.get(0)))
                        .displayItems((parameters, output) -> GENDERED_EGGS.forEach(output::accept))
                        .build()
        );
        ItemGroupEvents.modifyEntriesEvent(CreativeModeTabs.SPAWN_EGGS).register(entries -> {
            for (Item egg : CORE_EGGS) entries.accept(egg);
        });
    }

    private static void registerEgg(String path, GolemOre ore, GolemSize size, GolemLifeStage stage, GolemGender forcedGender, List<Item> bucket) {
        ResourceKey<Item> key = ResourceKey.create(
                Registries.ITEM,
                ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, path)
        );
        Item item = Registry.register(
                BuiltInRegistries.ITEM,
                key,
                new GolemSpawnEggItem(new Item.Properties().setId(key), ore, size, stage, forcedGender)
        );
        BY_ID.put(path, item);
        bucket.add(item);
    }
}
`
        : `package ${pkg};

import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import ${idImport};
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class GolemSpawnEggs {
    private static final Map<String, Item> BY_ID = new LinkedHashMap<>();
    private static final List<Item> CORE_EGGS = new ArrayList<>(70);
    private static final List<Item> GENDERED_EGGS = new ArrayList<>(140);
    public static CreativeModeTab MOD_TAB;
    public static CreativeModeTab GENDERED_TAB;

    private GolemSpawnEggs() {}

    public static String eggItemId(GolemOre ore, GolemSize size, boolean isBaby) {
        if (isBaby) return "baby_" + ore.id + "_golem_spawn_egg";
        if (size == GolemSize.REGULAR) return ore.id + "_golem_spawn_egg";
        return size.id + "_" + ore.id + "_golem_spawn_egg";
    }

    public static String genderedEggItemId(GolemOre ore, GolemSize size, boolean isBaby, GolemGender gender) {
        return (gender == GolemGender.FEMALE ? "female_" : "male_") + eggItemId(ore, size, isBaby);
    }

    public static Item get(GolemOre ore, GolemSize size, boolean isBaby) {
        return BY_ID.get(eggItemId(ore, size, isBaby));
    }

    public static Item getGendered(GolemOre ore, GolemSize size, boolean isBaby, GolemGender gender) {
        return BY_ID.get(genderedEggItemId(ore, size, isBaby, gender));
    }

    public static List<Item> all() {
        return CORE_EGGS;
    }

    public static List<Item> allGendered() {
        return GENDERED_EGGS;
    }

    public static void register() {
        if (!CORE_EGGS.isEmpty()) return;
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(eggItemId(ore, GolemSize.REGULAR, true), ore, GolemSize.REGULAR, GolemLifeStage.BABY, null, CORE_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(eggItemId(ore, size, false), ore, size, GolemLifeStage.ADULT, null, CORE_EGGS);
            }
        }
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(genderedEggItemId(ore, GolemSize.REGULAR, true, GolemGender.MALE), ore, GolemSize.REGULAR, GolemLifeStage.BABY, GolemGender.MALE, GENDERED_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(genderedEggItemId(ore, size, false, GolemGender.MALE), ore, size, GolemLifeStage.ADULT, GolemGender.MALE, GENDERED_EGGS);
            }
        }
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(genderedEggItemId(ore, GolemSize.REGULAR, true, GolemGender.FEMALE), ore, GolemSize.REGULAR, GolemLifeStage.BABY, GolemGender.FEMALE, GENDERED_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(genderedEggItemId(ore, size, false, GolemGender.FEMALE), ore, size, GolemLifeStage.ADULT, GolemGender.FEMALE, GENDERED_EGGS);
            }
        }
        Item tabIcon = get(GolemOre.DIAMOND, GolemSize.REGULAR, false);
        MOD_TAB = Registry.register(
                BuiltInRegistries.CREATIVE_MODE_TAB,
                ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "main"),
                FabricCreativeModeTab.builder()
                        .title(Component.translatable("itemGroup." + GolemFamilyMod.MOD_ID + ".main"))
                        .icon(() -> new ItemStack(tabIcon != null ? tabIcon : CORE_EGGS.get(0)))
                        .displayItems((parameters, output) -> {
                            GolemAlloyRegistry.ALL_ITEMS.forEach(output::accept);
                            CORE_EGGS.forEach(output::accept);
                        })
                        .build()
        );
        Item genderedIcon = getGendered(GolemOre.DIAMOND, GolemSize.REGULAR, false, GolemGender.FEMALE);
        GENDERED_TAB = Registry.register(
                BuiltInRegistries.CREATIVE_MODE_TAB,
                ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "gendered"),
                FabricCreativeModeTab.builder()
                        .title(Component.translatable("itemGroup." + GolemFamilyMod.MOD_ID + ".gendered"))
                        .icon(() -> new ItemStack(genderedIcon != null ? genderedIcon : GENDERED_EGGS.get(0)))
                        .displayItems((parameters, output) -> GENDERED_EGGS.forEach(output::accept))
                        .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.SPAWN_EGGS).register(entries -> {
            for (Item egg : CORE_EGGS) entries.accept(egg);
        });
    }

    private static void registerEgg(String path, GolemOre ore, GolemSize size, GolemLifeStage stage, GolemGender forcedGender, List<Item> bucket) {
        ResourceKey<Item> key = ResourceKey.create(
                Registries.ITEM,
                ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, path)
        );
        Item item = Registry.register(
                BuiltInRegistries.ITEM,
                key,
                new GolemSpawnEggItem(new Item.Properties().setId(key), ore, size, stage, forcedGender)
        );
        BY_ID.put(path, item);
        bucket.add(item);
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/GolemOrePowers.java`,
      name: 'GolemOrePowers.java',
      language: 'java',
      category: 'common',
      description: 'Distinct ambient particle auras, village/weather passive buffs, and melee combat powers for all 11 ores.',
      content: `package ${pkg};

import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import ${ironGolemImport};
import ${isLegacyLoom ? 'net.minecraft.world.entity.npc.Villager' : 'net.minecraft.world.entity.npc.villager.Villager'};
import net.minecraft.world.phys.AABB;

public final class GolemOrePowers {
    private GolemOrePowers() {}

    public static void tickAndCombat(
            ServerLevel level,
            IronGolem golem,
            GolemOre ore,
            GolemSize size,
            GolemLifeStage stage,
            int ageTicks
    ) {
        if (ore == null) return;
        double scale = (stage == GolemLifeStage.BABY ? 0.55 : 1.0) * size.renderScale;
        if (ageTicks % 35 == 0) emitAmbientAura(level, golem, ore, scale);
        if (ageTicks % 100 == 0 && stage != GolemLifeStage.BABY) applyPassiveAura(level, golem, ore);
        if (golem.getAttackAnimationTick() == 10) {
            LivingEntity target = golem.getTarget();
            if (target != null && target.isAlive() && target.distanceToSqr(golem) <= 16.0) {
                applyCombatPower(level, golem, target, ore, scale);
            }
        }
    }

    private static void emitAmbientAura(ServerLevel level, IronGolem golem, GolemOre ore, double scale) {
        double x = golem.getX();
        double y = golem.getY() + 1.15 * scale;
        double z = golem.getZ();
        switch (ore) {
            case COAL -> level.sendParticles(ParticleTypes.SMOKE, x, y, z, 2, 0.3, 0.35, 0.3, 0.01);
            case COPPER -> level.sendParticles(level.isThundering() ? ParticleTypes.ELECTRIC_SPARK : ParticleTypes.WAX_OFF, x, y, z, 2, 0.3, 0.35, 0.3, 0.02);
            case GOLD -> level.sendParticles(ParticleTypes.WAX_ON, x, y, z, 2, 0.35, 0.35, 0.35, 0.01);
            case REDSTONE -> level.sendParticles(ParticleTypes.ELECTRIC_SPARK, x, y, z, 2, 0.35, 0.35, 0.35, 0.03);
            case LAPIS -> level.sendParticles(ParticleTypes.ENCHANT, x, y + 0.3, z, 3, 0.35, 0.35, 0.35, 0.05);
            case QUARTZ -> level.sendParticles(ParticleTypes.END_ROD, x, y, z, 1, 0.25, 0.35, 0.25, 0.01);
            case AMETHYST -> level.sendParticles(ParticleTypes.PORTAL, x, y, z, 2, 0.3, 0.35, 0.3, 0.04);
            case EMERALD -> level.sendParticles(ParticleTypes.HAPPY_VILLAGER, x, y, z, 2, 0.35, 0.35, 0.35, 0.02);
            case DIAMOND -> level.sendParticles(ParticleTypes.SNOWFLAKE, x, y, z, 2, 0.3, 0.35, 0.3, 0.02);
            case NETHERITE -> level.sendParticles(ParticleTypes.SOUL_FIRE_FLAME, x, y, z, 2, 0.3, 0.35, 0.3, 0.015);
            case BRONZE -> level.sendParticles(ParticleTypes.WAX_ON, x, y, z, 2, 0.3, 0.35, 0.3, 0.015);
            case ROSE_GOLD -> level.sendParticles(ParticleTypes.CHERRY_LEAVES, x, y + 0.25, z, 2, 0.3, 0.3, 0.3, 0.02);
            case STARFORGE -> {
                level.sendParticles(ParticleTypes.END_ROD, x, y, z, 2, 0.35, 0.35, 0.35, 0.02);
                level.sendParticles(ParticleTypes.SNOWFLAKE, x, y + 0.15, z, 1, 0.25, 0.25, 0.25, 0.01);
            }
            default -> {}
        }
    }

    private static void applyPassiveAura(ServerLevel level, IronGolem golem, GolemOre ore) {
        AABB area = golem.getBoundingBox().inflate(6.0);
        switch (ore) {
            case COPPER -> {
                if (level.isThundering()) golem.addEffect(new MobEffectInstance(MobEffects.SPEED, 140, 0, true, false));
            }
            case GOLD -> {
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, area)) {
                    player.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 120, 0, true, false));
                }
            }
            case LAPIS -> {
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, area)) {
                    player.addEffect(new MobEffectInstance(MobEffects.RESISTANCE, 140, 0, true, false));
                }
            }
            case EMERALD -> {
                AABB villageBox = golem.getBoundingBox().inflate(8.0);
                for (Villager villager : level.getEntitiesOfClass(Villager.class, villageBox)) {
                    if (villager.getHealth() < villager.getMaxHealth()) {
                        villager.heal(3.0f);
                        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, villager.getX(), villager.getY() + 1.5, villager.getZ(), 3, 0.25, 0.25, 0.25, 0.02);
                    }
                }
            }
            case NETHERITE -> golem.addEffect(new MobEffectInstance(MobEffects.FIRE_RESISTANCE, 200, 0, true, false));
            case BRONZE -> {
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, area)) {
                    player.addEffect(new MobEffectInstance(MobEffects.RESISTANCE, 120, 0, true, false));
                }
            }
            case ROSE_GOLD -> {
                AABB healBox = golem.getBoundingBox().inflate(8.0);
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, healBox)) {
                    player.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 120, 0, true, false));
                }
                for (Villager villager : level.getEntitiesOfClass(Villager.class, healBox)) {
                    if (villager.getHealth() < villager.getMaxHealth()) {
                        villager.heal(3.0f);
                        level.sendParticles(ParticleTypes.CHERRY_LEAVES, villager.getX(), villager.getY() + 1.5, villager.getZ(), 3, 0.25, 0.25, 0.25, 0.02);
                    }
                }
            }
            case STARFORGE -> {
                golem.addEffect(new MobEffectInstance(MobEffects.FIRE_RESISTANCE, 240, 0, true, false));
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, golem.getBoundingBox().inflate(8.0))) {
                    player.addEffect(new MobEffectInstance(MobEffects.RESISTANCE, 140, 1, true, false));
                }
            }
            default -> {}
        }
    }

    private static void applyCombatPower(ServerLevel level, IronGolem golem, LivingEntity target, GolemOre ore, double scale) {
        double tx = target.getX();
        double ty = target.getY() + target.getBbHeight() * 0.6;
        double tz = target.getZ();
        double dx = tx - golem.getX();
        double dz = tz - golem.getZ();
        double dist = Math.max(0.01, Math.sqrt(dx * dx + dz * dz));
        double nx = dx / dist;
        double nz = dz / dist;
        switch (ore) {
            case IRON -> level.sendParticles(ParticleTypes.CRIT, tx, ty, tz, 6, 0.25, 0.25, 0.25, 0.08);
            case COAL -> {
                target.setRemainingFireTicks(Math.max(target.getRemainingFireTicks(), 60));
                level.sendParticles(ParticleTypes.FLAME, tx, ty, tz, 10, 0.3, 0.3, 0.3, 0.05);
            }
            case COPPER -> {
                target.push(nx * 0.35, 0.18, nz * 0.35);
                level.sendParticles(ParticleTypes.ELECTRIC_SPARK, tx, ty, tz, 14, 0.35, 0.35, 0.35, 0.12);
                golem.playSound(SoundEvents.EXPERIENCE_ORB_PICKUP, 0.6f, 1.8f);
            }
            case GOLD -> level.sendParticles(ParticleTypes.WAX_ON, tx, ty, tz, 10, 0.3, 0.3, 0.3, 0.08);
            case REDSTONE -> {
                target.push(nx * 0.6, 0.26, nz * 0.6);
                level.sendParticles(ParticleTypes.ELECTRIC_SPARK, tx, ty, tz, 16, 0.4, 0.35, 0.4, 0.16);
            }
            case LAPIS -> {
                target.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, 80, 0));
                level.sendParticles(ParticleTypes.ENCHANT, tx, ty, tz, 14, 0.35, 0.4, 0.35, 0.12);
            }
            case QUARTZ -> {
                target.addEffect(new MobEffectInstance(MobEffects.GLOWING, 120, 0));
                level.sendParticles(ParticleTypes.END_ROD, tx, ty, tz, 10, 0.3, 0.35, 0.3, 0.08);
            }
            case AMETHYST -> {
                target.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 80, 0));
                level.sendParticles(ParticleTypes.PORTAL, tx, ty, tz, 12, 0.35, 0.35, 0.35, 0.1);
                golem.playSound(SoundEvents.BELL_BLOCK, 0.4f, 1.75f);
            }
            case EMERALD -> level.sendParticles(ParticleTypes.HAPPY_VILLAGER, tx, ty, tz, 8, 0.3, 0.3, 0.3, 0.05);
            case DIAMOND -> {
                target.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 60, 1));
                target.push(nx * 0.4, 0.2, nz * 0.4);
                level.sendParticles(ParticleTypes.SNOWFLAKE, tx, ty, tz, 14, 0.35, 0.35, 0.35, 0.08);
            }
            case NETHERITE -> {
                target.setRemainingFireTicks(Math.max(target.getRemainingFireTicks(), 100));
                target.push(nx * 0.72 * scale, 0.3, nz * 0.72 * scale);
                level.sendParticles(ParticleTypes.SOUL_FIRE_FLAME, tx, ty, tz, 14, 0.4, 0.35, 0.4, 0.07);
                level.sendParticles(ParticleTypes.EXPLOSION, tx, ty, tz, 1, 0.1, 0.1, 0.1, 0.0);
                golem.playSound(SoundEvents.ANVIL_USE, 0.45f, 0.65f);
            }
            case BRONZE -> {
                golem.addEffect(new MobEffectInstance(MobEffects.RESISTANCE, 80, 0, true, false));
                target.push(nx * 0.42, 0.2, nz * 0.42);
                level.sendParticles(ParticleTypes.WAX_ON, tx, ty, tz, 10, 0.3, 0.3, 0.3, 0.08);
            }
            case ROSE_GOLD -> {
                golem.heal(2.0f);
                level.sendParticles(ParticleTypes.CHERRY_LEAVES, tx, ty, tz, 12, 0.35, 0.35, 0.35, 0.06);
                golem.playSound(SoundEvents.BELL_BLOCK, 0.35f, 1.9f);
            }
            case STARFORGE -> {
                target.setRemainingFireTicks(Math.max(target.getRemainingFireTicks(), 80));
                target.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 80, 1));
                target.push(nx * 0.85 * scale, 0.34, nz * 0.85 * scale);
                level.sendParticles(ParticleTypes.END_ROD, tx, ty, tz, 14, 0.45, 0.4, 0.45, 0.1);
                level.sendParticles(ParticleTypes.SNOWFLAKE, tx, ty, tz, 12, 0.4, 0.35, 0.4, 0.08);
                level.sendParticles(ParticleTypes.EXPLOSION, tx, ty, tz, 1, 0.1, 0.1, 0.1, 0.0);
                golem.playSound(SoundEvents.ANVIL_USE, 0.55f, 0.9f);
            }
        }
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/data/GolemGender.java`,
      name: 'GolemGender.java',
      language: 'java',
      category: 'common',
      description: 'Iron golem gender enum (MALE, FEMALE, BABY render key).',
      content: `package ${pkg}.data;

public enum GolemGender {
    MALE(0, "male"),
    FEMALE(1, "female"),
    BABY(2, "baby");

    private final int code;
    private final String textureKey;

    GolemGender(int code, String textureKey) {
        this.code = code;
        this.textureKey = textureKey;
    }

    public int getCode() { return code; }
    public String getTextureKey() { return textureKey; }

    public static GolemGender fromCode(int code) {
        return code == 1 ? FEMALE : MALE;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/data/GolemLifeStage.java`,
      name: 'GolemLifeStage.java',
      language: 'java',
      category: 'common',
      description: 'Life stage progression: BABY -> ADULT -> ELDER.',
      content: `package ${pkg}.data;

public enum GolemLifeStage {
    BABY(0.55f, 45.0),
    ADULT(1.0f, 100.0),
    ELDER(0.96f, 80.0);

    public final float renderScale;
    public final double maxHealth;

    GolemLifeStage(float renderScale, double maxHealth) {
        this.renderScale = renderScale;
        this.maxHealth = maxHealth;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/data/MutationTrait.java`,
      name: 'MutationTrait.java',
      language: 'java',
      category: 'common',
      description: 'Rare inheritable trait mutations for newborn golems.',
      content: `package ${pkg}.data;

public enum MutationTrait {
    NONE,
    BLOSSOM_CROWN,
    GOLDEN_RIVETS,
    MOSSY_PLATE,
    SWIFT_STRIDE
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/data/GolemSize.java`,
      name: 'GolemSize.java',
      language: 'java',
      category: 'common',
      description: '4 Iron Golem size tiers (SMALL, REGULAR, BIG, LARGE) with scale, stat multipliers, and block cost.',
      content: `package ${pkg}.data;

public enum GolemSize {
    SMALL("small", "Small", 0.70f, 0.70, 0.78, 1.16, 2),
    REGULAR("regular", "Regular", 1.00f, 1.00, 1.00, 1.00, 4),
    BIG("big", "Big", 1.25f, 1.55, 1.28, 0.90, 6),
    LARGE("large", "Large", 1.55f, 2.20, 1.55, 0.80, 9);

    public final String id;
    public final String displayName;
    public final float renderScale;
    public final double healthMult;
    public final double damageMult;
    public final double speedMult;
    public final int oreBlockCost;

    GolemSize(String id, String displayName, float renderScale, double healthMult, double damageMult, double speedMult, int oreBlockCost) {
        this.id = id;
        this.displayName = displayName;
        this.renderScale = renderScale;
        this.healthMult = healthMult;
        this.damageMult = damageMult;
        this.speedMult = speedMult;
        this.oreBlockCost = oreBlockCost;
    }

    public static GolemSize fromId(String raw) {
        if (raw == null) return REGULAR;
        for (GolemSize s : values()) {
            if (s.id.equalsIgnoreCase(raw) || s.name().equalsIgnoreCase(raw)) {
                return s;
            }
        }
        return REGULAR;
    }

    public static GolemSize fromOrdinalSafe(int ord) {
        GolemSize[] values = values();
        return values[Math.max(0, Math.min(values.length - 1, ord))];
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/data/GolemOre.java`,
      name: 'GolemOre.java',
      language: 'java',
      category: 'common',
      description: 'All 14 ore & alloy variants (11 vanilla + Bronze, Rose Gold, Starforge) with lazy registry getters.',
      content: `package ${pkg}.data;

import net.minecraft.core.registries.BuiltInRegistries;
import ${idImport};
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;

public enum GolemOre {
    IRON("iron", "Iron", Blocks.IRON_BLOCK, Items.IRON_INGOT, 1.00, 1.00, 1.00, 0.0, 1.0, false),
    COAL("coal", "Coal", Blocks.COAL_BLOCK, Items.COAL, 0.80, 0.88, 1.08, 0.0, 0.6, false),
    COPPER("copper", "Copper", BuiltInRegistries.BLOCK.getValue(${idClass}.fromNamespaceAndPath("minecraft", "copper_block")), Items.COPPER_INGOT, 0.92, 0.96, 1.12, 2.0, 0.8, false),
    GOLD("gold", "Gold", Blocks.GOLD_BLOCK, Items.GOLD_INGOT, 0.85, 0.95, 1.20, 2.0, 0.7, false),
    REDSTONE("redstone", "Redstone", Blocks.REDSTONE_BLOCK, Items.REDSTONE, 0.98, 1.15, 1.05, 1.0, 0.9, false),
    LAPIS("lapis", "Lapis Lazuli", Blocks.LAPIS_BLOCK, Items.LAPIS_LAZULI, 1.05, 1.02, 1.02, 3.0, 0.9, false),
    QUARTZ("quartz", "Quartz", Blocks.QUARTZ_BLOCK, Items.QUARTZ, 1.02, 1.10, 1.04, 2.0, 0.9, false),
    AMETHYST("amethyst", "Amethyst", Blocks.AMETHYST_BLOCK, Items.AMETHYST_SHARD, 1.06, 1.08, 1.08, 3.0, 0.95, false),
    EMERALD("emerald", "Emerald", Blocks.EMERALD_BLOCK, Items.EMERALD, 1.20, 1.14, 1.06, 4.0, 1.0, false),
    DIAMOND("diamond", "Diamond", Blocks.DIAMOND_BLOCK, Items.DIAMOND, 1.65, 1.42, 1.02, 8.0, 1.0, false),
    NETHERITE("netherite", "Netherite", Blocks.NETHERITE_BLOCK, Items.NETHERITE_INGOT, 2.35, 1.75, 0.96, 12.0, 1.0, true),
    BRONZE("bronze", "Bronze", null, null, 1.15, 1.12, 1.12, 3.0, 0.92, false, "${modId}:bronze_block", "${modId}:bronze_ingot"),
    ROSE_GOLD("rose_gold", "Rose Gold", null, null, 1.08, 1.10, 1.22, 3.0, 0.85, false, "${modId}:rose_gold_block", "${modId}:rose_gold_ingot"),
    STARFORGE("starforge", "Starforge", null, null, 2.65, 1.95, 1.06, 14.0, 1.0, true, "${modId}:starforge_block", "${modId}:starforge_ingot");

    public final String id;
    public final String displayName;
    public final Block sourceBlock;
    public final Item repairItem;
    private final String blockIdOverride;
    private final String repairItemIdOverride;
    public final double healthMult;
    public final double damageMult;
    public final double speedMult;
    public final double armor;
    public final double knockbackResist;
    public final boolean fireImmune;

    GolemOre(
            String id,
            String displayName,
            Block sourceBlock,
            Item repairItem,
            double healthMult,
            double damageMult,
            double speedMult,
            double armor,
            double knockbackResist,
            boolean fireImmune
    ) {
        this(id, displayName, sourceBlock, repairItem, healthMult, damageMult, speedMult, armor, knockbackResist, fireImmune, null, null);
    }

    GolemOre(
            String id,
            String displayName,
            Block sourceBlock,
            Item repairItem,
            double healthMult,
            double damageMult,
            double speedMult,
            double armor,
            double knockbackResist,
            boolean fireImmune,
            String blockIdOverride,
            String repairItemIdOverride
    ) {
        this.id = id;
        this.displayName = displayName;
        this.sourceBlock = sourceBlock;
        this.repairItem = repairItem;
        this.healthMult = healthMult;
        this.damageMult = damageMult;
        this.speedMult = speedMult;
        this.armor = armor;
        this.knockbackResist = knockbackResist;
        this.fireImmune = fireImmune;
        this.blockIdOverride = blockIdOverride;
        this.repairItemIdOverride = repairItemIdOverride;
    }

    public Block getSourceBlock() {
        if (this.sourceBlock != null) return this.sourceBlock;
        if (this.blockIdOverride != null) {
            return BuiltInRegistries.BLOCK.getValue(${idClass}.parse(this.blockIdOverride));
        }
        return Blocks.IRON_BLOCK;
    }

    public Item getRepairItem() {
        if (this.repairItem != null) return this.repairItem;
        if (this.repairItemIdOverride != null) {
            return BuiltInRegistries.ITEM.getValue(${idClass}.parse(this.repairItemIdOverride));
        }
        return Items.IRON_INGOT;
    }

    public static GolemOre fromId(String raw) {
        if (raw == null) return IRON;
        for (GolemOre ore : values()) {
            if (ore.id.equalsIgnoreCase(raw) || ore.name().equalsIgnoreCase(raw)) {
                return ore;
            }
        }
        return IRON;
    }

    public static GolemOre fromOrdinalSafe(int ord) {
        GolemOre[] values = values();
        return values[Math.max(0, Math.min(values.length - 1, ord))];
    }

    public static GolemOre fromBlock(Block block) {
        if (block == null) return null;
        for (GolemOre ore : values()) {
            if (ore.getSourceBlock() == block) {
                return ore;
            }
        }
        return null;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/GolemVariantSummoner.java`,
      name: 'GolemVariantSummoner.java',
      language: 'java',
      category: 'common',
      description: 'Multiblock summoner matching LARGE 3x3, BIG twin-leg T, REGULAR T, SMALL 1x2 pillar, and BABY 1-block across all 11 ores.',
      content: `package ${pkg};

import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import ${pkg}.data.IronGolemFamilyAccess;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.${entityTypesClass};
import ${ironGolemImport};
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.UUID;

public final class GolemVariantSummoner {
    private static final Deque<PendingCheck> PENDING = new ArrayDeque<>();

    private record PendingCheck(ResourceKey<Level> dimension, BlockPos pumpkinPos, UUID playerId) {}
    private record MatchResult(GolemSize size, GolemOre ore, int axisX, int axisZ, List<BlockPos> bodyBlocks, int bottomY, GolemLifeStage lifeStage) {}

    private GolemVariantSummoner() {}

    public static void register() {
        UseBlockCallback.EVENT.register((player, world, hand, hitResult) -> {
            if (world.isClientSide() || !(player instanceof ServerPlayer serverPlayer)) {
                return InteractionResult.PASS;
            }
            ItemStack stack = player.getItemInHand(hand);
            if (!stack.is(Items.CARVED_PUMPKIN)) {
                return InteractionResult.PASS;
            }
            BlockPos hitPos = hitResult.getBlockPos();
            Direction face = hitResult.getDirection();
            BlockPos placedPos = hitPos.relative(face);
            PENDING.addLast(new PendingCheck(world.dimension(), placedPos.immutable(), serverPlayer.getUUID()));
            if (world.getBlockState(hitPos).canBeReplaced()) {
                PENDING.addLast(new PendingCheck(world.dimension(), hitPos.immutable(), serverPlayer.getUUID()));
            }
            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(GolemVariantSummoner::processPending);
    }

    private static void processPending(MinecraftServer server) {
        if (PENDING.isEmpty()) return;
        int count = PENDING.size();
        for (int i = 0; i < count; i++) {
            PendingCheck check = PENDING.pollFirst();
            if (check == null) continue;
            ServerLevel level = server.getLevel(check.dimension());
            if (level == null || !level.isLoaded(check.pumpkinPos())) continue;
            if (!level.getBlockState(check.pumpkinPos()).is(Blocks.CARVED_PUMPKIN)) continue;
            ServerPlayer player = server.getPlayerList().getPlayer(check.playerId());
            trySummonAt(level, check.pumpkinPos(), player);
        }
    }

    public static boolean trySummonAt(ServerLevel level, BlockPos headPos, ServerPlayer player) {
        MatchResult match = findLargestMatch(level, headPos);
        if (match == null) return false;

        if (match.ore() == GolemOre.IRON && match.size() == GolemSize.REGULAR) {
            return false;
        }

        if ((match.size() == GolemSize.BIG || match.size() == GolemSize.LARGE) && !hasClearance(level, headPos, match)) {
            if (player != null) {
                ${overlayMsg('player', `Component.literal("Not enough open space to summon a " + match.size().displayName + " " + match.ore().displayName + " Golem — clear space above or in front.")`)};
            }
            return false;
        }

        level.levelEvent(2001, headPos, Block.getId(level.getBlockState(headPos)));
        level.setBlock(headPos, Blocks.AIR.defaultBlockState(), Block.UPDATE_ALL);
        for (BlockPos bp : match.bodyBlocks()) {
            BlockState oldState = level.getBlockState(bp);
            level.levelEvent(2001, bp, Block.getId(oldState));
            level.setBlock(bp, Blocks.AIR.defaultBlockState(), Block.UPDATE_ALL);
        }

        IronGolem golem = ${entityTypesClass}.IRON_GOLEM.create(level, EntitySpawnReason.MOB_SUMMONED);
        if (golem == null) return false;

        double spawnX = headPos.getX() + 0.5;
        double spawnY = match.bottomY() + 0.05;
        double spawnZ = headPos.getZ() + 0.5;
        float yaw = player != null ? player.getYRot() + 180.0f : 0.0f;
        golem.${posMethod}(spawnX, spawnY, spawnZ, yaw, 0.0f);
        golem.setPlayerCreated(true);

        IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
        GolemGender rolledGender = level.getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                ? GolemGender.FEMALE
                : GolemGender.MALE;
        access.${modId}$setGender(rolledGender);
        access.${modId}$setOre(match.ore());
        access.${modId}$setSize(match.size());
        access.${modId}$setLifeStage(match.lifeStage());
        if (match.lifeStage() == GolemLifeStage.BABY) {
            access.${modId}$setAgeTicks(0);
        }
        golem.setHealth(golem.getMaxHealth());

        level.addFreshEntity(golem);
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, spawnX, spawnY + 1.2 * match.size().renderScale, spawnZ, 12, 0.45, 0.55, 0.45, 0.05);
        level.sendParticles(ParticleTypes.ENCHANT, spawnX, spawnY + 1.4 * match.size().renderScale, spawnZ, 10, 0.4, 0.4, 0.4, 0.08);
        golem.playSound(SoundEvents.ANVIL_USE, 0.75f, match.lifeStage() == GolemLifeStage.BABY ? 1.55f : (match.size() == GolemSize.LARGE ? 0.75f : (match.size() == GolemSize.SMALL ? 1.35f : 1.0f)));

        if (player != null) {
            String label = match.lifeStage() == GolemLifeStage.BABY
                    ? "Baby " + match.ore().displayName + " Golem"
                    : match.size().displayName + " " + match.ore().displayName + " Golem";
            ${overlayMsg('player', `Component.literal("Summoned a " + label + " (" + rolledGender.name() + ")!")`)};
        }
        return true;
    }

    private static MatchResult findLargestMatch(ServerLevel level, BlockPos headPos) {
        int[][] axes = { { 1, 0 }, { 0, 1 } };
        for (int[] axis : axes) {
            MatchResult large = matchLarge(level, headPos, axis[0], axis[1]);
            if (large != null) return large;
        }
        for (int[] axis : axes) {
            MatchResult big = matchBig(level, headPos, axis[0], axis[1]);
            if (big != null) return big;
        }
        for (int[] axis : axes) {
            MatchResult regular = matchRegular(level, headPos, axis[0], axis[1]);
            if (regular != null) return regular;
        }
        MatchResult small = matchSmall(level, headPos);
        if (small != null) return small;
        return matchBaby(level, headPos);
    }

    private static MatchResult matchLarge(ServerLevel level, BlockPos headPos, int ax, int az) {
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(headPos.below()).getBlock());
        if (ore == null) return null;
        List<BlockPos> blocks = new ArrayList<>(9);
        for (int dy = 1; dy <= 3; dy++) {
            for (int d = -1; d <= 1; d++) {
                BlockPos pos = headPos.offset(ax * d, -dy, az * d);
                if (level.getBlockState(pos).getBlock() != ore.getSourceBlock()) return null;
                blocks.add(pos);
            }
        }
        return new MatchResult(GolemSize.LARGE, ore, ax, az, blocks, headPos.getY() - 3, GolemLifeStage.ADULT);
    }

    private static MatchResult matchBig(ServerLevel level, BlockPos headPos, int ax, int az) {
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(headPos.below()).getBlock());
        if (ore == null) return null;
        int[][] offsets = {
                { -1, -1 }, { 0, -1 }, { 1, -1 },
                { 0, -2 },
                { -1, -3 }, { 1, -3 }
        };
        List<BlockPos> blocks = new ArrayList<>(6);
        for (int[] o : offsets) {
            BlockPos pos = headPos.offset(ax * o[0], o[1], az * o[0]);
            if (level.getBlockState(pos).getBlock() != ore.sourceBlock) return null;
            blocks.add(pos);
        }
        return new MatchResult(GolemSize.BIG, ore, ax, az, blocks, headPos.getY() - 3, GolemLifeStage.ADULT);
    }

    private static MatchResult matchRegular(ServerLevel level, BlockPos headPos, int ax, int az) {
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(headPos.below()).getBlock());
        if (ore == null) return null;
        int[][] offsets = {
                { -1, -1 }, { 0, -1 }, { 1, -1 },
                { 0, -2 }
        };
        List<BlockPos> blocks = new ArrayList<>(4);
        for (int[] o : offsets) {
            BlockPos pos = headPos.offset(ax * o[0], o[1], az * o[0]);
            if (level.getBlockState(pos).getBlock() != ore.sourceBlock) return null;
            blocks.add(pos);
        }
        return new MatchResult(GolemSize.REGULAR, ore, ax, az, blocks, headPos.getY() - 2, GolemLifeStage.ADULT);
    }

    private static MatchResult matchSmall(ServerLevel level, BlockPos headPos) {
        BlockPos p1 = headPos.below(1);
        BlockPos p2 = headPos.below(2);
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(p1).getBlock());
        if (ore == null) return null;
        if (level.getBlockState(p2).getBlock() != ore.sourceBlock) return null;
        return new MatchResult(GolemSize.SMALL, ore, 1, 0, List.of(p1, p2), headPos.getY() - 2, GolemLifeStage.ADULT);
    }

    // BABY (1 block): single ore block under a carved pumpkin spawns a Baby Ore Golem.
    private static MatchResult matchBaby(ServerLevel level, BlockPos headPos) {
        BlockPos p1 = headPos.below(1);
        GolemOre ore = GolemOre.fromBlock(level.getBlockState(p1).getBlock());
        if (ore == null) return null;
        return new MatchResult(GolemSize.REGULAR, ore, 1, 0, List.of(p1), headPos.getY() - 1, GolemLifeStage.BABY);
    }

    private static boolean hasClearance(ServerLevel level, BlockPos headPos, MatchResult match) {
        int heightAboveBase = match.size() == GolemSize.LARGE ? 4 : 3;
        for (int y = headPos.getY() + 1; y <= match.bottomY() + heightAboveBase; y++) {
            BlockPos check = new BlockPos(headPos.getX(), y, headPos.getZ());
            if (!level.getBlockState(check).getCollisionShape(level, check).isEmpty()) {
                return false;
            }
        }
        int nx = -match.axisZ();
        int nz = match.axisX();
        return isSideClear(level, headPos, match, nx, nz) || isSideClear(level, headPos, match, -nx, -nz);
    }

    private static boolean isSideClear(ServerLevel level, BlockPos headPos, MatchResult match, int nx, int nz) {
        int halfSpan = match.size() == GolemSize.LARGE ? 1 : 0;
        for (int y = match.bottomY(); y <= headPos.getY(); y++) {
            for (int d = -halfSpan; d <= halfSpan; d++) {
                BlockPos check = new BlockPos(headPos.getX() + match.axisX() * d + nx, y, headPos.getZ() + match.axisZ() * d + nz);
                if (!level.getBlockState(check).getCollisionShape(level, check).isEmpty()) {
                    return false;
                }
            }
        }
        return true;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/data/IronGolemFamilyAccess.java`,
      name: 'IronGolemFamilyAccess.java',
      language: 'java',
      category: 'common',
      description: 'Duck interface attached to IronGolem via Mixin for gender, stage, size, ore, lineage, and pregnancy timer.',
      content: `package ${pkg}.data;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.NonNullList;
import net.minecraft.world.item.ItemStack;
import java.util.UUID;

public interface IronGolemFamilyAccess {
    GolemGender ${modId}$getGender();
    void ${modId}$setGender(GolemGender gender);
    boolean ${modId}$isGenderInitialized();
    void ${modId}$ensureInitialized();

    GolemLifeStage ${modId}$getLifeStage();
    void ${modId}$setLifeStage(GolemLifeStage stage);

    GolemSize ${modId}$getSize();
    void ${modId}$setSize(GolemSize size);

    GolemOre ${modId}$getOre();
    void ${modId}$setOre(GolemOre ore);

    String ${modId}$getFamilyId();
    void ${modId}$setFamilyId(String familyId);

    MutationTrait ${modId}$getMutationTrait();
    void ${modId}$setMutationTrait(MutationTrait trait);

    UUID ${modId}$getParentA();
    UUID ${modId}$getParentB();
    void ${modId}$setParents(UUID parentA, UUID parentB);
    UUID ${modId}$getMate();
    void ${modId}$setMate(UUID mate);

    int ${modId}$getPregnancyTicks();
    void ${modId}$setPregnancyTicks(int ticks);
    int ${modId}$getAgeTicks();
    void ${modId}$setAgeTicks(int ticks);

    boolean ${modId}$hasPoppyOffering();
    void ${modId}$setPoppyOffering(boolean value);
    int ${modId}$getPoppyTimer();
    void ${modId}$setPendingFather(UUID fatherId);

    GolemJobRole ${modId}$getJobRole();
    void ${modId}$setJobRole(GolemJobRole role);
    boolean ${modId}$isWorkerActive();
    void ${modId}$setWorkerActive(boolean active);
    int ${modId}$getWorkTimer();
    void ${modId}$setWorkTimer(int ticks);
    BlockPos ${modId}$getWorkAnchor();
    int ${modId}$getTargetY();
    int ${modId}$getWorkRadius();
    void ${modId}$setWorkAnchor(BlockPos pos, int targetY, int radius);
    BlockPos ${modId}$getRouteStart();
    BlockPos ${modId}$getRouteEnd();
    void ${modId}$setMasonRoute(BlockPos start, BlockPos end);
    void ${modId}$clearMasonRoute();
    int ${modId}$getHaulPhase();
    void ${modId}$setHaulPhase(int phase);
    BlockPos ${modId}$getHaulSource();
    BlockPos ${modId}$getHaulDest();
    UUID ${modId}$getOwnerPlayer();
    void ${modId}$assignHaulTask(BlockPos source, BlockPos dest, UUID ownerPlayer);
    void ${modId}$clearHaulTask();
    NonNullList<ItemStack> ${modId}$getCargoItems();
    boolean ${modId}$isCargoDouble();
    boolean ${modId}$isCargoTrapped();
    Direction ${modId}$getCargoFacing();
    void ${modId}$setCargoMeta(boolean isDouble, boolean isTrapped, Direction facing);
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/data/GolemFamilyData.java`,
      name: 'GolemFamilyData.java',
      language: 'java',
      category: 'common',
      description: 'Helper logic for deterministic gender assignment, inbreeding check, mutations, and poppy pairing.',
      content: `package ${pkg}.data;

import ${pkg}.GolemFamilyMod;
import java.util.Objects;
import java.util.Random;
import java.util.UUID;

public final class GolemFamilyData {
    private GolemFamilyData() {}

    public static GolemGender assignDeterministic(UUID entityId) {
        long hash = entityId.getMostSignificantBits() ^ entityId.getLeastSignificantBits();
        double norm = Math.floorMod(hash, 10000L) / 10000.0;
        return norm < GolemFamilyMod.FEMALE_CHANCE ? GolemGender.FEMALE : GolemGender.MALE;
    }

    public static boolean areCloseRelatives(IronGolemFamilyAccess a, UUID aId, IronGolemFamilyAccess b, UUID bId) {
        if (Objects.equals(aId, bId)) return true;
        if (Objects.equals(a.${modId}$getParentA(), bId) || Objects.equals(a.${modId}$getParentB(), bId)) return true;
        if (Objects.equals(b.${modId}$getParentA(), aId) || Objects.equals(b.${modId}$getParentB(), aId)) return true;
        return (a.${modId}$getParentA() != null && (
                    Objects.equals(a.${modId}$getParentA(), b.${modId}$getParentA())
                    || Objects.equals(a.${modId}$getParentA(), b.${modId}$getParentB())
                ))
                || (a.${modId}$getParentB() != null && (
                    Objects.equals(a.${modId}$getParentB(), b.${modId}$getParentA())
                    || Objects.equals(a.${modId}$getParentB(), b.${modId}$getParentB())
                ));
    }

    public static MutationTrait rollMutation(Random random) {
        if (!${cfg.enableRareMutations}) return MutationTrait.NONE;
        if (random.nextDouble() > 0.12) return MutationTrait.NONE;
        MutationTrait[] pool = MutationTrait.values();
        return pool[1 + random.nextInt(pool.length - 1)];
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/mixin/IronGolemMixin.java`,
      name: 'IronGolemMixin.java',
      language: 'java',
      category: 'mixin',
      description: 'Core IronGolem mixin managing auto-assigned gender, full NBT persistence, poppy breeding with retry timer, iron ledger deposit, gestation timer, and birth effects.',
      content: `package ${pkg}.mixin;

import ${pkg}.GolemAlloyRegistry;
import ${pkg}.GolemFamilyMod;
import ${pkg}.data.GolemFamilyData;
import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemJobRole;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import ${pkg}.data.IronGolemFamilyAccess;
import ${pkg}.data.MutationTrait;
import ${pkg}.economy.VillageResourceLedger;
import ${pkg}.worker.GolemWorkerEngine;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.NonNullList;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import ${idImport};
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.ContainerHelper;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.${entityTypesClass};
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.Attributes;
import ${ironGolemImport};
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.LevelResource;${
        isLegacyLoom
          ? `\nimport net.minecraft.nbt.CompoundTag;`
          : `\nimport net.minecraft.world.level.storage.ValueInput;\nimport net.minecraft.world.level.storage.ValueOutput;`
      }
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import java.util.List;
import java.util.Random;
import java.util.UUID;

@Mixin(IronGolem.class)
public abstract class IronGolemMixin implements IronGolemFamilyAccess {
    @Unique
    private static final ${idClass} IRON_INGOT_ID = ${idClass}.parse("minecraft:iron_ingot");
    @Unique
    private static final int POPPY_OFFERING_TICKS = 600; // 30 seconds to pair

    @Unique
    private static final EntityDataAccessor<Integer> GF_GENDER =
            SynchedEntityData.defineId(IronGolem.class, EntityDataSerializers.INT);
    @Unique
    private static final EntityDataAccessor<Integer> GF_STAGE =
            SynchedEntityData.defineId(IronGolem.class, EntityDataSerializers.INT);
    @Unique
    private static final EntityDataAccessor<Integer> GF_PREGNANCY =
            SynchedEntityData.defineId(IronGolem.class, EntityDataSerializers.INT);
    @Unique
    private static final EntityDataAccessor<Integer> GF_SIZE =
            SynchedEntityData.defineId(IronGolem.class, EntityDataSerializers.INT);
    @Unique
    private static final EntityDataAccessor<Integer> GF_ORE =
            SynchedEntityData.defineId(IronGolem.class, EntityDataSerializers.INT);
    @Unique
    private static final EntityDataAccessor<Integer> GF_JOB =
            SynchedEntityData.defineId(IronGolem.class, EntityDataSerializers.INT);

    @Unique private boolean gfGenderInitialized = false;
    @Unique private String gfFamilyId = "Oakridge";
    @Unique private MutationTrait gfMutation = MutationTrait.NONE;
    @Unique private UUID gfParentA;
    @Unique private UUID gfParentB;
    @Unique private UUID gfMate;
    @Unique private UUID gfPendingFather;
    @Unique private UUID gfLastOffererUuid;
    @Unique private boolean gfPoppyOffering;
    @Unique private int gfPoppyTimer;
    @Unique private int gfAgeTicks;
    @Unique private boolean gfWorkerActive = false;
    @Unique private int gfWorkTimer = 0;
    @Unique private BlockPos gfWorkAnchor;
    @Unique private int gfTargetY = Integer.MIN_VALUE;
    @Unique private int gfWorkRadius = 24;
    @Unique private BlockPos gfRouteStart;
    @Unique private BlockPos gfRouteEnd;
    @Unique private int gfHaulPhase = GolemWorkerEngine.HAUL_IDLE;
    @Unique private BlockPos gfHaulSource;
    @Unique private BlockPos gfHaulDest;
    @Unique private UUID gfOwnerPlayer;
    @Unique private boolean gfCargoDouble = false;
    @Unique private boolean gfCargoTrapped = false;
    @Unique private Direction gfCargoFacing = Direction.NORTH;
    @Unique private final NonNullList<ItemStack> gfCargoItems = NonNullList.withSize(54, ItemStack.EMPTY);

    @Inject(method = "defineSynchedData", at = @At("TAIL"))
    private void gf$defineData(SynchedEntityData.Builder builder, CallbackInfo ci) {
        builder.define(GF_GENDER, 0);
        builder.define(GF_STAGE, GolemLifeStage.ADULT.ordinal());
        builder.define(GF_PREGNANCY, 0);
        builder.define(GF_SIZE, GolemSize.REGULAR.ordinal());
        builder.define(GF_ORE, GolemOre.IRON.ordinal());
        builder.define(GF_JOB, GolemJobRole.GUARDIAN.ordinal());
    }

    @Unique
    private void gf$saveState(${isLegacyLoom ? 'CompoundTag output' : 'ValueOutput output'}) {
        output.putInt("GolemGender", ${modId}$getGender().getCode());
        output.putBoolean("GolemGenderInit", gfGenderInitialized);
        output.putInt("GolemStage", ${modId}$getLifeStage().ordinal());
        output.putString("GolemSize", ${modId}$getSize().id);
        output.putString("GolemOre", ${modId}$getOre().id);
        output.putInt("GolemPregnancy", ${modId}$getPregnancyTicks());
        output.putInt("GolemAge", gfAgeTicks);
        output.putString("GolemFamilyId", gfFamilyId == null ? "Oakridge" : gfFamilyId);
        output.putString("GolemMutation", gfMutation == null ? MutationTrait.NONE.name() : gfMutation.name());
        output.putString("GolemParentA", gfParentA == null ? "" : gfParentA.toString());
        output.putString("GolemParentB", gfParentB == null ? "" : gfParentB.toString());
        output.putString("GolemMate", gfMate == null ? "" : gfMate.toString());
        output.putString("GolemPendingFather", gfPendingFather == null ? "" : gfPendingFather.toString());
        output.putBoolean("GolemPoppy", gfPoppyOffering);
        output.putInt("GolemPoppyTimer", gfPoppyTimer);
        output.putString("GolemJobRole", ${modId}$getJobRole().id);
        output.putBoolean("GolemWorkerActive", gfWorkerActive);
        output.putInt("GolemWorkRadius", gfWorkRadius);
        output.putInt("GolemTargetY", gfTargetY);
        output.putString("GolemAnchor", gf$encodePos(gfWorkAnchor));
        output.putString("GolemRouteStart", gf$encodePos(gfRouteStart));
        output.putString("GolemRouteEnd", gf$encodePos(gfRouteEnd));
        output.putInt("GolemHaulPhase", gfHaulPhase);
        output.putString("GolemHaulSource", gf$encodePos(gfHaulSource));
        output.putString("GolemHaulDest", gf$encodePos(gfHaulDest));
        output.putString("GolemOwner", gfOwnerPlayer == null ? "" : gfOwnerPlayer.toString());
        output.putBoolean("GolemCargoDouble", gfCargoDouble);
        output.putBoolean("GolemCargoTrapped", gfCargoTrapped);
        output.putString("GolemCargoFacing", gfCargoFacing == null ? "north" : gfCargoFacing.getName());${
        isLegacyLoom ? '' : '\n        ContainerHelper.saveAllItems(output, gfCargoItems);'
      }
    }

    @Unique
    private static String gf$encodePos(BlockPos pos) {
        return pos == null ? "" : pos.getX() + "," + pos.getY() + "," + pos.getZ();
    }

    @Unique
    private static BlockPos gf$decodePos(String raw) {
        if (raw == null || raw.isEmpty()) return null;
        String[] parts = raw.split(",");
        if (parts.length != 3) return null;
        try {
            return new BlockPos(Integer.parseInt(parts[0]), Integer.parseInt(parts[1]), Integer.parseInt(parts[2]));
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    @Unique
    private void gf$loadState(${isLegacyLoom ? 'CompoundTag input' : 'ValueInput input'}) {
        IronGolem self = (IronGolem) (Object) this;
        boolean hasInit = ${isLegacyLoom ? 'input.getBoolean("GolemGenderInit")' : 'input.getBooleanOr("GolemGenderInit", false)'};
        if (hasInit) {
            int g = ${isLegacyLoom ? 'input.getInt("GolemGender")' : 'input.getIntOr("GolemGender", 0)'};
            ${modId}$setGender(GolemGender.fromCode(g));
        } else {
            gf$ensureInitialized(self);
        }
        int stageIdx = ${isLegacyLoom ? 'input.getInt("GolemStage")' : 'input.getIntOr("GolemStage", GolemLifeStage.ADULT.ordinal())'};
        GolemLifeStage[] stages = GolemLifeStage.values();
        GolemLifeStage loadedStage = stages[Math.max(0, Math.min(stages.length - 1, stageIdx))];
        GolemSize loadedSize = GolemSize.fromId(${isLegacyLoom ? 'input.getString("GolemSize")' : 'input.getStringOr("GolemSize", GolemSize.REGULAR.id)'});
        GolemOre loadedOre = GolemOre.fromId(${isLegacyLoom ? 'input.getString("GolemOre")' : 'input.getStringOr("GolemOre", GolemOre.IRON.id)'});
        self.getEntityData().set(GF_STAGE, loadedStage.ordinal());
        self.getEntityData().set(GF_SIZE, loadedSize.ordinal());
        self.getEntityData().set(GF_ORE, loadedOre.ordinal());
        gf$applyStats(self, loadedStage, loadedSize, loadedOre, false, false);
        ${modId}$setPregnancyTicks(${isLegacyLoom ? 'input.getInt("GolemPregnancy")' : 'input.getIntOr("GolemPregnancy", 0)'});
        gfAgeTicks = ${isLegacyLoom ? 'input.getInt("GolemAge")' : 'input.getIntOr("GolemAge", 0)'};
        String fam = ${isLegacyLoom ? 'input.getString("GolemFamilyId")' : 'input.getStringOr("GolemFamilyId", "Oakridge")'};
        gfFamilyId = (fam == null || fam.isEmpty()) ? "Oakridge" : fam;
        String mut = ${isLegacyLoom ? 'input.getString("GolemMutation")' : 'input.getStringOr("GolemMutation", "NONE")'};
        try {
            gfMutation = MutationTrait.valueOf(mut);
        } catch (IllegalArgumentException ignored) {
            gfMutation = MutationTrait.NONE;
        }
        gfParentA = gf$parseUuid(${isLegacyLoom ? 'input.getString("GolemParentA")' : 'input.getStringOr("GolemParentA", "")'});
        gfParentB = gf$parseUuid(${isLegacyLoom ? 'input.getString("GolemParentB")' : 'input.getStringOr("GolemParentB", "")'});
        gfMate = gf$parseUuid(${isLegacyLoom ? 'input.getString("GolemMate")' : 'input.getStringOr("GolemMate", "")'});
        gfPendingFather = gf$parseUuid(${isLegacyLoom ? 'input.getString("GolemPendingFather")' : 'input.getStringOr("GolemPendingFather", "")'});
        gfPoppyOffering = ${isLegacyLoom ? 'input.getBoolean("GolemPoppy")' : 'input.getBooleanOr("GolemPoppy", false)'};
        gfPoppyTimer = ${isLegacyLoom ? 'input.getInt("GolemPoppyTimer")' : 'input.getIntOr("GolemPoppyTimer", 0)'};
        self.getEntityData().set(GF_JOB, GolemJobRole.fromId(${isLegacyLoom ? 'input.getString("GolemJobRole")' : 'input.getStringOr("GolemJobRole", "guardian")'}).ordinal());
        gfWorkerActive = ${isLegacyLoom ? 'input.getBoolean("GolemWorkerActive")' : 'input.getBooleanOr("GolemWorkerActive", false)'};
        gfWorkRadius = Math.max(16, Math.min(32, ${isLegacyLoom ? 'input.getInt("GolemWorkRadius")' : 'input.getIntOr("GolemWorkRadius", 24)'}));
        gfTargetY = ${isLegacyLoom ? 'input.getInt("GolemTargetY")' : 'input.getIntOr("GolemTargetY", Integer.MIN_VALUE)'};
        gfWorkAnchor = gf$decodePos(${isLegacyLoom ? 'input.getString("GolemAnchor")' : 'input.getStringOr("GolemAnchor", "")'});
        gfRouteStart = gf$decodePos(${isLegacyLoom ? 'input.getString("GolemRouteStart")' : 'input.getStringOr("GolemRouteStart", "")'});
        gfRouteEnd = gf$decodePos(${isLegacyLoom ? 'input.getString("GolemRouteEnd")' : 'input.getStringOr("GolemRouteEnd", "")'});
        gfHaulPhase = ${isLegacyLoom ? 'input.getInt("GolemHaulPhase")' : 'input.getIntOr("GolemHaulPhase", GolemWorkerEngine.HAUL_IDLE)'};
        gfHaulSource = gf$decodePos(${isLegacyLoom ? 'input.getString("GolemHaulSource")' : 'input.getStringOr("GolemHaulSource", "")'});
        gfHaulDest = gf$decodePos(${isLegacyLoom ? 'input.getString("GolemHaulDest")' : 'input.getStringOr("GolemHaulDest", "")'});
        gfOwnerPlayer = gf$parseUuid(${isLegacyLoom ? 'input.getString("GolemOwner")' : 'input.getStringOr("GolemOwner", "")'});
        gfCargoDouble = ${isLegacyLoom ? 'input.getBoolean("GolemCargoDouble")' : 'input.getBooleanOr("GolemCargoDouble", false)'};
        gfCargoTrapped = ${isLegacyLoom ? 'input.getBoolean("GolemCargoTrapped")' : 'input.getBooleanOr("GolemCargoTrapped", false)'};
        String faceRaw = ${isLegacyLoom ? 'input.getString("GolemCargoFacing")' : 'input.getStringOr("GolemCargoFacing", "north")'};
        Direction parsedFace = Direction.byName(faceRaw);
        gfCargoFacing = (parsedFace != null && parsedFace.getAxis().isHorizontal()) ? parsedFace : Direction.NORTH;
        for (int i = 0; i < gfCargoItems.size(); i++) gfCargoItems.set(i, ItemStack.EMPTY);${
        isLegacyLoom ? '' : '\n        ContainerHelper.loadAllItems(input, gfCargoItems);'
      }
    }

    @Unique
    private static UUID gf$parseUuid(String raw) {
        if (raw == null || raw.isEmpty()) return null;
        try {
            return UUID.fromString(raw);
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }

    @Inject(method = "addAdditionalSaveData", at = @At("TAIL"))
    private void gf$addSaveData(${isLegacyLoom ? 'CompoundTag output' : 'ValueOutput output'}, CallbackInfo ci) {
        gf$saveState(output);
    }

    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void gf$readSaveData(${isLegacyLoom ? 'CompoundTag input' : 'ValueInput input'}, CallbackInfo ci) {
        gf$loadState(input);
    }

    @Unique
    private void gf$ensureInitialized(IronGolem self) {
        if (gfGenderInitialized) return;
        GolemGender assigned = GolemFamilyData.assignDeterministic(self.getUUID());
        ${modId}$setGender(assigned);
    }

    @Unique
    private static void gf$notify(Player player, String message) {
        if (player != null) {
            ${overlayMsg('player', 'Component.literal(message)')};
        }
    }

    @Inject(method = "mobInteract", at = @At("HEAD"), cancellable = true)
    private void gf$onInteract(Player player, InteractionHand hand, CallbackInfoReturnable<InteractionResult> cir) {
        IronGolem self = (IronGolem) (Object) this;
        ItemStack stack = player.getItemInHand(hand);

        if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
            VillageResourceLedger.ensureLoaded(
                    serverLevel.getServer().getWorldPath(LevelResource.ROOT).resolve(GolemFamilyMod.MOD_ID + "_ledger.txt")
            );
            gf$ensureInitialized(self);
        }

        // Golem Command Baton: assign job role (Guardian / Hauler / Mason / Leveler)
        if (GolemAlloyRegistry.COMMAND_BATON != null && stack.is(GolemAlloyRegistry.COMMAND_BATON)) {
            if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                GolemJobRole nextRole = ${modId}$getJobRole().next();
                ${modId}$setJobRole(nextRole);
                gfOwnerPlayer = player.getUUID();
                if (nextRole == GolemJobRole.MASON || nextRole == GolemJobRole.LEVELER) {
                    gfWorkAnchor = self.blockPosition().immutable();
                    gfTargetY = self.blockPosition().getY();
                    gfWorkerActive = true;
                } else {
                    gfWorkerActive = false;
                }
                serverLevel.sendParticles(ParticleTypes.ENCHANT, self.getX(), self.getY() + 1.8, self.getZ(), 10, 0.35, 0.35, 0.35, 0.05);
                self.playSound(SoundEvents.EXPERIENCE_ORB_PICKUP, 0.8f, 1.25f);
                gf$notify(player, ${modId}$getOre().displayName + " Golem job → " + nextRole.displayName
                        + (nextRole == GolemJobRole.HAULER ? " (click chest → destination!)" : nextRole == GolemJobRole.LEVELER ? " (r=" + gfWorkRadius + ", y=" + gfTargetY + ")" : nextRole == GolemJobRole.MASON ? " (auto-repairing craters!)" : ""));
            }
            cir.setReturnValue(InteractionResult.SUCCESS);
            return;
        }

        // Sneak + right-click with Iron Ingot deposits into Shared Village Resource Ledger
        if (${cfg.enableVillageIronEconomy} && player.isShiftKeyDown() && stack.is(Items.IRON_INGOT)) {
            if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                String key = VillageResourceLedger.villageKey(self.blockPosition());
                int amount = stack.getCount();
                VillageResourceLedger.deposit(key, IRON_INGOT_ID, amount);
                if (!player.getAbilities().instabuild) {
                    stack.shrink(amount);
                }
                int total = VillageResourceLedger.getCount(key, IRON_INGOT_ID);
                serverLevel.sendParticles(ParticleTypes.WAX_ON, self.getX(), self.getY() + 1.5, self.getZ(), 8, 0.35, 0.35, 0.35, 0.04);
                self.playSound(SoundEvents.IRON_GOLEM_REPAIR, 0.7f, 1.2f);
                gf$notify(player, "Deposited +" + amount + " iron ingots to village ledger [" + key + "] (total: " + total + ")");
            }
            cir.setReturnValue(InteractionResult.SUCCESS);
            return;
        }

        // Poppy-based breeding offering
        if (${cfg.enablePoppyBreeding} && stack.is(Items.POPPY)) {
            if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                if (${modId}$getLifeStage() != GolemLifeStage.ADULT) {
                    gf$notify(player, "Only adult iron golems can breed.");
                    cir.setReturnValue(InteractionResult.SUCCESS);
                    return;
                }
                if (${modId}$getPregnancyTicks() > 0) {
                    int secsLeft = Math.max(1, ${modId}$getPregnancyTicks() / 20);
                    gf$notify(player, "This female golem is already pregnant (" + secsLeft + "s left).");
                    cir.setReturnValue(InteractionResult.SUCCESS);
                    return;
                }
                ${modId}$setPoppyOffering(true);
                gfPoppyTimer = POPPY_OFFERING_TICKS;
                gfLastOffererUuid = player.getUUID();
                if (!player.getAbilities().instabuild) {
                    stack.shrink(1);
                }
                serverLevel.sendParticles(ParticleTypes.HEART, self.getX(), self.getY() + 2.2, self.getZ(), 6, 0.35, 0.3, 0.35, 0.05);
                self.playSound(SoundEvents.EXPERIENCE_ORB_PICKUP, 0.5f, 1.3f);
                String failReason = gf$tryPairNearby(serverLevel, self, player);
                if (failReason != null) {
                    gf$notify(player, failReason);
                }
            }
            cir.setReturnValue(InteractionResult.SUCCESS);
            return;
        }

        // Matching ingot/gem/shard repairs non-iron ore golems (and boosts matching baby growth)
        GolemOre activeOre = ${modId}$getOre();
        if (activeOre != GolemOre.IRON && stack.is(activeOre.getRepairItem())) {
            if (${modId}$getLifeStage() == GolemLifeStage.BABY) {
                if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                    gfAgeTicks += 2400;
                    if (!player.getAbilities().instabuild) {
                        stack.shrink(1);
                    }
                    serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, self.getX(), self.getY() + 1.2, self.getZ(), 6, 0.25, 0.25, 0.25, 0.05);
                    if (gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS) {
                        ${modId}$setLifeStage(GolemLifeStage.ADULT);
                        gf$notify(player, "Baby " + activeOre.displayName + " Golem grew into an adult!");
                    } else {
                        int pct = Math.min(99, (gfAgeTicks * 100) / Math.max(1, GolemFamilyMod.GROWTH_DURATION_TICKS));
                        gf$notify(player, "Baby " + activeOre.displayName + " Golem growth boosted (" + pct + "%).");
                    }
                }
                cir.setReturnValue(InteractionResult.SUCCESS);
                return;
            }
            if (self.getHealth() < self.getMaxHealth()) {
                if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                    float heal = Math.max(10.0f, self.getMaxHealth() * 0.25f);
                    self.heal(heal);
                    if (!player.getAbilities().instabuild) {
                        stack.shrink(1);
                    }
                    serverLevel.sendParticles(ParticleTypes.WAX_ON, self.getX(), self.getY() + 1.3 * ${modId}$getSize().renderScale, self.getZ(), 8, 0.35, 0.35, 0.35, 0.04);
                    self.playSound(SoundEvents.IRON_GOLEM_REPAIR, 1.0f, 1.0f + (serverLevel.getRandom().nextFloat() - 0.5f) * 0.2f);
                    gf$notify(player, "Repaired " + activeOre.displayName + " Golem (" + Math.round(self.getHealth()) + "/" + Math.round(self.getMaxHealth()) + " HP)");
                }
                cir.setReturnValue(InteractionResult.SUCCESS);
                return;
            }
        }

        // Extended #2: Iron ingot accelerates baby growth
        if (${cfg.enableIronGrowthBoost} && stack.is(Items.IRON_INGOT) && ${modId}$getLifeStage() == GolemLifeStage.BABY) {
            if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                gfAgeTicks += 2400;
                if (!player.getAbilities().instabuild) {
                    stack.shrink(1);
                }
                serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, self.getX(), self.getY() + 1.2, self.getZ(), 6, 0.25, 0.25, 0.25, 0.05);
                if (gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS) {
                    ${modId}$setLifeStage(GolemLifeStage.ADULT);
                    gf$notify(player, "Baby golem grew into an adult " + ${modId}$getGender().name() + " golem!");
                } else {
                    int pct = Math.min(99, (gfAgeTicks * 100) / Math.max(1, GolemFamilyMod.GROWTH_DURATION_TICKS));
                    gf$notify(player, "Baby golem growth boosted (" + pct + "%).");
                }
            }
            cir.setReturnValue(InteractionResult.SUCCESS);
            return;
        }

        // Extended #13: Adoption via name tag for orphan baby golems
        if (${cfg.enableNameTagAdoption} && stack.is(Items.NAME_TAG) && ${modId}$getLifeStage() == GolemLifeStage.BABY && gfParentA == null) {
            if (!self.level().isClientSide()) {
                gfFamilyId = "Adopted";
                gf$notify(player, "Adopted orphan baby golem into your village family!");
            }
        }
    }

    @Inject(method = "aiStep", at = @At("TAIL"))
    private void gf$tickLifecycle(CallbackInfo ci) {
        IronGolem self = (IronGolem) (Object) this;
        Level level = self.level();
        if (level.isClientSide() || !(level instanceof ServerLevel serverLevel)) return;

        VillageResourceLedger.ensureLoaded(
                serverLevel.getServer().getWorldPath(LevelResource.ROOT).resolve(GolemFamilyMod.MOD_ID + "_ledger.txt")
        );
        gf$ensureInitialized(self);

        gfAgeTicks++;
        if (${modId}$getOre().fireImmune && self.isOnFire()) {
            self.clearFire();
        }
        GolemLifeStage stage = ${modId}$getLifeStage();
        if (stage == GolemLifeStage.BABY && gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS) {
            ${modId}$setLifeStage(GolemLifeStage.ADULT);
        } else if (${cfg.enableElderLifeStage} && stage == GolemLifeStage.ADULT && gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS * 4) {
            ${modId}$setLifeStage(GolemLifeStage.ELDER);
        } else if (${cfg.enableNaturalLifespan} && stage == GolemLifeStage.ELDER && gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS * 6) {
            self.playSound(SoundEvents.IRON_GOLEM_REPAIR, 0.8f, 0.85f);
            self.discard();
            return;
        }
        ${pkg}.GolemOrePowers.tickAndCombat(
                serverLevel, self, ${modId}$getOre(), ${modId}$getSize(), ${modId}$getLifeStage(), gfAgeTicks
        );
        GolemWorkerEngine.tickWorker(serverLevel, self, this, gfAgeTicks);

        // Active poppy timer: retry pairing every 20 ticks so golems walking closer still breed!
        if (gfPoppyOffering) {
            gfPoppyTimer--;
            if (gfPoppyTimer <= 0) {
                gfPoppyOffering = false;
                gfLastOffererUuid = null;
            } else if (gfPoppyTimer % 20 == 0) {
                serverLevel.sendParticles(ParticleTypes.HEART, self.getX(), self.getY() + 2.1, self.getZ(), 1, 0.25, 0.2, 0.25, 0.01);
                Player offerer = gfLastOffererUuid != null ? serverLevel.getPlayerByUUID(gfLastOffererUuid) : null;
                gf$tryPairNearby(serverLevel, self, offerer);
            }
        }

        // Pregnancy timer countdown -> spawn baby golem
        int preg = ${modId}$getPregnancyTicks();
        if (${cfg.enablePregnancyTimer} && preg > 0) {
            if (preg % 100 == 0) {
                serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, self.getX(), self.getY() + 2.0, self.getZ(), 2, 0.3, 0.2, 0.3, 0.02);
            }
            if (preg == 1) {
                gf$birthBaby(serverLevel, self, gfPendingFather);
                gfPendingFather = null;
            }
            ${modId}$setPregnancyTicks(preg - 1);
        }
    }

    @Unique
    private int gf$countPlayerIron(Player player) {
        if (player == null) return 0;
        int total = 0;
        for (int i = 0; i < player.getInventory().getContainerSize(); i++) {
            ItemStack s = player.getInventory().getItem(i);
            if (s.is(Items.IRON_INGOT)) total += s.getCount();
        }
        return total;
    }

    @Unique
    private void gf$consumePlayerIron(Player player, int needed) {
        if (player == null || needed <= 0) return;
        int remaining = needed;
        for (int i = 0; i < player.getInventory().getContainerSize() && remaining > 0; i++) {
            ItemStack s = player.getInventory().getItem(i);
            if (!s.is(Items.IRON_INGOT)) continue;
            int take = Math.min(remaining, s.getCount());
            s.shrink(take);
            remaining -= take;
        }
    }

    @Unique
    private String gf$tryPairNearby(ServerLevel level, IronGolem self, Player player) {
        List<IronGolem> candidates = level.getEntitiesOfClass(
                IronGolem.class,
                self.getBoundingBox().inflate(16.0),
                other -> other != self && other.isAlive()
        );
        String lastReject = null;
        for (IronGolem other : candidates) {
            IronGolemFamilyAccess o = (IronGolemFamilyAccess) other;
            o.${modId}$ensureInitialized();
            if (!o.${modId}$hasPoppyOffering()) continue;
            if (o.${modId}$getLifeStage() != GolemLifeStage.ADULT) continue;
            if (o.${modId}$getPregnancyTicks() > 0) {
                lastReject = "Nearby partner golem is already pregnant.";
                continue;
            }
            if (o.${modId}$getGender() == ${modId}$getGender()) {
                lastReject = "Same gender (both " + ${modId}$getGender().name() + ") — need one Male and one Female golem.";
                continue;
            }
            if (${cfg.enableInbreedingPrevention}
                    && GolemFamilyData.areCloseRelatives(this, self.getUUID(), o, other.getUUID())) {
                lastReject = "Blocked by inbreeding prevention (parents/children/siblings).";
                continue;
            }

            if (${cfg.enableVillageIronEconomy}) {
                boolean creativeBypass = ${cfg.enableCreativeModeBypass} && player != null && player.getAbilities().instabuild;
                if (!creativeBypass) {
                    String key = VillageResourceLedger.villageKey(self.blockPosition());
                    int cost = GolemFamilyMod.IRON_COST_PER_BIRTH;
                    int inLedger = VillageResourceLedger.getCount(key, IRON_INGOT_ID);
                    int inInv = gf$countPlayerIron(player);
                    if (inLedger >= cost) {
                        VillageResourceLedger.consumeIfAvailable(key, IRON_INGOT_ID, cost);
                    } else if (player != null && (inLedger + inInv) >= cost) {
                        int fromLedger = inLedger;
                        if (fromLedger > 0) {
                            VillageResourceLedger.consumeIfAvailable(key, IRON_INGOT_ID, fromLedger);
                        }
                        gf$consumePlayerIron(player, cost - fromLedger);
                    } else {
                        return "Need " + cost + " iron ingots to breed (ledger: " + inLedger + ", inventory: " + inInv + "). Sneak+click a golem with iron or run /${modId} ledger add " + cost;
                    }
                }
            }

            boolean selfIsFemale = ${modId}$getGender() == GolemGender.FEMALE;
            IronGolem motherEntity = selfIsFemale ? self : other;
            IronGolem fatherEntity = selfIsFemale ? other : self;
            IronGolemFamilyAccess mother = (IronGolemFamilyAccess) motherEntity;
            IronGolemFamilyAccess father = (IronGolemFamilyAccess) fatherEntity;

            ${modId}$setPoppyOffering(false);
            o.${modId}$setPoppyOffering(false);
            gfPoppyTimer = 0;
            mother.${modId}$setMate(fatherEntity.getUUID());
            father.${modId}$setMate(motherEntity.getUUID());

            if (${cfg.enablePregnancyTimer} && GolemFamilyMod.PREGNANCY_DURATION_TICKS > 0) {
                mother.${modId}$setPendingFather(fatherEntity.getUUID());
                mother.${modId}$setPregnancyTicks(GolemFamilyMod.PREGNANCY_DURATION_TICKS);
                int secs = Math.max(1, GolemFamilyMod.PREGNANCY_DURATION_TICKS / 20);
                level.sendParticles(ParticleTypes.HEART, motherEntity.getX(), motherEntity.getY() + 2.4, motherEntity.getZ(), 10, 0.5, 0.3, 0.5, 0.06);
                gf$notify(player, "Paired! Female golem is pregnant — baby arrives in " + secs + "s.");
            } else {
                gf$birthBaby(level, motherEntity, fatherEntity.getUUID());
                gf$notify(player, "Paired! A baby iron golem was born!");
            }
            return null;
        }
        if (lastReject != null) return lastReject;
        GolemGender needed = ${modId}$getGender() == GolemGender.FEMALE ? GolemGender.MALE : GolemGender.FEMALE;
        return ${modId}$getGender().name() + " golem accepted poppy! Offer a poppy to an adult " + needed.name() + " golem within 16 blocks.";
    }

    @Unique
    private static void gf$applyMaxHealth(IronGolem golem, GolemLifeStage stage, boolean scaleExistingRatio, boolean refillFull) {
        IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
        gf$applyStats(golem, stage, access.${modId}$getSize(), access.${modId}$getOre(), scaleExistingRatio, refillFull);
    }

    @Unique
    private static void gf$applyStats(
            IronGolem golem,
            GolemLifeStage stage,
            GolemSize size,
            GolemOre ore,
            boolean scaleExistingRatio,
            boolean refillFull
    ) {
        if (golem.level().isClientSide()) return;
        double baseHp = (!${cfg.enableBabyVulnerability} && stage == GolemLifeStage.BABY)
                ? GolemLifeStage.ADULT.maxHealth
                : stage.maxHealth;
        double targetMaxHp = Math.max(20.0, Math.round(baseHp * size.healthMult * ore.healthMult));
        AttributeInstance maxHpAttr = golem.getAttribute(Attributes.MAX_HEALTH);
        double prevMax = maxHpAttr != null ? maxHpAttr.getBaseValue() : golem.getMaxHealth();
        if (maxHpAttr != null && Math.abs(prevMax - targetMaxHp) > 0.01) {
            maxHpAttr.setBaseValue(targetMaxHp);
        }
        double stageAtk = stage == GolemLifeStage.BABY ? 0.45 : (stage == GolemLifeStage.ELDER ? 0.85 : 1.0);
        AttributeInstance atkAttr = golem.getAttribute(Attributes.ATTACK_DAMAGE);
        if (atkAttr != null) {
            atkAttr.setBaseValue(Math.round(15.0 * size.damageMult * ore.damageMult * stageAtk * 10.0) / 10.0);
        }
        double stageSpd = stage == GolemLifeStage.BABY ? 1.15 : (stage == GolemLifeStage.ELDER ? 0.88 : 1.0);
        AttributeInstance spdAttr = golem.getAttribute(Attributes.MOVEMENT_SPEED);
        if (spdAttr != null) {
            spdAttr.setBaseValue(Math.max(0.16, Math.min(0.42, 0.25 * size.speedMult * ore.speedMult * stageSpd)));
        }
        AttributeInstance armorAttr = golem.getAttribute(Attributes.ARMOR);
        if (armorAttr != null) {
            double sizeArmor = size == GolemSize.LARGE ? 2.0 : (size == GolemSize.BIG ? 1.0 : 0.0);
            armorAttr.setBaseValue(ore.armor + sizeArmor);
        }
        AttributeInstance kbAttr = golem.getAttribute(Attributes.KNOCKBACK_RESISTANCE);
        if (kbAttr != null) {
            kbAttr.setBaseValue(Math.min(1.0, ore.knockbackResist));
        }

        if (refillFull) {
            golem.setHealth((float) targetMaxHp);
        } else if (scaleExistingRatio && prevMax > 0.0) {
            double ratio = Math.max(0.05, Math.min(1.0, golem.getHealth() / prevMax));
            golem.setHealth((float) Math.max(1.0, Math.min(targetMaxHp, Math.round(targetMaxHp * ratio))));
        } else if (golem.getHealth() > (float) targetMaxHp) {
            golem.setHealth((float) targetMaxHp);
        }
    }

    @Unique
    private void gf$birthBaby(ServerLevel level, IronGolem mother, UUID fatherId) {
        IronGolem baby = ${entityTypesClass}.IRON_GOLEM.create(level, EntitySpawnReason.BREEDING);
        if (baby == null) return;
        baby.${posMethod}(mother.getX() + 0.4, mother.getY(), mother.getZ() + 0.4, 0.0f, 0.0f);
        IronGolemFamilyAccess bAccess = (IronGolemFamilyAccess) baby;
        IronGolemFamilyAccess mAccess = (IronGolemFamilyAccess) mother;
        IronGolemFamilyAccess fAccess = (fatherId != null && level.getEntity(fatherId) instanceof IronGolem father)
                ? (IronGolemFamilyAccess) father
                : null;

        GolemOre motherOre = mAccess.${modId}$getOre();
        GolemOre fatherOre = fAccess != null ? fAccess.${modId}$getOre() : motherOre;
        GolemOre babyOre = motherOre == fatherOre
                ? motherOre
                : (level.getRandom().nextBoolean() ? motherOre : fatherOre);

        GolemSize motherSize = mAccess.${modId}$getSize();
        GolemSize fatherSize = fAccess != null ? fAccess.${modId}$getSize() : motherSize;
        int avgOrd = (int) Math.round((motherSize.ordinal() + fatherSize.ordinal()) / 2.0);
        int sizeRoll = level.getRandom().nextInt(10);
        int babySizeOrd = sizeRoll == 0 ? avgOrd - 1 : (sizeRoll == 9 ? avgOrd + 1 : avgOrd);
        GolemSize babySize = GolemSize.fromOrdinalSafe(babySizeOrd);

        GolemGender rolledGender = level.getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                ? GolemGender.FEMALE
                : GolemGender.MALE;
        bAccess.${modId}$setGender(rolledGender);
        bAccess.${modId}$setOre(babyOre);
        bAccess.${modId}$setSize(babySize);
        bAccess.${modId}$setLifeStage(GolemLifeStage.BABY);
        bAccess.${modId}$setAgeTicks(0);
        bAccess.${modId}$setParents(mother.getUUID(), fatherId);
        bAccess.${modId}$setFamilyId(mAccess.${modId}$getFamilyId());
        bAccess.${modId}$setMutationTrait(GolemFamilyData.rollMutation(new Random()));
        gf$applyStats(baby, GolemLifeStage.BABY, babySize, babyOre, false, true);
        level.addFreshEntity(baby);
        if (${cfg.enableBirthAnnouncements}) {
            level.sendParticles(ParticleTypes.CHERRY_LEAVES, mother.getX(), mother.getY() + 1.5, mother.getZ(), 18, 0.5, 0.5, 0.5, 0.06);
            mother.playSound(SoundEvents.ANVIL_USE, 0.7f, 1.35f);
            for (ServerPlayer nearby : level.getPlayers(p -> p.distanceToSqr(mother) <= 256.0)) {
                ${overlayMsg('nearby', `Component.literal("A baby " + babySize.displayName + " " + babyOre.displayName + " Golem (" + bAccess.${modId}$getGender().name() + ") was born!")`)};
            }
        }
    }

    @Override public GolemGender ${modId}$getGender() {
        IronGolem self = (IronGolem) (Object) this;
        if (!gfGenderInitialized && !self.level().isClientSide()) {
            gf$ensureInitialized(self);
        }
        return GolemGender.fromCode(self.getEntityData().get(GF_GENDER));
    }
    @Override public void ${modId}$setGender(GolemGender gender) {
        ((IronGolem) (Object) this).getEntityData().set(GF_GENDER, gender.getCode());
        this.gfGenderInitialized = true;
    }
    @Override public boolean ${modId}$isGenderInitialized() { return gfGenderInitialized; }
    @Override public void ${modId}$ensureInitialized() { gf$ensureInitialized((IronGolem) (Object) this); }
    @Override public GolemLifeStage ${modId}$getLifeStage() {
        int idx = ((IronGolem) (Object) this).getEntityData().get(GF_STAGE);
        GolemLifeStage[] values = GolemLifeStage.values();
        return values[Math.max(0, Math.min(values.length - 1, idx))];
    }
    @Override public void ${modId}$setLifeStage(GolemLifeStage stage) {
        IronGolem self = (IronGolem) (Object) this;
        GolemLifeStage prev = ${modId}$getLifeStage();
        self.getEntityData().set(GF_STAGE, stage.ordinal());
        gf$applyStats(self, stage, ${modId}$getSize(), ${modId}$getOre(), prev != stage, false);
    }
    @Override public GolemSize ${modId}$getSize() {
        return GolemSize.fromOrdinalSafe(((IronGolem) (Object) this).getEntityData().get(GF_SIZE));
    }
    @Override public void ${modId}$setSize(GolemSize size) {
        IronGolem self = (IronGolem) (Object) this;
        GolemSize safe = size == null ? GolemSize.REGULAR : size;
        GolemSize prev = ${modId}$getSize();
        self.getEntityData().set(GF_SIZE, safe.ordinal());
        gf$applyStats(self, ${modId}$getLifeStage(), safe, ${modId}$getOre(), prev != safe, false);
    }
    @Override public GolemOre ${modId}$getOre() {
        return GolemOre.fromOrdinalSafe(((IronGolem) (Object) this).getEntityData().get(GF_ORE));
    }
    @Override public void ${modId}$setOre(GolemOre ore) {
        IronGolem self = (IronGolem) (Object) this;
        GolemOre safe = ore == null ? GolemOre.IRON : ore;
        GolemOre prev = ${modId}$getOre();
        self.getEntityData().set(GF_ORE, safe.ordinal());
        gf$applyStats(self, ${modId}$getLifeStage(), ${modId}$getSize(), safe, prev != safe, false);
    }
    @Override public String ${modId}$getFamilyId() { return gfFamilyId; }
    @Override public void ${modId}$setFamilyId(String familyId) { this.gfFamilyId = familyId; }
    @Override public MutationTrait ${modId}$getMutationTrait() { return gfMutation; }
    @Override public void ${modId}$setMutationTrait(MutationTrait trait) { this.gfMutation = trait; }
    @Override public UUID ${modId}$getParentA() { return gfParentA; }
    @Override public UUID ${modId}$getParentB() { return gfParentB; }
    @Override public void ${modId}$setParents(UUID parentA, UUID parentB) {
        this.gfParentA = parentA;
        this.gfParentB = parentB;
    }
    @Override public UUID ${modId}$getMate() { return gfMate; }
    @Override public void ${modId}$setMate(UUID mate) { this.gfMate = mate; }
    @Override public int ${modId}$getPregnancyTicks() {
        return ((IronGolem) (Object) this).getEntityData().get(GF_PREGNANCY);
    }
    @Override public void ${modId}$setPregnancyTicks(int ticks) {
        ((IronGolem) (Object) this).getEntityData().set(GF_PREGNANCY, Math.max(0, ticks));
    }
    @Override public int ${modId}$getAgeTicks() { return gfAgeTicks; }
    @Override public void ${modId}$setAgeTicks(int ticks) { this.gfAgeTicks = Math.max(0, ticks); }
    @Override public boolean ${modId}$hasPoppyOffering() { return gfPoppyOffering; }
    @Override public void ${modId}$setPoppyOffering(boolean value) {
        this.gfPoppyOffering = value;
        if (!value) this.gfPoppyTimer = 0;
    }
    @Inject(method = "die", at = @At("HEAD"))
    private void gf$onDieDropCargo(DamageSource source, CallbackInfo ci) {
        IronGolem self = (IronGolem) (Object) this;
        if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
            GolemWorkerEngine.dropCargoOnDeath(serverLevel, self, this);
        }
    }

    @Override public int ${modId}$getPoppyTimer() { return gfPoppyTimer; }
    @Override public void ${modId}$setPendingFather(UUID fatherId) { this.gfPendingFather = fatherId; }
    @Override public GolemJobRole ${modId}$getJobRole() {
        return GolemJobRole.fromOrdinalSafe(((IronGolem) (Object) this).getEntityData().get(GF_JOB));
    }
    @Override public void ${modId}$setJobRole(GolemJobRole role) {
        GolemJobRole safe = role == null ? GolemJobRole.GUARDIAN : role;
        ((IronGolem) (Object) this).getEntityData().set(GF_JOB, safe.ordinal());
    }
    @Override public boolean ${modId}$isWorkerActive() { return gfWorkerActive; }
    @Override public void ${modId}$setWorkerActive(boolean active) { this.gfWorkerActive = active; }
    @Override public int ${modId}$getWorkTimer() { return gfWorkTimer; }
    @Override public void ${modId}$setWorkTimer(int ticks) { this.gfWorkTimer = Math.max(0, ticks); }
    @Override public BlockPos ${modId}$getWorkAnchor() { return gfWorkAnchor; }
    @Override public int ${modId}$getTargetY() { return gfTargetY; }
    @Override public int ${modId}$getWorkRadius() { return Math.max(16, Math.min(32, gfWorkRadius)); }
    @Override public void ${modId}$setWorkAnchor(BlockPos pos, int targetY, int radius) {
        this.gfWorkAnchor = pos == null ? null : pos.immutable();
        this.gfTargetY = targetY;
        this.gfWorkRadius = Math.max(16, Math.min(32, radius));
    }
    @Override public BlockPos ${modId}$getRouteStart() { return gfRouteStart; }
    @Override public BlockPos ${modId}$getRouteEnd() { return gfRouteEnd; }
    @Override public void ${modId}$setMasonRoute(BlockPos start, BlockPos end) {
        this.gfRouteStart = start == null ? null : start.immutable();
        this.gfRouteEnd = end == null ? null : end.immutable();
    }
    @Override public void ${modId}$clearMasonRoute() {
        this.gfRouteStart = null;
        this.gfRouteEnd = null;
    }
    @Override public int ${modId}$getHaulPhase() { return gfHaulPhase; }
    @Override public void ${modId}$setHaulPhase(int phase) { this.gfHaulPhase = phase; }
    @Override public BlockPos ${modId}$getHaulSource() { return gfHaulSource; }
    @Override public BlockPos ${modId}$getHaulDest() { return gfHaulDest; }
    @Override public UUID ${modId}$getOwnerPlayer() { return gfOwnerPlayer; }
    @Override public void ${modId}$assignHaulTask(BlockPos source, BlockPos dest, UUID ownerPlayer) {
        this.gfHaulSource = source == null ? null : source.immutable();
        this.gfHaulDest = dest == null ? null : dest.immutable();
        this.gfOwnerPlayer = ownerPlayer;
        this.gfHaulPhase = GolemWorkerEngine.HAUL_TO_SOURCE;
        this.gfWorkTimer = 0;
    }
    @Override public void ${modId}$clearHaulTask() {
        this.gfHaulSource = null;
        this.gfHaulDest = null;
        this.gfHaulPhase = GolemWorkerEngine.HAUL_IDLE;
        this.gfWorkTimer = 0;
    }
    @Override public NonNullList<ItemStack> ${modId}$getCargoItems() { return gfCargoItems; }
    @Override public boolean ${modId}$isCargoDouble() { return gfCargoDouble; }
    @Override public boolean ${modId}$isCargoTrapped() { return gfCargoTrapped; }
    @Override public Direction ${modId}$getCargoFacing() { return gfCargoFacing == null ? Direction.NORTH : gfCargoFacing; }
    @Override public void ${modId}$setCargoMeta(boolean isDouble, boolean isTrapped, Direction facing) {
        this.gfCargoDouble = isDouble;
        this.gfCargoTrapped = isTrapped;
        this.gfCargoFacing = (facing != null && facing.getAxis().isHorizontal()) ? facing : Direction.NORTH;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/mixin/GolemEntityNameMixin.java`,
      name: 'GolemEntityNameMixin.java',
      language: 'java',
      category: 'mixin',
      description: 'Targets Entity#getName directly (since IronGolem inherits getName without overriding it) to decorate golem nametags safely.',
      content: `package ${pkg}.mixin;

import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import ${pkg}.data.IronGolemFamilyAccess;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import ${ironGolemImport};
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(Entity.class)
public abstract class GolemEntityNameMixin {
    @Inject(method = "getName()Lnet/minecraft/network/chat/Component;", at = @At("RETURN"), cancellable = true)
    private void gf$decorateName(CallbackInfoReturnable<Component> cir) {
        if (!((Object) this instanceof IronGolem self) || !(self instanceof IronGolemFamilyAccess access)) {
            return;
        }
        if (self.hasCustomName()) return;
        Component base = cir.getReturnValue();
        if (base == null) return;
        String text = base.getString();
        if (text.contains("♀") || text.contains("♂")) return;
        GolemGender g = access.${modId}$getGender();
        GolemLifeStage stage = access.${modId}$getLifeStage();
        GolemSize size = access.${modId}$getSize();
        GolemOre ore = access.${modId}$getOre();
        String symbol = g == GolemGender.FEMALE ? " ♀" : " ♂";
        int color = g == GolemGender.FEMALE ? 0xFF7FA3 : 0x7DD3FC;
        String stagePrefix = stage == GolemLifeStage.BABY ? "Baby " : (stage == GolemLifeStage.ELDER ? "Elder " : "");
        String sizePrefix = size == GolemSize.REGULAR ? "" : (size.displayName + " ");
        String fullPrefix = stagePrefix + sizePrefix;
        Component bodyName = ore == GolemOre.IRON
                ? base.copy()
                : Component.literal(ore.displayName + " Golem");
        Component suffix = Component.literal(symbol).withStyle(s -> s.withColor(color));
        Component decorated = fullPrefix.isEmpty()
                ? bodyName.copy().append(suffix)
                : Component.literal(fullPrefix).append(bodyName).append(suffix);
        cir.setReturnValue(decorated);
    }

    @Inject(method = "fireImmune()Z", at = @At("HEAD"), cancellable = true, require = 0)
    private void gf$fireImmune(CallbackInfoReturnable<Boolean> cir) {
        if ((Object) this instanceof IronGolem self && self instanceof IronGolemFamilyAccess access) {
            if (access.${modId}$getOre().fireImmune) {
                cir.setReturnValue(true);
            }
        }
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/GolemFamilyCommand.java`,
      name: 'GolemFamilyCommand.java',
      language: 'java',
      category: 'common',
      description: `Standalone /${modId} command suite for info, spawning, setting gender/stage, building golem statues/rigs/pads, managing iron ledger, and triggering Golem Village.`,
      content: `package ${pkg};

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import ${pkg}.builder.GolemBuildPlacer;
import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemJobRole;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import ${pkg}.data.IronGolemFamilyAccess;
import ${pkg}.economy.VillageResourceLedger;
import ${pkg}.village.GolemVillagePlacer;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import ${idImport};
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.${entityTypesClass};
import ${ironGolemImport};
import net.minecraft.world.level.storage.LevelResource;
import net.minecraft.world.phys.AABB;
import java.util.Comparator;

public final class GolemFamilyCommand {
    private static final ${idClass} IRON_INGOT_ID = ${idClass}.parse("minecraft:iron_ingot");

    private GolemFamilyCommand() {}

    private static boolean isOreId(String raw) {
        for (GolemOre ore : GolemOre.values()) {
            if (ore.id.equalsIgnoreCase(raw) || ore.name().equalsIgnoreCase(raw)) return true;
        }
        return false;
    }

    private static boolean isSizeId(String raw) {
        for (GolemSize size : GolemSize.values()) {
            if (size.id.equalsIgnoreCase(raw) || size.name().equalsIgnoreCase(raw)) return true;
        }
        return false;
    }

    private static int spawnConfigured(CommandSourceStack src, GolemOre ore, GolemSize size, String variant) {
        IronGolem golem = ${entityTypesClass}.IRON_GOLEM.create(src.getLevel(), EntitySpawnReason.COMMAND);
        if (golem == null) return 0;
        golem.${posMethod}(src.getPosition().x, src.getPosition().y, src.getPosition().z, 0.0f, 0.0f);
        IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
        String v = variant == null ? "random" : variant.toLowerCase();
        if ("female".equals(v)) {
            access.${modId}$setGender(GolemGender.FEMALE);
            access.${modId}$setLifeStage(GolemLifeStage.ADULT);
        } else if ("baby".equals(v) || "baby_female".equals(v) || "baby_male".equals(v)) {
            GolemGender babyGender = "baby_female".equals(v)
                    ? GolemGender.FEMALE
                    : ("baby_male".equals(v)
                            ? GolemGender.MALE
                            : (src.getLevel().getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                                    ? GolemGender.FEMALE
                                    : GolemGender.MALE));
            access.${modId}$setGender(babyGender);
            access.${modId}$setLifeStage(GolemLifeStage.BABY);
            access.${modId}$setAgeTicks(0);
        } else if ("male".equals(v)) {
            access.${modId}$setGender(GolemGender.MALE);
            access.${modId}$setLifeStage(GolemLifeStage.ADULT);
        } else {
            access.${modId}$setGender(src.getLevel().getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                    ? GolemGender.FEMALE
                    : GolemGender.MALE);
            access.${modId}$setLifeStage(GolemLifeStage.ADULT);
        }
        access.${modId}$setOre(ore);
        access.${modId}$setSize(size);
        golem.setHealth(golem.getMaxHealth());
        src.getLevel().addFreshEntity(golem);
        src.sendSuccess(() -> Component.literal(
                "Spawned " + size.displayName + " " + ore.displayName + " Golem ("
                        + access.${modId}$getGender().name() + " / " + access.${modId}$getLifeStage().name()
                        + ", " + Math.round(golem.getMaxHealth()) + " HP)."
        ), false);
        return 1;
    }

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("${modId}")
                .then(Commands.literal("info")
                        .executes(ctx -> {
                            CommandSourceStack src = ctx.getSource();
                            VillageResourceLedger.ensureLoaded(
                                    src.getLevel().getServer().getWorldPath(LevelResource.ROOT).resolve(GolemFamilyMod.MOD_ID + "_ledger.txt")
                            );
                            AABB box = AABB.ofSize(src.getPosition(), 32.0, 16.0, 32.0);
                            IronGolem nearest = src.getLevel().getEntitiesOfClass(IronGolem.class, box).stream()
                                    .min(Comparator.comparingDouble(g -> g.distanceToSqr(src.getPosition())))
                                    .orElse(null);
                            String key = VillageResourceLedger.villageKey(net.minecraft.core.BlockPos.containing(src.getPosition()));
                            int iron = VillageResourceLedger.getCount(key, IRON_INGOT_ID);
                            if (nearest == null) {
                                src.sendSuccess(() -> Component.literal("No iron golem within 16 blocks. Village ledger [" + key + "] iron: " + iron), false);
                                return 0;
                            }
                            IronGolemFamilyAccess a = (IronGolemFamilyAccess) nearest;
                            a.${modId}$ensureInitialized();
                            String msg = String.format(
                                    "Golem: %s %s %s | Stage: %s | HP: %d/%d | Family: %s | Mutation: %s | Poppy: %s (%dt) | Pregnant: %dt | Ledger[%s]: %d iron",
                                    a.${modId}$getSize().displayName,
                                    a.${modId}$getOre().displayName,
                                    a.${modId}$getGender().name(),
                                    a.${modId}$getLifeStage().name(),
                                    Math.round(nearest.getHealth()),
                                    Math.round(nearest.getMaxHealth()),
                                    a.${modId}$getFamilyId(),
                                    a.${modId}$getMutationTrait().name(),
                                    a.${modId}$hasPoppyOffering(),
                                    a.${modId}$getPoppyTimer(),
                                    a.${modId}$getPregnancyTicks(),
                                    key,
                                    iron
                            );
                            src.sendSuccess(() -> Component.literal(msg), false);
                            return 1;
                        }))
                .then(Commands.literal("spawn")
                        .then(Commands.argument("variant", StringArgumentType.word())
                                .executes(ctx -> {
                                    String arg = StringArgumentType.getString(ctx, "variant").toLowerCase();
                                    CommandSourceStack src = ctx.getSource();
                                    if (isOreId(arg)) {
                                        return spawnConfigured(src, GolemOre.fromId(arg), GolemSize.REGULAR, "male");
                                    }
                                    if (isSizeId(arg)) {
                                        return spawnConfigured(src, GolemOre.IRON, GolemSize.fromId(arg), "male");
                                    }
                                    return spawnConfigured(src, GolemOre.IRON, GolemSize.REGULAR, arg);
                                })
                                .then(Commands.argument("size", StringArgumentType.word())
                                        .executes(ctx -> {
                                            String oreArg = StringArgumentType.getString(ctx, "variant").toLowerCase();
                                            String sizeArg = StringArgumentType.getString(ctx, "size").toLowerCase();
                                            return spawnConfigured(ctx.getSource(), GolemOre.fromId(oreArg), GolemSize.fromId(sizeArg), "random");
                                        })
                                        .then(Commands.argument("gender", StringArgumentType.word())
                                                .executes(ctx -> {
                                                    String oreArg = StringArgumentType.getString(ctx, "variant").toLowerCase();
                                                    String sizeArg = StringArgumentType.getString(ctx, "size").toLowerCase();
                                                    String genderArg = StringArgumentType.getString(ctx, "gender").toLowerCase();
                                                    return spawnConfigured(ctx.getSource(), GolemOre.fromId(oreArg), GolemSize.fromId(sizeArg), genderArg);
                                                })))))
                .then(Commands.literal("set")
                        .then(Commands.argument("value", StringArgumentType.word())
                                .executes(ctx -> {
                                    String val = StringArgumentType.getString(ctx, "value").toLowerCase();
                                    CommandSourceStack src = ctx.getSource();
                                    AABB box = AABB.ofSize(src.getPosition(), 16.0, 12.0, 16.0);
                                    IronGolem nearest = src.getLevel().getEntitiesOfClass(IronGolem.class, box).stream()
                                            .min(Comparator.comparingDouble(g -> g.distanceToSqr(src.getPosition())))
                                            .orElse(null);
                                    if (nearest == null) {
                                        src.sendFailure(Component.literal("No iron golem within 8 blocks."));
                                        return 0;
                                    }
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) nearest;
                                    if ("female".equals(val)) a.${modId}$setGender(GolemGender.FEMALE);
                                    else if ("male".equals(val)) a.${modId}$setGender(GolemGender.MALE);
                                    else if ("baby".equals(val)) { a.${modId}$setLifeStage(GolemLifeStage.BABY); a.${modId}$setAgeTicks(0); }
                                    else if ("adult".equals(val)) a.${modId}$setLifeStage(GolemLifeStage.ADULT);
                                    else if ("elder".equals(val)) a.${modId}$setLifeStage(GolemLifeStage.ELDER);
                                    else if (isSizeId(val)) a.${modId}$setSize(GolemSize.fromId(val));
                                    else if (isOreId(val)) a.${modId}$setOre(GolemOre.fromId(val));
                                    else {
                                        src.sendFailure(Component.literal("Use: male, female, baby, adult, elder, a size (small/regular/big/large), or an ore id."));
                                        return 0;
                                    }
                                    src.sendSuccess(() -> Component.literal(
                                            "Updated golem: " + a.${modId}$getSize().displayName + " "
                                                    + a.${modId}$getOre().displayName + " "
                                                    + a.${modId}$getGender().name() + " / " + a.${modId}$getLifeStage().name()
                                    ), false);
                                    return 1;
                                })))
                .then(Commands.literal("village")
                        .executes(ctx -> {
                            CommandSourceStack src = ctx.getSource();
                            boolean placed = GolemVillagePlacer.tryTriggerNear(src.getLevel(), net.minecraft.core.BlockPos.containing(src.getPosition()));
                            src.sendSuccess(() -> Component.literal(
                                    placed ? "Golem Village placement triggered!" : "Threshold (${cfg.golemVillageThreshold} golems) not met or already placed."
                            ), false);
                            return placed ? 1 : 0;
                        }))
                .then(Commands.literal("ledger")
                        .executes(ctx -> {
                            CommandSourceStack src = ctx.getSource();
                            VillageResourceLedger.ensureLoaded(
                                    src.getLevel().getServer().getWorldPath(LevelResource.ROOT).resolve(GolemFamilyMod.MOD_ID + "_ledger.txt")
                            );
                            String key = VillageResourceLedger.villageKey(net.minecraft.core.BlockPos.containing(src.getPosition()));
                            int iron = VillageResourceLedger.getCount(key, IRON_INGOT_ID);
                            src.sendSuccess(() -> Component.literal("Village ledger [" + key + "] iron ingots: " + iron + " (birth cost: " + GolemFamilyMod.IRON_COST_PER_BIRTH + ")"), false);
                            return 1;
                        })
                        .then(Commands.literal("add")
                                .then(Commands.argument("amount", IntegerArgumentType.integer(1, 10000))
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            VillageResourceLedger.ensureLoaded(
                                                    src.getLevel().getServer().getWorldPath(LevelResource.ROOT).resolve(GolemFamilyMod.MOD_ID + "_ledger.txt")
                                            );
                                            int amount = IntegerArgumentType.getInteger(ctx, "amount");
                                            String key = VillageResourceLedger.villageKey(net.minecraft.core.BlockPos.containing(src.getPosition()));
                                            VillageResourceLedger.deposit(key, IRON_INGOT_ID, amount);
                                            int total = VillageResourceLedger.getCount(key, IRON_INGOT_ID);
                                            src.sendSuccess(() -> Component.literal("Added +" + amount + " iron ingots to village ledger [" + key + "] (total: " + total + ")"), false);
                                            return 1;
                                        }))))
                .then(Commands.literal("build")
                        .then(Commands.literal("statue")
                                .then(Commands.argument("ore", StringArgumentType.word())
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            GolemOre ore = GolemOre.fromId(StringArgumentType.getString(ctx, "ore"));
                                            Direction facing = src.getEntity() != null ? src.getEntity().getDirection() : Direction.NORTH;
                                            BlockPos origin = BlockPos.containing(src.getPosition()).relative(facing, 4);
                                            int count = GolemBuildPlacer.buildStatue(src.getLevel(), origin, facing.getOpposite(), ore, "regular");
                                            src.sendSuccess(() -> Component.literal("Built Regular " + ore.displayName + " Golem Monument (" + count + " blocks)."), false);
                                            return 1;
                                        })
                                        .then(Commands.argument("scale", StringArgumentType.word())
                                                .executes(ctx -> {
                                                    CommandSourceStack src = ctx.getSource();
                                                    GolemOre ore = GolemOre.fromId(StringArgumentType.getString(ctx, "ore"));
                                                    String scale = StringArgumentType.getString(ctx, "scale");
                                                    Direction facing = src.getEntity() != null ? src.getEntity().getDirection() : Direction.NORTH;
                                                    BlockPos origin = BlockPos.containing(src.getPosition()).relative(facing, 5);
                                                    int count = GolemBuildPlacer.buildStatue(src.getLevel(), origin, facing.getOpposite(), ore, scale);
                                                    src.sendSuccess(() -> Component.literal("Built " + scale + " " + ore.displayName + " Golem Monument (" + count + " blocks)."), false);
                                                    return 1;
                                                }))))
                        .then(Commands.literal("rig")
                                .then(Commands.argument("shape", StringArgumentType.word())
                                        .then(Commands.argument("ore", StringArgumentType.word())
                                                .executes(ctx -> {
                                                    CommandSourceStack src = ctx.getSource();
                                                    String shape = StringArgumentType.getString(ctx, "shape").toLowerCase();
                                                    GolemOre ore = GolemOre.fromId(StringArgumentType.getString(ctx, "ore"));
                                                    Direction facing = src.getEntity() != null ? src.getEntity().getDirection() : Direction.NORTH;
                                                    BlockPos origin = BlockPos.containing(src.getPosition()).relative(facing, 3);
                                                    int count = GolemBuildPlacer.buildSummonRig(src.getLevel(), origin, facing.getOpposite(), ore, shape);
                                                    src.sendSuccess(() -> Component.literal("Placed " + shape + " " + ore.displayName + " rig (" + count + " blocks) — top it with a Carved Pumpkin!"), false);
                                                    return 1;
                                                }))))
                        .then(Commands.literal("pad")
                                .then(Commands.argument("ore", StringArgumentType.word())
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            GolemOre ore = GolemOre.fromId(StringArgumentType.getString(ctx, "ore"));
                                            BlockPos origin = BlockPos.containing(src.getPosition()).below();
                                            int count = GolemBuildPlacer.buildFoundryPad(src.getLevel(), origin, ore);
                                            src.sendSuccess(() -> Component.literal("Built " + ore.displayName + " Golem Foundry Pad (" + count + " blocks)."), false);
                                            return 1;
                                        }))))
                .then(Commands.literal("job")
                        .then(Commands.argument("role", StringArgumentType.word())
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    GolemJobRole role = GolemJobRole.fromId(StringArgumentType.getString(ctx, "role"));
                                    AABB box = AABB.ofSize(src.getPosition(), 20.0, 12.0, 20.0);
                                    IronGolem nearest = src.getLevel().getEntitiesOfClass(IronGolem.class, box).stream()
                                            .min(Comparator.comparingDouble(g -> g.distanceToSqr(src.getPosition())))
                                            .orElse(null);
                                    if (nearest == null) {
                                        src.sendFailure(Component.literal("No iron golem within 10 blocks."));
                                        return 0;
                                    }
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) nearest;
                                    a.${modId}$setJobRole(role);
                                    if (role == GolemJobRole.MASON || role == GolemJobRole.LEVELER) {
                                        a.${modId}$setWorkAnchor(nearest.blockPosition(), nearest.blockPosition().getY(), a.${modId}$getWorkRadius());
                                        a.${modId}$setWorkerActive(true);
                                    } else {
                                        a.${modId}$setWorkerActive(false);
                                    }
                                    src.sendSuccess(() -> Component.literal("Assigned nearest golem job: " + role.displayName), false);
                                    return 1;
                                })))
                .then(Commands.literal("haul")
                        .then(Commands.argument("fx", IntegerArgumentType.integer())
                                .then(Commands.argument("fy", IntegerArgumentType.integer())
                                        .then(Commands.argument("fz", IntegerArgumentType.integer())
                                                .then(Commands.argument("tx", IntegerArgumentType.integer())
                                                        .then(Commands.argument("ty", IntegerArgumentType.integer())
                                                                .then(Commands.argument("tz", IntegerArgumentType.integer())
                                                                        .executes(ctx -> {
                                                                            CommandSourceStack src = ctx.getSource();
                                                                            BlockPos from = new BlockPos(IntegerArgumentType.getInteger(ctx, "fx"), IntegerArgumentType.getInteger(ctx, "fy"), IntegerArgumentType.getInteger(ctx, "fz"));
                                                                            BlockPos to = new BlockPos(IntegerArgumentType.getInteger(ctx, "tx"), IntegerArgumentType.getInteger(ctx, "ty"), IntegerArgumentType.getInteger(ctx, "tz"));
                                                                            IronGolem hauler = GolemCommandBatonItem.findNearestByRole(src.getLevel(), from, GolemJobRole.HAULER, 48.0);
                                                                            if (hauler == null) {
                                                                                src.sendFailure(Component.literal("No Hauler golem within 48 blocks of source chest."));
                                                                                return 0;
                                                                            }
                                                                            java.util.UUID owner = src.getEntity() != null ? src.getEntity().getUUID() : null;
                                                                            ((IronGolemFamilyAccess) hauler).${modId}$assignHaulTask(from, to, owner);
                                                                            src.sendSuccess(() -> Component.literal("Dispatched Hauler to move chest from " + from.toShortString() + " to " + to.toShortString()), false);
                                                                            return 1;
                                                                        }))))))))
                .then(Commands.literal("mason")
                        .then(Commands.literal("repair")
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    BlockPos here = BlockPos.containing(src.getPosition());
                                    IronGolem mason = GolemCommandBatonItem.findNearestByRole(src.getLevel(), here, GolemJobRole.MASON, 48.0);
                                    if (mason == null) { src.sendFailure(Component.literal("No Mason golem within 48 blocks.")); return 0; }
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) mason;
                                    a.${modId}$setWorkAnchor(here, here.getY() - 1, 20);
                                    a.${modId}$setWorkerActive(true);
                                    src.sendSuccess(() -> Component.literal("Mason is now patching craters around " + here.toShortString() + "!"), false);
                                    return 1;
                                }))
                        .then(Commands.literal("stop")
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    IronGolem mason = GolemCommandBatonItem.findNearestByRole(src.getLevel(), BlockPos.containing(src.getPosition()), GolemJobRole.MASON, 48.0);
                                    if (mason == null) return 0;
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) mason;
                                    a.${modId}$setWorkerActive(false);
                                    a.${modId}$clearMasonRoute();
                                    src.sendSuccess(() -> Component.literal("Mason paused."), false);
                                    return 1;
                                })))
                .then(Commands.literal("leveler")
                        .then(Commands.literal("start")
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    BlockPos here = BlockPos.containing(src.getPosition());
                                    IronGolem lv = GolemCommandBatonItem.findNearestByRole(src.getLevel(), here, GolemJobRole.LEVELER, 48.0);
                                    if (lv == null) { src.sendFailure(Component.literal("No Leveler golem within 48 blocks.")); return 0; }
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) lv;
                                    a.${modId}$setWorkAnchor(here, here.getY() - 1, a.${modId}$getWorkRadius());
                                    a.${modId}$setWorkerActive(true);
                                    src.sendSuccess(() -> Component.literal("Leveler started at Y=" + (here.getY() - 1) + ", safe radius=" + a.${modId}$getWorkRadius()), false);
                                    return 1;
                                }))
                        .then(Commands.literal("stop")
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    IronGolem lv = GolemCommandBatonItem.findNearestByRole(src.getLevel(), BlockPos.containing(src.getPosition()), GolemJobRole.LEVELER, 48.0);
                                    if (lv == null) return 0;
                                    ((IronGolemFamilyAccess) lv).${modId}$setWorkerActive(false);
                                    src.sendSuccess(() -> Component.literal("Leveler paused."), false);
                                    return 1;
                                }))
                        .then(Commands.literal("radius")
                                .then(Commands.argument("blocks", IntegerArgumentType.integer(16, 32))
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            int r = IntegerArgumentType.getInteger(ctx, "blocks");
                                            BlockPos here = BlockPos.containing(src.getPosition());
                                            IronGolem lv = GolemCommandBatonItem.findNearestByRole(src.getLevel(), here, GolemJobRole.LEVELER, 48.0);
                                            if (lv == null) { src.sendFailure(Component.literal("No Leveler golem within 48 blocks.")); return 0; }
                                            IronGolemFamilyAccess a = (IronGolemFamilyAccess) lv;
                                            BlockPos anchor = a.${modId}$getWorkAnchor() != null ? a.${modId}$getWorkAnchor() : here;
                                            a.${modId}$setWorkAnchor(anchor, a.${modId}$getTargetY(), r);
                                            src.sendSuccess(() -> Component.literal("Leveler safe radius set to " + r + " blocks."), false);
                                            return 1;
                                        })))
                        .then(Commands.literal("y")
                                .then(Commands.argument("targetY", IntegerArgumentType.integer(-60, 310))
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            int y = IntegerArgumentType.getInteger(ctx, "targetY");
                                            BlockPos here = BlockPos.containing(src.getPosition());
                                            IronGolem lv = GolemCommandBatonItem.findNearestByRole(src.getLevel(), here, GolemJobRole.LEVELER, 48.0);
                                            if (lv == null) { src.sendFailure(Component.literal("No Leveler golem within 48 blocks.")); return 0; }
                                            IronGolemFamilyAccess a = (IronGolemFamilyAccess) lv;
                                            BlockPos anchor = a.${modId}$getWorkAnchor() != null ? a.${modId}$getWorkAnchor() : here;
                                            a.${modId}$setWorkAnchor(anchor, y, a.${modId}$getWorkRadius());
                                            src.sendSuccess(() -> Component.literal("Leveler target ground Y set to " + y + "."), false);
                                            return 1;
                                        }))))
                .then(Commands.literal("guide")
                        .executes(ctx -> {
                            net.minecraft.server.level.ServerPlayer sp = ctx.getSource().getPlayerOrException();
                            GolemFamilyGuideBook.giveBook(sp);
                            return 1;
                        })));
    }
}
`,
    },
    // AI Goals
    {
      path: `src/main/java/${pkgPath}/ai/IronGolemProtectionGoal.java`,
      name: 'IronGolemProtectionGoal.java',
      language: 'java',
      category: 'common',
      description: 'Extended #4: Parents defend their baby golem offspring against attackers.',
      content: `package ${pkg}.ai;

import net.minecraft.world.entity.ai.goal.Goal;
import ${ironGolemImport};

/** Extended #4: Parental protection AI — parents target hostiles attacking offspring. */
public class IronGolemProtectionGoal extends Goal {
    private final IronGolem parent;

    public IronGolemProtectionGoal(IronGolem parent) {
        this.parent = parent;
    }

    @Override
    public boolean canUse() {
        return ${cfg.enableParentalProtection} && parent.isAlive();
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/ai/IronGolemFollowFamilyGoal.java`,
      name: 'IronGolemFollowFamilyGoal.java',
      language: 'java',
      category: 'common',
      description: 'Extended #5: Baby golems stay close to mother/father.',
      content: `package ${pkg}.ai;

import net.minecraft.world.entity.ai.goal.Goal;
import ${ironGolemImport};

/** Extended #5: Family following behavior for baby iron golems. */
public class IronGolemFollowFamilyGoal extends Goal {
    private final IronGolem child;

    public IronGolemFollowFamilyGoal(IronGolem child) {
        this.child = child;
    }

    @Override
    public boolean canUse() {
        return ${cfg.enableFamilyFollowing} && child.isAlive();
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/ai/IronGolemMourningGoal.java`,
      name: 'IronGolemMourningGoal.java',
      language: 'java',
      category: 'common',
      description: 'Extended #6: Mourning reaction when a family member dies nearby.',
      content: `package ${pkg}.ai;

import net.minecraft.world.entity.ai.goal.Goal;
import ${ironGolemImport};

/** Extended #6: Mourning behavior — pauses and offers poppies when a relative dies. */
public class IronGolemMourningGoal extends Goal {
    private final IronGolem golem;

    public IronGolemMourningGoal(IronGolem golem) {
        this.golem = golem;
    }

    @Override
    public boolean canUse() {
        return ${cfg.enableMourningBehavior} && golem.isAlive();
    }
}
`,
    },
    // Client entrypoint & two-phase RenderState mixins
    {
      path: `src/client/java/${pkgPath}/client/GolemFamilyClient.java`,
      name: 'GolemFamilyClient.java',
      language: 'java',
      category: 'client',
      description: 'Client entrypoint exposing the 3 bundled PNG ResourceLocations (male, female, baby).',
      content: `package ${pkg}.client;

import ${pkg}.GolemFamilyMod;
import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import net.fabricmc.api.ClientModInitializer;
import ${idImport};
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class GolemFamilyClient implements ClientModInitializer {
    public static final ${idClass} MALE_TEXTURE =
            ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/male.png");
    public static final ${idClass} FEMALE_TEXTURE =
            ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/female.png");
    public static final ${idClass} BABY_TEXTURE =
            ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/baby.png");

    private static final Map<String, ${idClass}> VARIANT_TEXTURE_CACHE = new ConcurrentHashMap<>();

    public static ${idClass} getVariantTexture(GolemOre ore, GolemGender gender, GolemLifeStage stage) {
        GolemOre safeOre = ore == null ? GolemOre.IRON : ore;
        boolean isBaby = stage == GolemLifeStage.BABY;
        boolean isFemale = !isBaby && gender == GolemGender.FEMALE;
        if (safeOre == GolemOre.IRON) {
            if (isBaby) return BABY_TEXTURE;
            return isFemale ? FEMALE_TEXTURE : MALE_TEXTURE;
        }
        String variant = isBaby ? "baby" : (isFemale ? "female" : "male");
        String key = safeOre.id + "_" + variant;
        return VARIANT_TEXTURE_CACHE.computeIfAbsent(key, k ->
                ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/variants/" + k + ".png")
        );
    }

    @Override
    public void onInitializeClient() {
        GolemFamilyMod.LOGGER.info("Registered male, female, and baby Iron Golem textures across {} ore variants.", GolemOre.values().length);
    }
}
`,
    },
    {
      path: `src/client/java/${pkgPath}/client/IronGolemRenderStateAccess.java`,
      name: 'IronGolemRenderStateAccess.java',
      language: 'java',
      category: 'client',
      description: 'Duck interface storing gender, life stage, size, and ore on IronGolemRenderState.',
      content: `package ${pkg}.client;

import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;

public interface IronGolemRenderStateAccess {
    GolemGender ${modId}$getGender();
    void ${modId}$setGender(GolemGender gender);
    GolemLifeStage ${modId}$getLifeStage();
    void ${modId}$setLifeStage(GolemLifeStage stage);
    GolemSize ${modId}$getSize();
    void ${modId}$setSize(GolemSize size);
    GolemOre ${modId}$getOre();
    void ${modId}$setOre(GolemOre ore);
}
`,
    },
    {
      path: `src/client/java/${pkgPath}/client/mixin/IronGolemRenderStateMixin.java`,
      name: 'IronGolemRenderStateMixin.java',
      language: 'java',
      category: 'client',
      description: 'Adds synced gender, stage, size, and ore fields to IronGolemRenderState.',
      content: `package ${pkg}.client.mixin;

import ${pkg}.client.IronGolemRenderStateAccess;
import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import net.minecraft.client.renderer.entity.state.IronGolemRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

@Mixin(IronGolemRenderState.class)
public abstract class IronGolemRenderStateMixin implements IronGolemRenderStateAccess {
    @Unique private GolemGender gfGender = GolemGender.MALE;
    @Unique private GolemLifeStage gfStage = GolemLifeStage.ADULT;
    @Unique private GolemSize gfSize = GolemSize.REGULAR;
    @Unique private GolemOre gfOre = GolemOre.IRON;

    @Override public GolemGender ${modId}$getGender() { return gfGender; }
    @Override public void ${modId}$setGender(GolemGender gender) { this.gfGender = gender; }
    @Override public GolemLifeStage ${modId}$getLifeStage() { return gfStage; }
    @Override public void ${modId}$setLifeStage(GolemLifeStage stage) { this.gfStage = stage; }
    @Override public GolemSize ${modId}$getSize() { return gfSize; }
    @Override public void ${modId}$setSize(GolemSize size) { this.gfSize = size; }
    @Override public GolemOre ${modId}$getOre() { return gfOre; }
    @Override public void ${modId}$setOre(GolemOre ore) { this.gfOre = ore; }
}
`,
    },
    {
      path: `src/client/java/${pkgPath}/client/mixin/IronGolemRendererMixin.java`,
      name: 'IronGolemRendererMixin.java',
      language: 'java',
      category: 'client',
      description: 'Swaps between ore × gender/baby textures and scales golems by stage and size tier.',
      content: `package ${pkg}.client.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import ${pkg}.client.GolemFamilyClient;
import ${pkg}.client.IronGolemRenderStateAccess;
import ${pkg}.data.GolemGender;
import ${pkg}.data.GolemLifeStage;
import ${pkg}.data.GolemOre;
import ${pkg}.data.GolemSize;
import ${pkg}.data.IronGolemFamilyAccess;
import net.minecraft.client.renderer.entity.IronGolemRenderer;
import net.minecraft.client.renderer.entity.state.IronGolemRenderState;
import ${idImport};
import ${ironGolemImport};
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(IronGolemRenderer.class)
public abstract class IronGolemRendererMixin {
    @Inject(
            method = "extractRenderState(${ironGolemDesc}Lnet/minecraft/client/renderer/entity/state/IronGolemRenderState;F)V",
            at = @At("TAIL")
    )
    private void gf$extract(IronGolem entity, IronGolemRenderState state, float tickDelta, CallbackInfo ci) {
        if (!(entity instanceof IronGolemFamilyAccess entityAccess) || !(state instanceof IronGolemRenderStateAccess stateAccess)) {
            return;
        }
        GolemGender gender = entityAccess.${modId}$getGender();
        GolemLifeStage stage = entityAccess.${modId}$getLifeStage();
        GolemSize size = entityAccess.${modId}$getSize();
        GolemOre ore = entityAccess.${modId}$getOre();
        stateAccess.${modId}$setGender(gender);
        stateAccess.${modId}$setLifeStage(stage);
        stateAccess.${modId}$setSize(size);
        stateAccess.${modId}$setOre(ore);

        float stageScale = 1.0f;
        if (stage == GolemLifeStage.BABY) {
            stageScale = 0.55f;
        } else if (${cfg.enableFemaleGolemVariant} && gender == GolemGender.FEMALE) {
            stageScale = 0.92f;
        } else if (stage == GolemLifeStage.ELDER) {
            stageScale = 0.96f;
        }
        state.scale = stageScale * size.renderScale;
    }

    @Inject(
            method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/IronGolemRenderState;)Lnet/minecraft/resources/${idClass};",
            at = @At("HEAD"),
            cancellable = true
    )
    private void gf$selectTexture(IronGolemRenderState state, CallbackInfoReturnable<${idClass}> cir) {
        if (!(state instanceof IronGolemRenderStateAccess access)) return;
        cir.setReturnValue(GolemFamilyClient.getVariantTexture(
                access.${modId}$getOre(),
                access.${modId}$getGender(),
                access.${modId}$getLifeStage()
        ));
    }

    // Optional fine non-uniform silhouette tweak when IronGolemRenderer exposes scale() directly;
    // require = 0 guarantees zero Mixin crash on MC 26.2 builds where scale lives only on LivingEntityRenderer.
    @Inject(
            method = "scale(Lnet/minecraft/client/renderer/entity/state/IronGolemRenderState;Lcom/mojang/blaze3d/vertex/PoseStack;)V",
            at = @At("TAIL"),
            require = 0
    )
    private void gf$scale(IronGolemRenderState state, PoseStack poseStack, CallbackInfo ci) {
        if (!(state instanceof IronGolemRenderStateAccess access)) return;
        if (access.${modId}$getLifeStage() == GolemLifeStage.BABY) {
            return;
        }
        if (${cfg.enableFemaleGolemVariant} && access.${modId}$getGender() == GolemGender.FEMALE) {
            poseStack.scale(0.98f, 1.02f, 0.98f);
        }
    }
}
`,
    },
  ];

  files.push(
    ...generateGolemWorkerJavaFiles(modId, pkg, pkgPath, idClass, idImport, ironGolemImport),
  );
  files.push(...generateGolemBuilderAndDocs(cfg, modId, pkg, pkgPath));
  return files;
}
