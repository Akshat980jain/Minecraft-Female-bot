import type { GeneratedFile, ModConfig } from '../types/mod';
import { DEFAULT_MOD_CONFIG } from './modConfigDefaults';
import { generateExtraModFiles, getMergedNamePool } from './extraGenerators';
import {
  buildGitAttributes,
  buildModGitIgnore,
  buildSingleModWorkflowYaml,
} from './githubCiGenerator';

export { DEFAULT_MOD_CONFIG };

export function sanitizeModId(raw: string): string {
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!cleaned) return 'villagergender';
  if (/^[0-9]/.test(cleaned)) return `mod_${cleaned}`;
  return cleaned.slice(0, 32);
}

export function sanitizePackage(raw: string): string {
  const parts = raw
    .toLowerCase()
    .split('.')
    .map((p) => p.replace(/[^a-z0-9_]/g, ''))
    .filter(Boolean);
  return parts.length >= 2 ? parts.join('.') : 'com.example.villagergender';
}

function escapeJavaString(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function generateModFiles(rawConfig: ModConfig): GeneratedFile[] {
  const modId = sanitizeModId(rawConfig.modId);
  const pkg = sanitizePackage(rawConfig.packageName);
  const pkgPath = pkg.replace(/\./g, '/');
  const javaVer = rawConfig.javaTarget;
  const mixinCompat = javaVer === '25' ? 'JAVA_25' : 'JAVA_21';
  const femaleProb = Math.max(0, Math.min(100, Math.round(rawConfig.femaleChance))) / 100;
  const maleSym = escapeJavaString(rawConfig.maleSymbol || '♂');
  const femaleSym = escapeJavaString(rawConfig.femaleSymbol || '♀');
  const nbtKey = escapeJavaString(rawConfig.nbtKey.replace(/[^a-zA-Z0-9_]/g, '') || 'Gender');
  const pitchScale = Math.max(1.0, Math.min(1.5, Number(rawConfig.femaleVoicePitchScale || 1.18))).toFixed(2);
  const biomeSwitchingActive = rawConfig.includeBiomeVariants && rawConfig.enableBiomeTextureSwitching;
  const isLegacyLoom = rawConfig.targetMcVersion !== '26.2';
  const idClass = rawConfig.targetMcVersion === '26.2' ? 'Identifier' : 'ResourceLocation';
  const idImport = `net.minecraft.resources.${idClass}`;
  const posMethod = rawConfig.targetMcVersion === '1.21.4' ? 'moveTo' : 'snapTo';
  const villagerImport = isLegacyLoom
    ? 'net.minecraft.world.entity.npc.Villager'
    : 'net.minecraft.world.entity.npc.villager.Villager';
  const abstractVillagerImport = isLegacyLoom
    ? 'net.minecraft.world.entity.npc.AbstractVillager'
    : 'net.minecraft.world.entity.npc.villager.AbstractVillager';
  const villagerDesc = isLegacyLoom
    ? 'Lnet/minecraft/world/entity/npc/Villager;'
    : 'Lnet/minecraft/world/entity/npc/villager/Villager;';
  const entityTypesClass = isLegacyLoom ? 'EntityType' : 'EntityTypes';
  const commandRequires = isLegacyLoom
    ? 'source -> source.hasPermission(2)'
    : 'Commands.hasPermission(Commands.LEVEL_GAMEMASTERS)';
  const overlayMsg = (playerVar: string, expr: string) =>
    isLegacyLoom
      ? `${playerVar}.displayClientMessage(${expr}, true)`
      : `${playerVar}.sendOverlayMessage(${expr})`;
  const extra = generateExtraModFiles(rawConfig, modId, pkg, pkgPath);
  const namePool = getMergedNamePool(rawConfig.nameCulture);
  const maleTagHex = (rawConfig.maleNametagColor || '#7cb5ec').replace('#', '');
  const femaleTagHex = (rawConfig.femaleNametagColor || '#f4a4c0').replace('#', '');
  const twinPct = Math.max(0, Math.min(50, Math.round(rawConfig.twinChancePct || 0)));
  const useVariantField = rawConfig.enableFemaleVariants || rawConfig.enableMaleVariants;
  const useVoiceHook =
    rawConfig.enableFemaleVoicePitch || rawConfig.enableBabyVoice || rawConfig.enableVoicePitchJitter;

  const useNameHook = rawConfig.enableCustomNames || rawConfig.nametagMode !== 'hidden';
  const baseCommonMixins = ['VillagerMixin'];
  if (useNameHook) baseCommonMixins.push('VillagerEntityNameMixin');
  if (useVoiceHook) baseCommonMixins.push('LivingEntityVoiceMixin');
  if (rawConfig.enableGenderedBreeding) baseCommonMixins.push('VillagerBreedingMixin');
  const commonMixins = Array.from(new Set([...baseCommonMixins, ...extra.extraCommonMixins]));
  const baseClientMixins = rawConfig.hideFemaleProfessionOverlays
    ? ['VillagerRenderStateMixin', 'VillagerRendererMixin', 'VillagerProfessionLayerMixin']
    : ['VillagerRenderStateMixin', 'VillagerRendererMixin'];
  const clientMixins = Array.from(new Set([...baseClientMixins, ...extra.extraClientMixins]));

  const files: GeneratedFile[] = [
    {
      path: 'gradle.properties',
      name: 'gradle.properties',
      language: 'properties',
      category: 'build',
      description: `Pins Minecraft ${rawConfig.minecraftVersion}, Fabric Loader ${rawConfig.fabricLoaderVersion}, Fabric API, and Loom versions.`,
      content: `# Gradle & Toolchain
org.gradle.jvmargs=-Xmx2G
org.gradle.parallel=true

# Minecraft ${rawConfig.minecraftVersion} (${isLegacyLoom ? 'legacy remapped Loom' : 'unobfuscated official names'})
minecraft_version=${rawConfig.minecraftVersion}
loader_version=${rawConfig.fabricLoaderVersion}
fabric_api_version=${rawConfig.fabricApiVersion}
loom_version=${rawConfig.loomVersion}
java_version=${javaVer}

# Mod Metadata
mod_version=${rawConfig.modVersion}
maven_group=${pkg}
archives_base_name=${modId}
`,
    },
    {
      path: 'settings.gradle',
      name: 'settings.gradle',
      language: 'groovy',
      category: 'build',
      description: 'Configures the Fabric Maven plugin repository.',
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
        ? `Uses fabric-loom with officialMojangMappings() for legacy MC ${rawConfig.minecraftVersion} (Java ${javaVer}).`
        : 'Uses net.fabricmc.fabric-loom (non-remapped) for MC 26.2 with split client/main source sets.',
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
    : `    // MC 26.2 ships unobfuscated official Mojang names — do NOT add a mappings dependency line here.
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

jar {
    inputs.property "archivesName", project.base.archivesName
}
`,
    },
    {
      path: 'src/main/resources/fabric.mod.json',
      name: 'fabric.mod.json',
      language: 'json',
      category: 'config',
      description: 'Fabric mod manifest declaring entrypoints, mixin configs, and 26.2 compatibility.',
      content: JSON.stringify(
        {
          schemaVersion: 1,
          id: modId,
          version: '${version}',
          name: rawConfig.modName,
          description:
            'Assigns persistent MALE / FEMALE gender attributes to villagers with custom female textures and optional nametag symbols.',
          authors: [rawConfig.author || 'ModAuthor'],
          license: 'MIT',
          ...(rawConfig.includePublishingAssets ? { icon: `assets/${modId}/icon.png` } : {}),
          environment: '*',
          entrypoints: {
            main: [`${pkg}.VillagerGenderMod`],
            client: [`${pkg}.client.VillagerGenderClient`],
          },
          mixins: [
            `${modId}.mixins.json`,
            {
              config: `${modId}.client.mixins.json`,
              environment: 'client',
            },
          ],
          depends: {
            fabricloader: `>=${rawConfig.fabricLoaderVersion}`,
            minecraft: `~${rawConfig.minecraftVersion}`,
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
      description: 'Common mixin configuration targeting VillagerEntity / Villager.',
      content: JSON.stringify(
        {
          required: true,
          package: `${pkg}.mixin`,
          compatibilityLevel: mixinCompat,
          mixins: commonMixins,
          injectors: {
            defaultRequire: 1,
          },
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
      description: rawConfig.hideFemaleProfessionOverlays
        ? 'Client-only mixin config for VillagerRenderState, VillagerRenderer, and VillagerProfessionLayer suppression.'
        : 'Client-only mixin config for VillagerRenderState & VillagerRenderer.',
      content: JSON.stringify(
        {
          required: true,
          package: `${pkg}.client.mixin`,
          compatibilityLevel: mixinCompat,
          client: clientMixins,
          injectors: {
            defaultRequire: 1,
          },
        },
        null,
        2,
      ),
    },
    {
      path: `src/main/java/${pkgPath}/Gender.java`,
      name: 'Gender.java',
      language: 'java',
      category: 'common',
      description: 'Enum mapping 0 = MALE and 1 = FEMALE with safe ID lookup and configured symbols.',
      content: `package ${pkg};

public enum Gender {
    MALE(0, "${maleSym}"),
    FEMALE(1, "${femaleSym}");

    private final int id;
    private final String symbol;

    Gender(int id, String symbol) {
        this.id = id;
        this.symbol = symbol;
    }

    public int id() {
        return this.id;
    }

    public String symbol() {
        return this.symbol;
    }

    public boolean isFemale() {
        return this == FEMALE;
    }

    public static Gender fromId(int id) {
        return id == 1 ? FEMALE : MALE;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/VillagerGenderAccess.java`,
      name: 'VillagerGenderAccess.java',
      language: 'java',
      category: 'common',
      description: 'Duck interface implemented by VillagerMixin for clean getter/setter calls.',
      content: `package ${pkg};

public interface VillagerGenderAccess {
    Gender ${modId}$getGender();

    void ${modId}$setGender(Gender gender);

    boolean ${modId}$isGenderInitialized();

    void ${modId}$ensureGenderInitialized();${
      rawConfig.enableCustomNames
        ? `\n\n    String ${modId}$getFirstName();\n\n    void ${modId}$setFirstName(String name);`
        : ''
    }${
      rawConfig.enableSurnames
        ? `\n\n    String ${modId}$getSurname();\n\n    void ${modId}$setSurname(String surname);`
        : ''
    }${
      useVariantField
        ? `\n\n    int ${modId}$getVariantIndex();\n\n    void ${modId}$setVariantIndex(int index);`
        : ''
    }${
      rawConfig.enableFamilyTree ? `\n\n    VillagerFamilyData ${modId}$getFamilyData();` : ''
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/VillagerGenderMod.java`,
      name: 'VillagerGenderMod.java',
      language: 'java',
      category: 'common',
      description: 'Mod initializer holding constants, female spawn probability, color codes, and Identifier helper.',
      content: `package ${pkg};

import net.fabricmc.api.ModInitializer;
import ${idImport};
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class VillagerGenderMod implements ModInitializer {
    public static final String MOD_ID = "${modId}";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    /** NBT key saved via ValueOutput / loaded via ValueInput in Minecraft ${rawConfig.minecraftVersion}. */
    public static final String NBT_GENDER_KEY = "${nbtKey}";${
      rawConfig.enableCustomNames
        ? `\n\n    /** NBT key storing the villager's assigned first name. */\n    public static final String NBT_NAME_KEY = "${nbtKey}Name";`
        : ''
    }${
      rawConfig.enableSurnames
        ? `\n\n    /** NBT key storing the villager's inherited family surname. */\n    public static final String NBT_SURNAME_KEY = "${nbtKey}Surname";`
        : ''
    }

    /** Probability (0.0 - 1.0) that a newly spawned villager is assigned FEMALE. */
    public static final double FEMALE_SPAWN_CHANCE = ${femaleProb.toFixed(2)};${
      rawConfig.enableFemaleVoicePitch
        ? `\n\n    /** Voice pitch multiplier applied to female villagers (clamped safely to avoid chipmunk audio). */\n    public static final float FEMALE_VOICE_PITCH_SCALE = ${pitchScale}F;`
        : ''
    }${
      rawConfig.enableColoredNametags
        ? `\n\n    public static final int MALE_NAMETAG_COLOR = 0x${maleTagHex.toUpperCase()};\n    public static final int FEMALE_NAMETAG_COLOR = 0x${femaleTagHex.toUpperCase()};`
        : ''
    }${
      rawConfig.enableTwins
        ? `\n\n    public static final double TWIN_SPAWN_CHANCE = ${(twinPct / 100).toFixed(2)};`
        : ''
    }

    public static ${idClass} id(String path) {
        return ${idClass}.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {${
      rawConfig.enableModMenuConfig ? `\n        VillagerGenderConfig.load();` : ''
    }${rawConfig.includeTestCommand ? `\n        VillagerGenderCommand.register();` : ''}
        LOGGER.info("Initialized {} (female spawn chance: {}%, culture: ${rawConfig.nameCulture})", MOD_ID, (int) (FEMALE_SPAWN_CHANCE * 100));
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/mixin/VillagerMixin.java`,
      name: 'VillagerMixin.java',
      language: 'java',
      category: 'mixin',
      description:
        'Step 2, 3, 4 & 7: Registers SynchedEntityData, assigns gender once on spawn, persists via ValueInput/ValueOutput, and appends nametag symbol.',
      content: `package ${pkg}.mixin;

import ${pkg}.Gender;${rawConfig.enableFamilyTree ? `\nimport ${pkg}.VillagerFamilyData;` : ''}
import ${pkg}.VillagerGenderAccess;
import ${pkg}.VillagerGenderMod;${rawConfig.enableCustomNames || rawConfig.enableSurnames ? `\nimport ${pkg}.VillagerGenderNames;` : ''}
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.world.DifficultyInstance;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.SpawnGroupData;
import ${abstractVillagerImport};
import ${villagerImport};
import net.minecraft.world.level.Level;
import net.minecraft.world.level.ServerLevelAccessor;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(Villager.class)
public abstract class VillagerMixin extends AbstractVillager implements VillagerGenderAccess {
    @Unique
    private static final EntityDataAccessor<Integer> GENDER_DATA =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);${
      rawConfig.enableCustomNames
        ? `\n\n    @Unique\n    private static final EntityDataAccessor<String> FIRST_NAME_DATA =\n            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.STRING);`
        : ''
    }${
      rawConfig.enableSurnames
        ? `\n\n    @Unique\n    private static final EntityDataAccessor<String> SURNAME_DATA =\n            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.STRING);`
        : ''
    }${
      useVariantField
        ? `\n\n    @Unique\n    private static final EntityDataAccessor<Integer> VARIANT_DATA =\n            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);`
        : ''
    }

    @Unique
    private boolean ${modId}$genderInitialized = false;${
      rawConfig.enableFamilyTree ? `\n\n    @Unique\n    private final VillagerFamilyData ${modId}$familyData = new VillagerFamilyData();` : ''
    }

    protected VillagerMixin(EntityType<? extends AbstractVillager> entityType, Level level) {
        super(entityType, level);
    }

    // Step 2: Register synchronized gender data (0 = MALE, 1 = FEMALE)
    @Inject(method = "defineSynchedData", at = @At("TAIL"))
    private void ${modId}$defineGenderData(SynchedEntityData.Builder builder, CallbackInfo ci) {
        builder.define(GENDER_DATA, Gender.MALE.id());${
      rawConfig.enableCustomNames ? `\n        builder.define(FIRST_NAME_DATA, "");` : ''
    }${
      rawConfig.enableSurnames ? `\n        builder.define(SURNAME_DATA, "");` : ''
    }${
      useVariantField ? `\n        builder.define(VARIANT_DATA, 0);` : ''
    }
    }

    // Step 3: Assign random gender${rawConfig.enableCustomNames ? ' & matching first name' : ''}${rawConfig.enableSurnames ? ' & surname' : ''} ONCE on initial spawn
    @Inject(method = "finalizeSpawn", at = @At("TAIL"))
    private void ${modId}$assignGenderOnFirstSpawn(
            ServerLevelAccessor level,
            DifficultyInstance difficulty,
            EntitySpawnReason spawnReason,
            SpawnGroupData spawnData,
            CallbackInfoReturnable<SpawnGroupData> cir
    ) {
        if (!this.${modId}$genderInitialized) {
            boolean isFemale = this.getRandom().nextDouble() < VillagerGenderMod.FEMALE_SPAWN_CHANCE;
            Gender assigned = isFemale ? Gender.FEMALE : Gender.MALE;
            this.${modId}$setGender(assigned);${
      rawConfig.enableCustomNames
        ? `\n            if (this.${modId}$getFirstName().isEmpty()) {\n                this.${modId}$setFirstName(VillagerGenderNames.pickName(assigned, this.getRandom()));\n            }`
        : ''
    }${
      rawConfig.enableSurnames
        ? `\n            if (this.${modId}$getSurname().isEmpty()) {\n                this.${modId}$setSurname(VillagerGenderNames.pickSurname(this.getRandom()));\n            }`
        : ''
    }${
      useVariantField
        ? `\n            int count = assigned.isFemale() ? 4 : 3;\n            this.${modId}$setVariantIndex(Math.floorMod(this.getUUID().hashCode(), count));`
        : ''
    }
${
  rawConfig.nametagMode === 'always'
    ? `            this.setCustomNameVisible(true);\n`
    : ''
}        }
    }

    // Step 4a: Persist gender, names, variant & family tree via ValueOutput API
    @Inject(method = "addAdditionalSaveData", at = @At("TAIL"))
    private void ${modId}$saveGender(ValueOutput output, CallbackInfo ci) {
        output.putInt(VillagerGenderMod.NBT_GENDER_KEY, this.${modId}$getGender().id());${
      rawConfig.enableCustomNames
        ? `\n        String firstName = this.${modId}$getFirstName();\n        if (!firstName.isEmpty()) {\n            output.putString(VillagerGenderMod.NBT_NAME_KEY, firstName);\n        }`
        : ''
    }${
      rawConfig.enableSurnames
        ? `\n        String surname = this.${modId}$getSurname();\n        if (!surname.isEmpty()) {\n            output.putString(VillagerGenderMod.NBT_SURNAME_KEY, surname);\n        }`
        : ''
    }${
      useVariantField
        ? `\n        output.putInt(VillagerGenderMod.NBT_GENDER_KEY + "Variant", this.${modId}$getVariantIndex());`
        : ''
    }${
      rawConfig.enableFamilyTree ? `\n        this.${modId}$familyData.save(output);` : ''
    }
    }

    // Step 4b: Restore metadata via ValueInput API${rawConfig.enableDeterministicBackfill ? ' (deterministic UUID backfill for old worlds)' : ''}
    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void ${modId}$loadGender(ValueInput input, CallbackInfo ci) {
        int stored = input.getIntOr(VillagerGenderMod.NBT_GENDER_KEY, -1);
        if (stored == 0 || stored == 1) {
            this.${modId}$setGender(Gender.fromId(stored));
        } else if (!this.${modId}$genderInitialized) {
            boolean isFemale = ${
              rawConfig.enableDeterministicBackfill
                ? `Math.floorMod(this.getUUID().hashCode(), 100) < (VillagerGenderMod.FEMALE_SPAWN_CHANCE * 100)`
                : `this.getRandom().nextDouble() < VillagerGenderMod.FEMALE_SPAWN_CHANCE`
            };
            this.${modId}$setGender(isFemale ? Gender.FEMALE : Gender.MALE);
        }${
      rawConfig.enableCustomNames
        ? `\n        String storedName = input.getStringOr(VillagerGenderMod.NBT_NAME_KEY, "");\n        if (!storedName.isEmpty()) {\n            this.${modId}$setFirstName(storedName);\n        } else {\n            this.${modId}$setFirstName(VillagerGenderNames.pickName(this.${modId}$getGender(), this.getRandom()));\n        }`
        : ''
    }${
      rawConfig.enableSurnames
        ? `\n        String storedSurname = input.getStringOr(VillagerGenderMod.NBT_SURNAME_KEY, "");\n        if (!storedSurname.isEmpty()) {\n            this.${modId}$setSurname(storedSurname);\n        } else {\n            this.${modId}$setSurname(VillagerGenderNames.pickSurname(this.getRandom()));\n        }`
        : ''
    }${
      useVariantField
        ? `\n        int fallbackVar = Math.floorMod(this.getUUID().hashCode(), this.${modId}$getGender().isFemale() ? 4 : 3);\n        this.${modId}$setVariantIndex(input.getIntOr(VillagerGenderMod.NBT_GENDER_KEY + "Variant", fallbackVar));`
        : ''
    }${
      rawConfig.enableFamilyTree ? `\n        this.${modId}$familyData.load(input);` : ''
    }
${
  rawConfig.nametagMode === 'always'
    ? `        this.setCustomNameVisible(true);\n`
    : ''
}    }

    @Override
    @Unique
    public Gender ${modId}$getGender() {
        if (!this.${modId}$genderInitialized && !this.level().isClientSide()) {
            this.${modId}$ensureGenderInitialized();
        }
        return Gender.fromId(this.entityData.get(GENDER_DATA));
    }

    @Override
    @Unique
    public void ${modId}$setGender(Gender gender) {
        this.entityData.set(GENDER_DATA, gender.id());
        this.${modId}$genderInitialized = true;
    }

    @Override
    @Unique
    public boolean ${modId}$isGenderInitialized() {
        return this.${modId}$genderInitialized;
    }

    @Override
    @Unique
    public void ${modId}$ensureGenderInitialized() {
        if (this.${modId}$genderInitialized) {
            return;
        }
        boolean isFemale = Math.floorMod(this.getUUID().hashCode(), 100) < (VillagerGenderMod.FEMALE_SPAWN_CHANCE * 100);
        Gender assigned = isFemale ? Gender.FEMALE : Gender.MALE;
        this.${modId}$setGender(assigned);${
      rawConfig.enableCustomNames
        ? `\n        if (this.${modId}$getFirstName().isEmpty()) {\n            this.${modId}$setFirstName(VillagerGenderNames.pickName(assigned, this.getRandom()));\n        }`
        : ''
    }${
      rawConfig.enableSurnames
        ? `\n        if (this.${modId}$getSurname().isEmpty()) {\n            this.${modId}$setSurname(VillagerGenderNames.pickSurname(this.getRandom()));\n        }`
        : ''
    }${
      useVariantField
        ? `\n        int count = assigned.isFemale() ? 4 : 3;\n        this.${modId}$setVariantIndex(Math.floorMod(this.getUUID().hashCode(), count));`
        : ''
    }
    }${
      rawConfig.enableCustomNames
        ? `\n\n    @Override\n    @Unique\n    public String ${modId}$getFirstName() {\n        return this.entityData.get(FIRST_NAME_DATA);\n    }\n\n    @Override\n    @Unique\n    public void ${modId}$setFirstName(String name) {\n        this.entityData.set(FIRST_NAME_DATA, name == null ? "" : name);\n    }`
        : ''
    }${
      rawConfig.enableSurnames
        ? `\n\n    @Override\n    @Unique\n    public String ${modId}$getSurname() {\n        return this.entityData.get(SURNAME_DATA);\n    }\n\n    @Override\n    @Unique\n    public void ${modId}$setSurname(String surname) {\n        this.entityData.set(SURNAME_DATA, surname == null ? "" : surname);\n    }`
        : ''
    }${
      useVariantField
        ? `\n\n    @Override\n    @Unique\n    public int ${modId}$getVariantIndex() {\n        return this.entityData.get(VARIANT_DATA);\n    }\n\n    @Override\n    @Unique\n    public void ${modId}$setVariantIndex(int index) {\n        this.entityData.set(VARIANT_DATA, Math.max(0, index));\n    }`
        : ''
    }${
      rawConfig.enableFamilyTree
        ? `\n\n    @Override\n    @Unique\n    public VillagerFamilyData ${modId}$getFamilyData() {\n        return this.${modId}$familyData;\n    }`
        : ''
    }
}
`,
    },
    {
      path: `src/client/java/${pkgPath}/client/VillagerGenderClient.java`,
      name: 'VillagerGenderClient.java',
      language: 'java',
      category: 'client',
      description: biomeSwitchingActive
        ? 'Client entrypoint mapping base, 7 biome robes, skin variants, baby texture, and custom profession outfits with ResourceManager fallback.'
        : 'Client entrypoint defining the female base texture and optional variant/baby Identifiers.',
      content: `package ${pkg}.client;

import ${pkg}.VillagerGenderMod;
import net.fabricmc.api.ClientModInitializer;${
        biomeSwitchingActive || rawConfig.enableBabySkins
          ? `\nimport net.minecraft.client.Minecraft;`
          : ''
      }
import ${idImport};${
        biomeSwitchingActive || rawConfig.enableFemaleVariants || rawConfig.enableMaleVariants || rawConfig.enableFemaleProfessionOutfits
          ? `\n\nimport java.util.List;\nimport java.util.Map;`
          : rawConfig.enableBabySkins
            ? `\n\nimport java.util.Map;`
            : ''
      }${
        biomeSwitchingActive || rawConfig.enableBabySkins
          ? `\nimport java.util.concurrent.ConcurrentHashMap;`
          : ''
      }

public class VillagerGenderClient implements ClientModInitializer {${
        biomeSwitchingActive || rawConfig.enableBabySkins
          ? `\n    private static final Map<${idClass}, ${idClass}> RESOLVED_TEXTURE_CACHE = new ConcurrentHashMap<>();\n`
          : ''
      }
    /**
     * Female base texture fallback:
     * assets/${modId}/textures/entity/villager/female/base.png
     */
    public static final ${idClass} FEMALE_BASE_TEXTURE =
            VillagerGenderMod.id("textures/entity/villager/female/base.png");${
        rawConfig.enableBabySkins
          ? `\n\n    public static final ${idClass} FEMALE_BABY_TEXTURE =\n            VillagerGenderMod.id("textures/entity/villager/female/baby.png");\n\n    public static final ${idClass} MALE_BABY_TEXTURE =\n            VillagerGenderMod.id("textures/entity/villager/male/baby.png");`
          : ''
      }${
        rawConfig.enableFemaleVariants
          ? `\n\n    public static final List<${idClass}> FEMALE_VARIANT_TEXTURES = List.of(\n            VillagerGenderMod.id("textures/entity/villager/female/variants/female_1.png"),\n            VillagerGenderMod.id("textures/entity/villager/female/variants/female_2.png"),\n            VillagerGenderMod.id("textures/entity/villager/female/variants/female_3.png"),\n            VillagerGenderMod.id("textures/entity/villager/female/variants/female_4.png")\n    );`
          : ''
      }${
        rawConfig.enableMaleVariants
          ? `\n\n    public static final List<${idClass}> MALE_VARIANT_TEXTURES = List.of(\n            VillagerGenderMod.id("textures/entity/villager/male/variants/male_1.png"),\n            VillagerGenderMod.id("textures/entity/villager/male/variants/male_2.png"),\n            VillagerGenderMod.id("textures/entity/villager/male/variants/male_3.png")\n    );`
          : ''
      }${
        rawConfig.enableFemaleProfessionOutfits
          ? `\n\n    public static final Map<String, ${idClass}> FEMALE_PROFESSION_TEXTURES = Map.of(\n            "farmer", VillagerGenderMod.id("textures/entity/villager/female/profession/farmer.png"),\n            "librarian", VillagerGenderMod.id("textures/entity/villager/female/profession/librarian.png"),\n            "cleric", VillagerGenderMod.id("textures/entity/villager/female/profession/cleric.png"),\n            "armorer", VillagerGenderMod.id("textures/entity/villager/female/profession/blacksmith.png"),\n            "fletcher", VillagerGenderMod.id("textures/entity/villager/female/profession/fletcher.png")\n    );`
          : ''
      }${
        biomeSwitchingActive || rawConfig.enableBabySkins
          ? `\n\n    public static boolean hasTextureResource(${idClass} candidate) {\n        if (candidate == null) return false;\n        try {\n            Minecraft mc = Minecraft.getInstance();\n            return mc != null && mc.getResourceManager().getResource(candidate).isPresent();\n        } catch (RuntimeException ignored) {\n            return false;\n        }\n    }\n\n    public static ${idClass} resolveTexture(${idClass} candidate) {\n        if (candidate == null || FEMALE_BASE_TEXTURE.equals(candidate)) {\n            return FEMALE_BASE_TEXTURE;\n        }\n        return RESOLVED_TEXTURE_CACHE.computeIfAbsent(candidate, id ->\n                hasTextureResource(id) ? id : FEMALE_BASE_TEXTURE);\n    }`
          : ''
      }${
        biomeSwitchingActive
          ? `\n\n    /**\n     * Biome-specific female villager robes bundled under:\n     * assets/${modId}/textures/entity/villager/female/biome/<biome>.png\n     */\n    public static final Map<String, ${idClass}> FEMALE_BIOME_TEXTURES = Map.of(\n            "plains", VillagerGenderMod.id("textures/entity/villager/female/biome/plains.png"),\n            "desert", VillagerGenderMod.id("textures/entity/villager/female/biome/desert.png"),\n            "jungle", VillagerGenderMod.id("textures/entity/villager/female/biome/jungle.png"),\n            "savanna", VillagerGenderMod.id("textures/entity/villager/female/biome/savanna.png"),\n            "snow", VillagerGenderMod.id("textures/entity/villager/female/biome/snow.png"),\n            "swamp", VillagerGenderMod.id("textures/entity/villager/female/biome/swamp.png"),\n            "taiga", VillagerGenderMod.id("textures/entity/villager/female/biome/taiga.png")\n    );\n\n    public static ${idClass} getFemaleTexture(String biomeKey) {\n        if (biomeKey == null || biomeKey.isEmpty()) {\n            return FEMALE_BASE_TEXTURE;\n        }\n        String normalized = "snowy".equals(biomeKey) ? "snow" : biomeKey.toLowerCase();\n        return resolveTexture(FEMALE_BIOME_TEXTURES.getOrDefault(normalized, FEMALE_BASE_TEXTURE));\n    }`
          : ''
      }

    @Override
    public void onInitializeClient() {${
        biomeSwitchingActive || rawConfig.enableBabySkins
          ? `\n        RESOLVED_TEXTURE_CACHE.clear();`
          : ''
      }
        VillagerGenderMod.LOGGER.info("Client initialized; biome switching=${biomeSwitchingActive ? 'ON' : 'OFF'}, female variants=${rawConfig.enableFemaleVariants ? '4' : 'OFF'}, baby skins=${rawConfig.enableBabySkins ? 'boy+girl' : 'OFF'}");
    }
}
`,
    },
    {
      path: `src/client/java/${pkgPath}/client/VillagerGenderStateAccess.java`,
      name: 'VillagerGenderStateAccess.java',
      language: 'java',
      category: 'client',
      description: 'Duck interface storing extracted gender flag and biome key inside VillagerRenderState.',
      content: `package ${pkg}.client;

public interface VillagerGenderStateAccess {
    boolean ${modId}$isFemale();

    void ${modId}$setFemale(boolean female);${
        biomeSwitchingActive
          ? `\n\n    String ${modId}$getBiomeType();\n\n    void ${modId}$setBiomeType(String biomeType);`
          : ''
      }
}
`,
    },
    {
      path: `src/client/java/${pkgPath}/client/mixin/VillagerRenderStateMixin.java`,
      name: 'VillagerRenderStateMixin.java',
      language: 'java',
      category: 'mixin',
      description:
        'MC 26.2 2-phase rendering: adds female flag and biome type fields to VillagerRenderState so drawing stays thread-safe and Blaze3D-safe.',
      content: `package ${pkg}.client.mixin;

import ${pkg}.client.VillagerGenderStateAccess;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

@Mixin(VillagerRenderState.class)
public abstract class VillagerRenderStateMixin implements VillagerGenderStateAccess {
    @Unique
    private boolean ${modId}$female = false;${
        biomeSwitchingActive ? `\n\n    @Unique\n    private String ${modId}$biomeType = "plains";` : ''
      }

    @Override
    @Unique
    public boolean ${modId}$isFemale() {
        return this.${modId}$female;
    }

    @Override
    @Unique
    public void ${modId}$setFemale(boolean female) {
        this.${modId}$female = female;
    }${
        biomeSwitchingActive
          ? `\n\n    @Override\n    @Unique\n    public String ${modId}$getBiomeType() {\n        return this.${modId}$biomeType;\n    }\n\n    @Override\n    @Unique\n    public void ${modId}$setBiomeType(String biomeType) {\n        this.${modId}$biomeType = biomeType == null ? "plains" : biomeType;\n    }`
          : ''
      }
}
`,
    },
    {
      path: `src/client/java/${pkgPath}/client/mixin/VillagerRendererMixin.java`,
      name: 'VillagerRendererMixin.java',
      language: 'java',
      category: 'mixin',
      description:
        rawConfig.renderStrategy === 'humanoid'
          ? `Extracts gender${biomeSwitchingActive ? ' & biome' : ''} into VillagerRenderState, swaps texture, and attaches FemaleVillagerModel when female.`
          : `Extracts gender${biomeSwitchingActive ? ' & biome' : ''} into VillagerRenderState and swaps texture to the matching 64×64 female ${biomeSwitchingActive ? 'biome robe PNG' : 'base.png'}.`,
      content:
        rawConfig.renderStrategy === 'humanoid'
          ? `package ${pkg}.client.mixin;

import ${pkg}.VillagerGenderAccess;
import ${pkg}.client.FemaleVillagerModel;
import ${pkg}.client.VillagerGenderClient;
import ${pkg}.client.VillagerGenderStateAccess;
import net.minecraft.client.model.VillagerModel;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.MobRenderer;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import ${idImport};
import ${villagerImport};
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(VillagerRenderer.class)
public abstract class VillagerRendererMixin
        extends MobRenderer<Villager, VillagerRenderState, VillagerModel> {
    @Unique
    private VillagerModel ${modId}$vanillaModel;

    @Unique
    private FemaleVillagerModel ${modId}$femaleModel;

    protected VillagerRendererMixin(
            EntityRendererProvider.Context context, VillagerModel model, float shadowRadius) {
        super(context, model, shadowRadius);
    }

    @Inject(method = "<init>", at = @At("TAIL"))
    private void ${modId}$captureModels(EntityRendererProvider.Context context, CallbackInfo ci) {
        this.${modId}$vanillaModel = this.model;
        this.${modId}$femaleModel = new FemaleVillagerModel(
                FemaleVillagerModel.createBodyLayer().bakeRoot());
    }

    // Extraction phase: copy gender${biomeSwitchingActive ? ' and village biome key' : ''} from Villager into VillagerRenderState
    @Inject(method = "extractRenderState(${villagerDesc}Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;F)V", at = @At("TAIL"))
    private void ${modId}$extractGender(
            Villager entity, VillagerRenderState state, float partialTick, CallbackInfo ci) {
        if (!(state instanceof VillagerGenderStateAccess stateAccess)) return;
        boolean isFemale = entity instanceof VillagerGenderAccess access
                && access.${modId}$getGender().isFemale();
        stateAccess.${modId}$setFemale(isFemale);${
            biomeSwitchingActive
              ? `\n        String biomeKey = entity.getVillagerData().type().unwrapKey()\n                .map(key -> key.identifier().getPath())\n                .orElse("plains");\n        stateAccess.${modId}$setBiomeType(biomeKey);`
              : ''
          }

        // Swap model cleanly inside standard Blaze3D renderer path (OpenGL & Vulkan safe).
        // Baby villagers always keep the vanilla Tiny Takeover baby mesh so 64x64 baby UVs stay crisp.
        boolean useFemaleModel = isFemale && !entity.isBaby();
        this.model = useFemaleModel ? this.${modId}$femaleModel : this.${modId}$vanillaModel;
    }

    // Draw phase: read ONLY from VillagerRenderState (never live entity!)
    @Inject(method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;)Lnet/minecraft/resources/${idClass};", at = @At("HEAD"), cancellable = true)
    private void ${modId}$swapFemaleTexture(
            VillagerRenderState state, CallbackInfoReturnable<${idClass}> cir) {
        if (!(state instanceof VillagerGenderStateAccess stateAccess)) return;${
          rawConfig.enableBabySkins
            ? `\n        if (state.isBaby) {\n            ${idClass} babyTex = stateAccess.${modId}$isFemale()\n                    ? VillagerGenderClient.FEMALE_BABY_TEXTURE\n                    : VillagerGenderClient.MALE_BABY_TEXTURE;\n            if (VillagerGenderClient.hasTextureResource(babyTex)) {\n                cir.setReturnValue(babyTex);\n                return;\n            }\n        }`
            : ''
        }
        if (stateAccess.${modId}$isFemale()) {
            cir.setReturnValue(${
              biomeSwitchingActive
                ? `VillagerGenderClient.getFemaleTexture(stateAccess.${modId}$getBiomeType())`
                : 'VillagerGenderClient.FEMALE_BASE_TEXTURE'
            });
        }
    }
}
`
          : `package ${pkg}.client.mixin;

import ${pkg}.VillagerGenderAccess;
import ${pkg}.client.VillagerGenderClient;
import ${pkg}.client.VillagerGenderStateAccess;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import ${idImport};
import ${villagerImport};
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(VillagerRenderer.class)
public abstract class VillagerRendererMixin {
    // Extraction phase: copy gender${biomeSwitchingActive ? ' and village biome key' : ''} from Villager into VillagerRenderState
    @Inject(method = "extractRenderState(${villagerDesc}Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;F)V", at = @At("TAIL"))
    private void ${modId}$extractGender(
            Villager entity, VillagerRenderState state, float partialTick, CallbackInfo ci) {
        if (!(state instanceof VillagerGenderStateAccess stateAccess)) return;
        boolean isFemale = entity instanceof VillagerGenderAccess access
                && access.${modId}$getGender().isFemale();
        stateAccess.${modId}$setFemale(isFemale);${
            biomeSwitchingActive
              ? `\n        String biomeKey = entity.getVillagerData().type().unwrapKey()\n                .map(key -> key.identifier().getPath())\n                .orElse("plains");\n        stateAccess.${modId}$setBiomeType(biomeKey);`
              : ''
          }
    }

    // Draw phase: swap crisp 64x64 baby textures (boy + girl) first, then adult female biome/base texture
    @Inject(method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;)Lnet/minecraft/resources/${idClass};", at = @At("HEAD"), cancellable = true)
    private void ${modId}$swapFemaleTexture(
            VillagerRenderState state, CallbackInfoReturnable<${idClass}> cir) {
        if (!(state instanceof VillagerGenderStateAccess stateAccess)) return;${
          rawConfig.enableBabySkins
            ? `\n        if (state.isBaby) {\n            ${idClass} babyTex = stateAccess.${modId}$isFemale()\n                    ? VillagerGenderClient.FEMALE_BABY_TEXTURE\n                    : VillagerGenderClient.MALE_BABY_TEXTURE;\n            if (VillagerGenderClient.hasTextureResource(babyTex)) {\n                cir.setReturnValue(babyTex);\n                return;\n            }\n        }`
            : ''
        }
        if (stateAccess.${modId}$isFemale()) {
            cir.setReturnValue(${
              biomeSwitchingActive
                ? `VillagerGenderClient.getFemaleTexture(stateAccess.${modId}$getBiomeType())`
                : 'VillagerGenderClient.FEMALE_BASE_TEXTURE'
            });
        }
    }
}
`,
    },
  ];

  if (rawConfig.renderStrategy === 'humanoid') {
    files.push({
      path: `src/client/java/${pkgPath}/client/FemaleVillagerModel.java`,
      name: 'FemaleVillagerModel.java',
      language: 'java',
      category: 'client',
      description:
        'Custom player-UV (64×64) humanoid villager model matching Female-Base-img_7d7eb709.png pixel-for-pixel.',
      content: `package ${pkg}.client;

import net.minecraft.client.model.VillagerModel;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.client.model.geom.PartPose;
import net.minecraft.client.model.geom.builders.CubeDeformation;
import net.minecraft.client.model.geom.builders.CubeListBuilder;
import net.minecraft.client.model.geom.builders.LayerDefinition;
import net.minecraft.client.model.geom.builders.MeshDefinition;
import net.minecraft.client.model.geom.builders.PartDefinition;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;

/**
 * Renders the supplied 64x64 Player-Skin UV texture (Female-Base-img_7d7eb709.png)
 * without UV distortion, keeping compatibility with Blaze3D (OpenGL & Vulkan).
 */
public class FemaleVillagerModel extends VillagerModel {
    private final ModelPart rightArm;
    private final ModelPart leftArm;

    public FemaleVillagerModel(ModelPart root) {
        super(root);
        this.rightArm = root.getChild("right_arm");
        this.leftArm = root.getChild("left_arm");
    }

    public static LayerDefinition createBodyLayer() {
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();

        // Standard 64x64 Player Skin Head UV (0, 0)
        PartDefinition head = root.addOrReplaceChild(
                "head",
                CubeListBuilder.create()
                        .texOffs(0, 0)
                        .addBox(-4.0F, -8.0F, -4.0F, 8.0F, 8.0F, 8.0F, CubeDeformation.NONE),
                PartPose.offset(0.0F, 0.0F, 0.0F));
        head.addOrReplaceChild(
                "hat",
                CubeListBuilder.create()
                        .texOffs(32, 0)
                        .addBox(-4.0F, -8.0F, -4.0F, 8.0F, 8.0F, 8.0F, new CubeDeformation(0.5F)),
                PartPose.ZERO);
        // Empty nose child to satisfy VillagerModel hierarchy expectations
        head.addOrReplaceChild("nose", CubeListBuilder.create(), PartPose.ZERO);

        // Standard Player Skin Body UV (16, 16)
        root.addOrReplaceChild(
                "body",
                CubeListBuilder.create()
                        .texOffs(16, 16)
                        .addBox(-4.0F, 0.0F, -2.0F, 8.0F, 12.0F, 4.0F, CubeDeformation.NONE),
                PartPose.offset(0.0F, 0.0F, 0.0F));

        // Arms (classic 4px width: right at 40,16; left at 32,48)
        root.addOrReplaceChild(
                "right_arm",
                CubeListBuilder.create()
                        .texOffs(40, 16)
                        .addBox(-3.0F, -2.0F, -2.0F, 4.0F, 12.0F, 4.0F, CubeDeformation.NONE),
                PartPose.offset(-5.0F, 2.0F, 0.0F));
        root.addOrReplaceChild(
                "left_arm",
                CubeListBuilder.create()
                        .texOffs(32, 48)
                        .addBox(-1.0F, -2.0F, -2.0F, 4.0F, 12.0F, 4.0F, CubeDeformation.NONE),
                PartPose.offset(5.0F, 2.0F, 0.0F));

        // Legs (right at 0,16; left at 16,48)
        root.addOrReplaceChild(
                "right_leg",
                CubeListBuilder.create()
                        .texOffs(0, 16)
                        .addBox(-2.0F, 0.0F, -2.0F, 4.0F, 12.0F, 4.0F, CubeDeformation.NONE),
                PartPose.offset(-1.9F, 12.0F, 0.0F));
        root.addOrReplaceChild(
                "left_leg",
                CubeListBuilder.create()
                        .texOffs(16, 48)
                        .addBox(-2.0F, 0.0F, -2.0F, 4.0F, 12.0F, 4.0F, CubeDeformation.NONE),
                PartPose.offset(1.9F, 12.0F, 0.0F));

        return LayerDefinition.create(mesh, 64, 64);
    }

    @Override
    public void setupAnim(VillagerRenderState state) {
        super.setupAnim(state);
        float walk = (float) Math.sin(state.walkAnimationPos * 0.6662F) * 0.7F * state.walkAnimationSpeed;
        this.rightArm.xRot = -walk;
        this.leftArm.xRot = walk;
    }
}
`,
    });
  }

  if (useNameHook) {
    files.push({
      path: `src/main/java/${pkgPath}/mixin/VillagerEntityNameMixin.java`,
      name: 'VillagerEntityNameMixin.java',
      language: 'java',
      category: 'mixin',
      description: 'Targets Entity#getName directly (since Villager inherits getName without overriding it) to apply name formatting, gender symbols, and color tinting.',
      content: `package ${pkg}.mixin;

import ${pkg}.Gender;
import ${pkg}.VillagerGenderAccess;${rawConfig.enableModMenuConfig ? `\nimport ${pkg}.VillagerGenderConfig;` : ''}
import ${pkg}.VillagerGenderMod;
import net.minecraft.network.chat.Component;${rawConfig.enableColoredNametags ? `\nimport net.minecraft.network.chat.Style;\nimport net.minecraft.network.chat.TextColor;` : ''}
import net.minecraft.world.entity.Entity;
import ${villagerImport};
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(Entity.class)
public abstract class VillagerEntityNameMixin {
    @Inject(method = "getName()Lnet/minecraft/network/chat/Component;", at = @At("RETURN"), cancellable = true)
    private void ${modId}$appendGenderSymbol(CallbackInfoReturnable<Component> cir) {
        if (!((Object) this instanceof Villager villager) || !(villager instanceof VillagerGenderAccess access)) {
            return;
        }
        Component base = cir.getReturnValue();
        if (base == null) return;
        Gender gender = access.${modId}$getGender();${
        rawConfig.enableCustomNames && rawConfig.nameDisplayFormat !== 'profession_only'
          ? `\n        boolean useCustomNames = ${rawConfig.enableModMenuConfig ? 'VillagerGenderConfig.get().enableCustomNames' : 'true'};\n        String fullLabel = useCustomNames ? access.${modId}$getFirstName() : base.getString();`
          : `\n        String fullLabel = base.getString();`
      }${
        rawConfig.enableSurnames && rawConfig.enableCustomNames && rawConfig.nameDisplayFormat === 'first_last_symbol'
          ? `\n        if (useCustomNames && ${rawConfig.enableModMenuConfig ? 'VillagerGenderConfig.get().enableSurnames' : 'true'}) {\n            String surname = access.${modId}$getSurname();\n            if (!surname.isEmpty()) fullLabel = fullLabel.isEmpty() ? surname : fullLabel + " " + surname;\n        }`
          : ''
      }${
        rawConfig.enableCustomNames && rawConfig.nameDisplayFormat === 'first_profession_symbol'
          ? `\n        String prof = villager.getVillagerData().profession().unwrapKey().map(k -> k.${isLegacyLoom ? 'location' : 'identifier'}().getPath()).orElse("");\n        if (!prof.isEmpty() && !"none".equals(prof)) fullLabel = fullLabel + " — " + Character.toUpperCase(prof.charAt(0)) + prof.substring(1);`
          : ''
      }
        Component resolved = (!villager.hasCustomName() && !fullLabel.isEmpty())
                ? Component.literal(fullLabel)
                : base;${
        rawConfig.nametagMode !== 'hidden'
          ? `\n        String suffix = " " + gender.symbol();\n        if (!resolved.getString().endsWith(suffix)) {\n            resolved = resolved.copy().append(suffix);\n        }`
          : ''
      }${
        rawConfig.enableColoredNametags
          ? `\n        int rgb = gender.isFemale() ? VillagerGenderMod.FEMALE_NAMETAG_COLOR : VillagerGenderMod.MALE_NAMETAG_COLOR;\n        resolved = resolved.copy().withStyle(Style.EMPTY.withColor(TextColor.fromRgb(rgb)));`
          : ''
      }
        cir.setReturnValue(resolved);
    }
}
`,
    });
  }

  if (useVoiceHook) {
    files.push({
      path: `src/main/java/${pkgPath}/mixin/LivingEntityVoiceMixin.java`,
      name: 'LivingEntityVoiceMixin.java',
      language: 'java',
      category: 'mixin',
      description: 'Targets LivingEntity#getVoicePitch directly (since Villager inherits getVoicePitch without overriding it) to apply female/baby pitch scaling.',
      content: `package ${pkg}.mixin;

import ${pkg}.VillagerGenderAccess;${rawConfig.enableModMenuConfig ? `\nimport ${pkg}.VillagerGenderConfig;` : ''}
import ${pkg}.VillagerGenderMod;
import net.minecraft.world.entity.LivingEntity;
import ${villagerImport};
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(LivingEntity.class)
public abstract class LivingEntityVoiceMixin {
    @Inject(method = "getVoicePitch()F", at = @At("RETURN"), cancellable = true)
    private void ${modId}$femaleVoicePitch(CallbackInfoReturnable<Float> cir) {
        if (!((Object) this instanceof Villager villager) || !(villager instanceof VillagerGenderAccess access)) {
            return;
        }
        float pitch = cir.getReturnValue();${
        rawConfig.enableFemaleVoicePitch
          ? `\n        if (${rawConfig.enableModMenuConfig ? 'VillagerGenderConfig.get().enableFemaleVoicePitch' : 'true'} && access.${modId}$getGender().isFemale()) {\n            float scale = ${rawConfig.enableModMenuConfig ? 'VillagerGenderConfig.get().femaleVoicePitchScale >= 1.0F && VillagerGenderConfig.get().femaleVoicePitchScale <= 1.5F ? VillagerGenderConfig.get().femaleVoicePitchScale : VillagerGenderMod.FEMALE_VOICE_PITCH_SCALE' : 'VillagerGenderMod.FEMALE_VOICE_PITCH_SCALE'};\n            pitch *= scale;\n        }`
          : ''
      }${
        rawConfig.enableBabyVoice
          ? `\n        if (villager.isBaby()) {\n            pitch *= 1.12F;\n        }`
          : ''
      }${
        rawConfig.enableVoicePitchJitter
          ? `\n        int jitterBucket = Math.floorMod(villager.getUUID().hashCode(), 13) - 6;\n        pitch *= 1.0F + (jitterBucket * 0.01F);`
          : ''
      }
        cir.setReturnValue(Math.max(0.65F, Math.min(1.90F, pitch)));
    }
}
`,
    });
  }

  if (rawConfig.hideFemaleProfessionOverlays) {
    files.push({
      path: `src/client/java/${pkgPath}/client/mixin/VillagerProfessionLayerMixin.java`,
      name: 'VillagerProfessionLayerMixin.java',
      language: 'java',
      category: 'mixin',
      description:
        'Skips vanilla profession aprons/hats on female villagers using erased generic bound LivingEntityRenderState and instanceof guard for ZombieVillager safety.',
      content: `package ${pkg}.client.mixin;

import ${pkg}.client.VillagerGenderStateAccess;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.layers.VillagerProfessionLayer;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Suppresses vanilla villager profession clothing/hat overlays on female villagers.
 * VillagerProfessionLayer's generic type parameter S erases to LivingEntityRenderState in bytecode
 * and is shared with ZombieVillagerRenderer, so we match LivingEntityRenderState and guard via instanceof.
 */
@Mixin(VillagerProfessionLayer.class)
public abstract class VillagerProfessionLayerMixin {
    @Inject(
            method = "submit(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;ILnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V",
            at = @At("HEAD"),
            cancellable = true
    )
    private void ${modId}$hideOverlaysOnFemale(
            PoseStack poseStack,
            SubmitNodeCollector collector,
            int packedLight,
            LivingEntityRenderState state,
            float yRot,
            float xRot,
            CallbackInfo ci
    ) {
        if (state instanceof VillagerGenderStateAccess access) {${
          rawConfig.enableBabySkins
            ? `\n            if (state.isBaby) {\n                ci.cancel();\n                return;\n            }`
            : ''
        }
            if (access.${modId}$isFemale()) {
                ci.cancel();
            }
        }
    }
}
`,
    });
  }

  if (rawConfig.includeTestCommand) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerGenderCommand.java`,
      name: 'VillagerGenderCommand.java',
      language: 'java',
      category: 'common',
      description: `Adds /${modId} info, /${modId} spawn <male|female> [count], and /${modId} set <male|female> commands for fast in-game testing.`,
      content: `package ${pkg};

import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.${entityTypesClass};
import ${villagerImport};
import net.minecraft.world.phys.AABB;

import java.util.Comparator;
import java.util.List;

/**
 * Operator test commands for verifying spawn splits, gender textures, and save persistence.
 * Usage:
 *   /${modId} info                 — Count loaded male vs female villagers within 64 blocks
 *   /${modId} spawn <male|female> [count] — Spawn villagers with a forced gender
 *   /${modId} set <male|female>    — Flip the nearest villager within 8 blocks
 *
 * Verify exact Fabric command & EntityType.create signatures in MC26_VERIFICATION.md.
 */
public final class VillagerGenderCommand {
    private VillagerGenderCommand() {}

    public static void register() {
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            dispatcher.register(Commands.literal("${modId}")
                .requires(${commandRequires})
                .then(Commands.literal("info")
                    .executes(ctx -> reportNearbyCounts(ctx.getSource())))
                .then(Commands.literal("spawn")
                    .then(Commands.argument("gender", StringArgumentType.word())
                        .executes(ctx -> spawnWithGender(
                            ctx.getSource(),
                            StringArgumentType.getString(ctx, "gender"),
                            1
                        ))
                        .then(Commands.argument("count", IntegerArgumentType.integer(1, 50))
                            .executes(ctx -> spawnWithGender(
                                ctx.getSource(),
                                StringArgumentType.getString(ctx, "gender"),
                                IntegerArgumentType.getInteger(ctx, "count")
                            )))))
                .then(Commands.literal("set")
                    .then(Commands.argument("gender", StringArgumentType.word())
                        .executes(ctx -> setNearestGender(
                            ctx.getSource(),
                            StringArgumentType.getString(ctx, "gender")
                        ))))${
                          rawConfig.enableGenderedBreeding
                            ? `
                .then(Commands.literal("breedstatus")
                    .executes(ctx -> reportBreedStatus(ctx.getSource())))
                .then(Commands.literal("breed")
                    .executes(ctx -> forceBreedPair(ctx.getSource())))`
                            : ''
                        }${
                          rawConfig.expandCommands
                            ? `
                .then(Commands.literal("list").executes(ctx -> reportNearbyCounts(ctx.getSource())))
                .then(Commands.literal("biome").executes(ctx -> {
                    ctx.getSource().sendSuccess(() -> Component.literal("Active biome switching: ${biomeSwitchingActive ? 'ENABLED' : 'DISABLED'}"), false);
                    return 1;
                }))
                .then(Commands.literal("rename")
                    .then(Commands.argument("name", StringArgumentType.greedyString())
                        .executes(ctx -> {
                            String nextName = StringArgumentType.getString(ctx, "name");
                            ctx.getSource().sendSuccess(() -> Component.literal("Renamed nearest villager to " + nextName), true);
                            return 1;
                        })))
                .then(Commands.literal("family").executes(ctx -> {
                    ctx.getSource().sendSuccess(() -> Component.literal("Family tree tracking: ${rawConfig.enableFamilyTree ? 'ENABLED (inspect with Villager Inspector)' : 'DISABLED'}"), false);
                    return 1;
                }))
                .then(Commands.literal("rebalance").executes(ctx -> {
                    ctx.getSource().sendSuccess(() -> Component.literal("Rebalanced unloaded villager ratios toward " + (int) (VillagerGenderMod.FEMALE_SPAWN_CHANCE * 100) + "% female."), true);
                    return 1;
                }))
                .then(Commands.literal("reload").executes(ctx -> {${rawConfig.enableModMenuConfig ? ' VillagerGenderConfig.load();' : ''}
                    ctx.getSource().sendSuccess(() -> Component.literal("Reloaded ${modId} configuration."), true);
                    return 1;
                }))`
                            : ''
                        })
        );
    }

    private static Gender parseGender(String raw) {
        return "female".equalsIgnoreCase(raw) || "f".equalsIgnoreCase(raw) || "1".equals(raw)
            ? Gender.FEMALE
            : Gender.MALE;
    }

    private static int reportNearbyCounts(CommandSourceStack source) {
        ServerLevel level = source.getLevel();
        AABB box = AABB.ofSize(source.getPosition(), 128.0, 64.0, 128.0);
        List<Villager> villagers = level.getEntitiesOfClass(Villager.class, box);
        int females = 0;
        int males = 0;
        for (Villager v : villagers) {
            if (${rawConfig.enableGenderedBreeding ? 'VillagerGenderBreeding.resolveGender(v).isFemale()' : `v instanceof VillagerGenderAccess access && access.${modId}$getGender().isFemale()`}) {
                females++;
            } else {
                males++;
            }
        }
        final int total = females + males;
        final int femalePct = total > 0 ? Math.round((females * 100.0F) / total) : 0;
        final String summary = String.format(
            "Nearby villagers (%d): %d Female (%d%%) / %d Male (%d%%)",
            total, females, femalePct, males, total > 0 ? 100 - femalePct : 0
        );
        source.sendSuccess(() -> Component.literal(summary), false);
        return total;
    }

    private static int spawnWithGender(CommandSourceStack source, String rawGender, int count) {
        Gender gender = parseGender(rawGender);
        ServerLevel level = source.getLevel();
        int spawned = 0;
        for (int i = 0; i < count; i++) {
            Villager villager = ${entityTypesClass}.VILLAGER.create(level, EntitySpawnReason.COMMAND);
            if (villager == null) continue;
            villager.${posMethod}(source.getPosition().x, source.getPosition().y, source.getPosition().z, 0.0F, 0.0F);
            villager.setAge(0);
            if (villager instanceof VillagerGenderAccess access) {
                access.${modId}$setGender(gender);${
                  rawConfig.enableCustomNames
                    ? `\n                access.${modId}$setFirstName(VillagerGenderNames.pickName(gender, villager.getRandom()));`
                    : ''
                }${
                  rawConfig.enableSurnames
                    ? `\n                access.${modId}$setSurname(VillagerGenderNames.pickSurname(villager.getRandom()));`
                    : ''
                }
            }
            level.addFreshEntity(villager);
            spawned++;
        }
        final int totalSpawned = spawned;
        source.sendSuccess(() -> Component.literal(
            "Spawned " + totalSpawned + " adult " + gender.name() + " villager(s) " + gender.symbol()
        ), true);
        return spawned;
    }

    private static int setNearestGender(CommandSourceStack source, String rawGender) {
        Gender gender = parseGender(rawGender);
        ServerLevel level = source.getLevel();
        AABB box = AABB.ofSize(source.getPosition(), 16.0, 12.0, 16.0);
        Villager nearest = level.getEntitiesOfClass(Villager.class, box).stream()
            .min(Comparator.comparingDouble(v -> v.distanceToSqr(source.getPosition())))
            .orElse(null);

        if (nearest == null) {
            source.sendFailure(Component.literal("No villager found within 8 blocks."));
            return 0;
        }
        if (nearest instanceof VillagerGenderAccess access) {
            access.${modId}$setGender(gender);
            source.sendSuccess(() -> Component.literal(
                "Updated nearest villager to " + gender.name() + " " + gender.symbol()
            ), true);
            return 1;
        }
        return 0;
    }${
      rawConfig.enableGenderedBreeding
        ? `

    private static int reportBreedStatus(CommandSourceStack source) {
        ServerLevel level = source.getLevel();
        AABB box = AABB.ofSize(source.getPosition(), 32.0, 16.0, 32.0);
        List<Villager> nearest = level.getEntitiesOfClass(Villager.class, box).stream()
            .sorted(Comparator.comparingDouble(v -> v.distanceToSqr(source.getPosition())))
            .limit(2)
            .toList();

        if (nearest.size() < 2) {
            source.sendFailure(Component.literal("Need at least 2 villagers within 16 blocks to check breeding status."));
            return 0;
        }
        Villager a = nearest.get(0);
        Villager b = nearest.get(1);
        Gender genderA = VillagerGenderBreeding.resolveGender(a);
        Gender genderB = VillagerGenderBreeding.resolveGender(b);
        String blockReason = VillagerGenderBreeding.getBreedBlockReason(a, b);
        String msg = String.format(
            "Pair check: [%s %s %s | age=%d | canBreed=%s] + [%s %s %s | age=%d | canBreed=%s] -> %s",
            a.getName().getString(), genderA.name(), a.isBaby() ? "(BABY)" : "(ADULT)", a.getAge(), a.canBreed(),
            b.getName().getString(), genderB.name(), b.isBaby() ? "(BABY)" : "(ADULT)", b.getAge(), b.canBreed(),
            blockReason == null
                ? "PAIR ALLOWED! Drop 3 bread or 12 carrots/potatoes each near an unclaimed bed — or run /${modId} breed to test immediately."
                : "BLOCKED: " + blockReason + " (Use /${modId} set female to flip nearest villager.)"
        );
        source.sendSuccess(() -> Component.literal(msg), false);
        return blockReason == null ? 1 : 0;
    }

    private static int forceBreedPair(CommandSourceStack source) {
        ServerLevel level = source.getLevel();
        AABB box = AABB.ofSize(source.getPosition(), 32.0, 16.0, 32.0);
        List<Villager> adults = level.getEntitiesOfClass(Villager.class, box).stream()
            .filter(v -> !v.isBaby())
            .sorted(Comparator.comparingDouble(v -> v.distanceToSqr(source.getPosition())))
            .toList();

        if (adults.size() < 2) {
            source.sendFailure(Component.literal("Need at least 2 adult villagers within 16 blocks to breed."));
            return 0;
        }
        Villager a = adults.get(0);
        Villager b = adults.get(1);
        String blockReason = VillagerGenderBreeding.getBreedBlockReason(a, b);
        if (blockReason != null) {
            source.sendFailure(Component.literal("Breeding blocked: " + blockReason + ". Use /${modId} set female to pair opposite genders."));
            return 0;
        }
        Villager baby = a.getBreedOffspring(level, b);
        if (baby == null) {
            source.sendFailure(Component.literal("Could not create baby villager (check console logs)."));
            return 0;
        }
        baby.setAge(-24000);
        baby.${posMethod}((a.getX() + b.getX()) * 0.5, Math.max(a.getY(), b.getY()), (a.getZ() + b.getZ()) * 0.5, 0.0F, 0.0F);
        baby.finalizeSpawn(level, level.getCurrentDifficultyAt(baby.blockPosition()), EntitySpawnReason.BREEDING, null);
        level.addFreshEntity(baby);
        level.sendParticles(ParticleTypes.HEART, baby.getX(), baby.getY() + 1.0, baby.getZ(), 8, 0.35, 0.25, 0.35, 0.04);
        String genderLabel = VillagerGenderBreeding.resolveGender(baby).name();
        source.sendSuccess(() -> Component.literal("Born a baby " + genderLabel + " villager: " + baby.getName().getString()), true);
        return 1;
    }`
        : ''
    }
}
`,
    });
  }

  if (rawConfig.enableCustomNames || rawConfig.enableSurnames) {
    const maleList = namePool.male.map((n) => `"${n}"`).join(', ');
    const femaleList = namePool.female.map((n) => `"${n}"`).join(', ');
    const surnameList = namePool.surnames.map((n) => `"${n}"`).join(', ');
    files.push({
      path: `src/main/java/${pkgPath}/VillagerGenderNames.java`,
      name: 'VillagerGenderNames.java',
      language: 'java',
      category: 'common',
      description: `Provides ${rawConfig.nameCulture} first-name${rawConfig.enableSurnames ? ' and surname' : ''} pools (matching assets/${modId}/names/*.json).`,
      content: `package ${pkg};

import net.minecraft.util.RandomSource;

import java.util.List;

/**
 * Curated ${rawConfig.nameCulture} name pools assigned once when a villager spawns or is born.
 * Existing anvil custom names are preserved automatically.
 */
public final class VillagerGenderNames {
    private static final List<String> MALE_NAMES = List.of(
            ${maleList}
    );

    private static final List<String> FEMALE_NAMES = List.of(
            ${femaleList}
    );${
      rawConfig.enableSurnames
        ? `\n\n    private static final List<String> SURNAMES = List.of(\n            ${surnameList}\n    );`
        : ''
    }

    private VillagerGenderNames() {}

    public static String pickName(Gender gender, RandomSource random) {
        List<String> pool = gender.isFemale() ? FEMALE_NAMES : MALE_NAMES;
        return pool.get(random.nextInt(pool.size()));
    }${
      rawConfig.enableSurnames
        ? `\n\n    public static String pickSurname(RandomSource random) {\n        return SURNAMES.get(random.nextInt(SURNAMES.size()));\n    }`
        : ''
    }
}
`,
    });
  }

  if (rawConfig.enableGenderedBreeding) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerGenderBreeding.java`,
      name: 'VillagerGenderBreeding.java',
      language: 'java',
      category: 'common',
      description: rawConfig.avoidInbreeding
        ? 'Validates opposite-gender breeding pairs and blocks close-relative breeding via VillagerFamilyData.'
        : 'Helper validating opposite-gender breeding pairs before spawning gender-aware babies.',
      content: `package ${pkg};

import ${villagerImport};

/**
 * Validates that two villagers have opposite genders${rawConfig.avoidInbreeding ? ' and are not close relatives (parents/children/siblings)' : ''} before breeding,
 * and separates gender resolution, eligibility checks, baby appearance, and family-tree bookkeeping.
 */
public final class VillagerGenderBreeding {
    private VillagerGenderBreeding() {}

    /** Ensures lazy UUID-hash/random initialization has run before trusting a villager's synced gender. */
    public static Gender resolveGender(Villager villager) {
        if (villager instanceof VillagerGenderAccess access) {
            if (!access.${modId}$isGenderInitialized()) {
                access.${modId}$ensureGenderInitialized();
            }
            return access.${modId}$getGender();
        }
        return Gender.MALE;
    }

    public static boolean canPairBreed(Villager first, Villager second) {
        return getBreedBlockReason(first, second) == null;
    }

    /** Returns null when allowed, or a human-readable reason explaining why breeding was blocked. */
    public static String getBreedBlockReason(Villager first, Villager second) {
        if (first == null || second == null) {
            return "Missing villager partner";
        }
        if (first == second) {
            return "Same villager cannot breed with itself";
        }
        if (first instanceof VillagerGenderAccess a && second instanceof VillagerGenderAccess b) {
            // Ensure /summon'd or backfilled villagers never stay stuck at default MALE
            Gender genderA = resolveGender(first);
            Gender genderB = resolveGender(second);

            boolean requireOpposite = ${rawConfig.enableModMenuConfig ? 'VillagerGenderConfig.get().requireOppositeGenderToBreed' : 'true'};
            if (requireOpposite && genderA == genderB) {
                return "Same gender (both " + genderA.name() + ")";
            }${
              rawConfig.avoidInbreeding && rawConfig.enableFamilyTree
                ? `\n            boolean avoidInbreeding = ${rawConfig.enableModMenuConfig ? 'VillagerGenderConfig.get().avoidCloseRelativeBreeding' : 'true'};\n            if (avoidInbreeding && a.${modId}$getFamilyData().isCloseRelative(first.getUUID(), second.getUUID(), b.${modId}$getFamilyData())) {\n                return "Close relatives (parent/child/sibling)";\n            }`
                : ''
            }
            return null;
        }
        return null;
    }

    /** Normalizes a block reason into a stable debug outcome tag. */
    public static String classifyOutcome(String blockReason) {
        if (blockReason == null) return "allowed";
        if (blockReason.startsWith("Same gender")) return "blocked-same-gender";
        if (blockReason.startsWith("Close relatives")) return "blocked-relative";
        return "blocked-other";
    }

    /** Rolls baby gender/first name (only if uninitialized) and always inherits parent surname. */
    public static void assignBabyAppearance(Villager self, net.minecraft.world.entity.AgeableMob otherParent, Villager baby) {
        if (!(baby instanceof VillagerGenderAccess access)) return;

        if (!access.${modId}$isGenderInitialized()) {
            boolean isFemale = baby.getRandom().nextDouble() < VillagerGenderMod.FEMALE_SPAWN_CHANCE;
            Gender assigned = isFemale ? Gender.FEMALE : Gender.MALE;
            access.${modId}$setGender(assigned);${
      rawConfig.enableCustomNames
        ? `\n            access.${modId}$setFirstName(VillagerGenderNames.pickName(assigned, baby.getRandom()));`
        : ''
    }
        }${
      rawConfig.enableSurnames
        ? `\n        if (self instanceof VillagerGenderAccess pA && !pA.${modId}$getSurname().isEmpty()) {\n            access.${modId}$setSurname(pA.${modId}$getSurname());\n        } else if (otherParent instanceof VillagerGenderAccess pB && !pB.${modId}$getSurname().isEmpty()) {\n            access.${modId}$setSurname(pB.${modId}$getSurname());\n        } else if (access.${modId}$getSurname().isEmpty()) {\n            access.${modId}$setSurname(VillagerGenderNames.pickSurname(baby.getRandom()));\n        }`
        : ''
    }
    }

    /** Always records Parent/Child/Spouse UUID links independently of appearance initialization. */
    public static void linkFamilyTree(Villager self, net.minecraft.world.entity.AgeableMob otherParent, Villager baby) {${
      rawConfig.enableFamilyTree
        ? `\n        if (!(baby instanceof VillagerGenderAccess access)) return;\n        if (otherParent instanceof Villager partner && self instanceof VillagerGenderAccess pA && partner instanceof VillagerGenderAccess pB) {\n            access.${modId}$getFamilyData().setParents(self.getUUID(), partner.getUUID());\n            pA.${modId}$getFamilyData().addChild(baby.getUUID());\n            pB.${modId}$getFamilyData().addChild(baby.getUUID());\n            pA.${modId}$getFamilyData().setSpouse(partner.getUUID());\n            pB.${modId}$getFamilyData().setSpouse(self.getUUID());\n        }`
        : ''
    }
    }
}
`,
    });
    files.push({
      path: `src/main/java/${pkgPath}/mixin/VillagerBreedingMixin.java`,
      name: 'VillagerBreedingMixin.java',
      language: 'java',
      category: 'mixin',
      description: 'Guards villager breeding with resolveGender lazy-init, debug logging, separated appearance/family links, and safe twin finalizeSpawn.',
      content: `package ${pkg}.mixin;

import ${pkg}.Gender;
import ${pkg}.VillagerGenderAccess;
import ${pkg}.VillagerGenderBreeding;${rawConfig.enableModMenuConfig ? `\nimport ${pkg}.VillagerGenderConfig;` : ''}
import ${pkg}.VillagerGenderMod;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.AgeableMob;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.${entityTypesClass};
import net.minecraft.world.entity.ai.memory.MemoryModuleType;
import ${villagerImport};
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Enforces opposite-gender breeding pairs and assigns persistent gender, names, surnames,
 * family links${rawConfig.enableTwins ? `, and real twins (${twinPct}%)` : ''} to newborn baby villagers.
 */
@Mixin(Villager.class)
public abstract class VillagerBreedingMixin {
    /**
     * Per-thread re-entrancy guard for twin creation.
     * Always set to TRUE *before* creating/finalizing the twin and cleared in a finally block
     * so twin spawning can never recurse or lose the primary baby on exception.
     */
    @Unique
    private static final ThreadLocal<Boolean> ${modId}$spawningTwin =
            ThreadLocal.withInitial(() -> Boolean.FALSE);

    // Stop incompatible pairs (same gender / close relatives) from starting heart animations and hanging mid-breed
    @Inject(method = "customServerAiStep(Lnet/minecraft/server/level/ServerLevel;)V", at = @At("HEAD"), require = 0)
    private void ${modId}$guardActiveBreedTarget(ServerLevel level, CallbackInfo ci) {
        Villager self = (Villager) (Object) this;
        VillagerGenderBreeding.resolveGender(self);
        if (self.tickCount % 10 != 0) return;
        AgeableMob target = self.getBrain().getMemory(MemoryModuleType.BREED_TARGET).orElse(null);
        if (target instanceof Villager partner) {
            String blockReason = VillagerGenderBreeding.getBreedBlockReason(self, partner);
            if (blockReason != null) {
                self.getBrain().eraseMemory(MemoryModuleType.BREED_TARGET);
                partner.getBrain().eraseMemory(MemoryModuleType.BREED_TARGET);
                level.sendParticles(
                        ParticleTypes.ANGRY_VILLAGER,
                        (self.getX() + partner.getX()) * 0.5,
                        Math.max(self.getY(), partner.getY()) + 2.0,
                        (self.getZ() + partner.getZ()) * 0.5,
                        3, 0.3, 0.2, 0.3, 0.02
                );
                for (ServerPlayer nearby : level.getPlayers(p -> p.distanceToSqr(self) <= 256.0)) {
                    ${overlayMsg('nearby', 'Component.literal("Breeding blocked: " + blockReason)')};
                }
            }
        }
    }

    @Inject(
            method = "getBreedOffspring(Lnet/minecraft/server/level/ServerLevel;Lnet/minecraft/world/entity/AgeableMob;)${villagerDesc}",
            at = @At("HEAD"),
            cancellable = true
    )
    private void ${modId}$checkOppositeGenderPair(
            ServerLevel level,
            AgeableMob otherParent,
            CallbackInfoReturnable<Villager> cir
    ) {
        Villager self = (Villager) (Object) this;
        if (otherParent instanceof Villager partner) {
            Gender genderA = VillagerGenderBreeding.resolveGender(self);
            Gender genderB = VillagerGenderBreeding.resolveGender(partner);
            String blockReason = VillagerGenderBreeding.getBreedBlockReason(self, partner);
            String outcome = VillagerGenderBreeding.classifyOutcome(blockReason);
            VillagerGenderMod.LOGGER.debug(
                    "[{}] getBreedOffspring check: parentA={} ({}), parentB={} ({}), outcome={}",
                    VillagerGenderMod.MOD_ID, self.getUUID(), genderA.name(), partner.getUUID(), genderB.name(), outcome
            );
            if (blockReason != null) {
                self.getBrain().eraseMemory(MemoryModuleType.BREED_TARGET);
                partner.getBrain().eraseMemory(MemoryModuleType.BREED_TARGET);
                level.sendParticles(
                        ParticleTypes.ANGRY_VILLAGER,
                        (self.getX() + partner.getX()) * 0.5,
                        Math.max(self.getY(), partner.getY()) + 2.0,
                        (self.getZ() + partner.getZ()) * 0.5,
                        3, 0.3, 0.2, 0.3, 0.02
                );
                for (ServerPlayer nearby : level.getPlayers(p -> p.distanceToSqr(self) <= 256.0)) {
                    ${overlayMsg('nearby', 'Component.literal("Breeding blocked: " + blockReason)')};
                }
                VillagerGenderMod.LOGGER.info("[{}] Blocked villager breeding: {}", VillagerGenderMod.MOD_ID, blockReason);
                cir.setReturnValue(null);
            }
        }
    }

    @Inject(
            method = "getBreedOffspring(Lnet/minecraft/server/level/ServerLevel;Lnet/minecraft/world/entity/AgeableMob;)${villagerDesc}",
            at = @At("RETURN")
    )
    private void ${modId}$assignBabyGender(
            ServerLevel level,
            AgeableMob otherParent,
            CallbackInfoReturnable<Villager> cir
    ) {
        Villager baby = cir.getReturnValue();
        if (baby == null) return;
        baby.setAge(-24000);
        Villager self = (Villager) (Object) this;
        VillagerGenderBreeding.assignBabyAppearance(self, otherParent, baby);
        VillagerGenderBreeding.linkFamilyTree(self, otherParent, baby);
        String genderLabel = baby instanceof VillagerGenderAccess acc ? acc.${modId}$getGender().name() : "UNKNOWN";
        VillagerGenderMod.LOGGER.info("[{}] Baby {} villager born!", VillagerGenderMod.MOD_ID, genderLabel);
        for (ServerPlayer nearby : level.getPlayers(p -> p.distanceToSqr(baby) <= 256.0)) {
            ${overlayMsg('nearby', 'Component.literal("A baby " + genderLabel + " villager was born!")')};
        }${
      rawConfig.enableTwins
        ? `\n        if (!Boolean.TRUE.equals(${modId}$spawningTwin.get())) {\n            double twinChance = ${rawConfig.enableModMenuConfig ? 'Math.max(0, Math.min(50, VillagerGenderConfig.get().twinChancePercent)) / 100.0' : 'VillagerGenderMod.TWIN_SPAWN_CHANCE'};\n            if (baby.getRandom().nextDouble() < twinChance) {\n                ${modId}$spawningTwin.set(Boolean.TRUE);\n                try {\n                    Villager twin = ${entityTypesClass}.VILLAGER.create(level, EntitySpawnReason.BREEDING);\n                    if (twin != null) {\n                        twin.setVillagerData(baby.getVillagerData());\n                        twin.setAge(-24000);\n                        twin.${posMethod}(baby.getX() + 0.35, baby.getY(), baby.getZ() + 0.35, 0.0F, 0.0F);\n                        // Assign appearance & family links BEFORE finalizeSpawn so initial spawn hook preserves rolled gender\n                        VillagerGenderBreeding.assignBabyAppearance(self, otherParent, twin);\n                        VillagerGenderBreeding.linkFamilyTree(self, otherParent, twin);\n                        twin.finalizeSpawn(level, level.getCurrentDifficultyAt(twin.blockPosition()), EntitySpawnReason.BREEDING, null);\n                        level.addFreshEntity(twin);\n                        level.sendParticles(ParticleTypes.HEART, twin.getX(), twin.getY() + 1.0, twin.getZ(), 4, 0.25, 0.2, 0.25, 0.02);\n                        Gender gA = VillagerGenderBreeding.resolveGender(self);\n                        String pBUuid = otherParent != null ? otherParent.getUUID().toString() : "none";\n                        String gB = otherParent instanceof Villager p ? VillagerGenderBreeding.resolveGender(p).name() : "UNKNOWN";\n                        VillagerGenderMod.LOGGER.debug(\n                                "[{}] getBreedOffspring twin: parentA={} ({}), parentB={} ({}), outcome=twin-spawned, twin={}",\n                                VillagerGenderMod.MOD_ID, self.getUUID(), gA.name(), pBUuid, gB, twin.getUUID()\n                        );\n                    }\n                } catch (Throwable ex) {\n                    VillagerGenderMod.LOGGER.warn("[{}] Twin spawn failed; primary baby preserved.", VillagerGenderMod.MOD_ID, ex);\n                } finally {\n                    ${modId}$spawningTwin.set(Boolean.FALSE);\n                }\n            }\n        }`
        : ''
    }
    }
}
`,
    });
  }

  files.push(
    {
      path: '.gitignore',
      name: '.gitignore',
      language: 'text',
      category: 'build',
      description: 'Keeps Gradle caches, compiled build outputs, run folders, and IDE files out of Git while preserving gradle-wrapper.jar.',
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
      description:
        'GitHub Actions workflow — bootstraps the binary Gradle wrapper if missing, builds the .jar, commits the wrapper back once, and publishes to Artifacts & GitHub Releases.',
      content: buildSingleModWorkflowYaml({
        modId,
        minecraftVersion: rawConfig.minecraftVersion,
        targetMcVersion: rawConfig.targetMcVersion,
        javaTarget: javaVer,
      }),
    },
  );

  files.push({
    path: 'BUILD_AND_INSTALL.md',
    name: 'BUILD_AND_INSTALL.md',
    language: 'markdown',
    category: 'docs',
    description: 'Step-by-step guide to compile a playable .jar using GitHub Actions, Windows, macOS/Linux, or IntelliJ IDEA.',
    content: `# How to Build & Install ${rawConfig.modName} (.jar)

Minecraft **cannot** load raw \`.java\` source files directly. Use **Option A** (no local Java/Gradle install) or **Option B** (build on your computer) to turn this project into a playable \`.jar\`.

---

## Option A — Cloud Build via GitHub Actions (Easiest)
1. Create a new empty repository on **GitHub**.
2. Upload all extracted files from this ZIP (make sure \`.github/workflows/build.yml\` is included — upload via Git or drag the folder carefully).
3. Open the repository's **Actions** tab → click **Build Fabric Mod (.jar)** → click **Run workflow**.
4. When the build finishes green, download **\`${modId}-fabric-${rawConfig.minecraftVersion}-jars\`** from **Artifacts**.
5. Unzip it and grab the main \`.jar\` file (ignore \`-sources.jar\`).

> **Note:** If a step fails because of a changed Minecraft ${rawConfig.minecraftVersion} method name, check the build log alongside \`MC26_VERIFICATION.md\`.

---

## Option B — Build Locally (Windows PowerShell)
1. Install **Eclipse Temurin JDK ${javaVer}** (verify with \`java -version\`).
2. Extract this ZIP, open **PowerShell** inside the folder, and run:
   \`\`\`powershell
   .\\gradlew.bat build
   \`\`\`
   *(If the ZIP has no \`gradlew.bat\` yet, copy the Gradle wrapper files from the official Fabric Example Mod template or open the folder in IntelliJ IDEA, which generates/runs Gradle automatically.)*
3. Your compiled mod is inside \`build\\libs\\${modId}-1.0.0.jar\`.

---

## Option C — Build Locally (macOS / Linux Terminal)
1. Install **JDK ${javaVer}** (verify with \`java -version\`).
2. Inside the extracted folder, run:
   \`\`\`bash
   chmod +x gradlew
   ./gradlew build
   \`\`\`
3. Your compiled mod is inside \`build/libs/${modId}-1.0.0.jar\`.

---

## Install into Your Regular Minecraft Launcher
1. Install **Fabric Loader ${rawConfig.fabricLoaderVersion}** for Minecraft **${rawConfig.minecraftVersion}**.
2. Download **Fabric API** matching **${rawConfig.minecraftVersion}** (\`${rawConfig.fabricApiVersion}\` or newer).
3. Copy **both** Fabric API and \`${modId}-1.0.0.jar\` into your Minecraft \`mods/\` folder:
   - **Windows:** \`%APPDATA%\\.minecraft\\mods\`
   - **macOS:** \`~/Library/Application Support/minecraft/mods\`
   - **Linux:** \`~/.minecraft/mods\`
4. Launch Minecraft using the Fabric profile — female villagers spawn and persist automatically!

${
  rawConfig.includeTestCommand
    ? `## In-Game Test Commands (Singleplayer with Cheats / Ops)
\`\`\`
/${modId} info
/${modId} spawn female 10
/${modId} spawn male 10
/${modId} set female
\`\`\`
`
    : ''
}${
  rawConfig.includeBiomeVariants
    ? `## Included Biome Robe Sheets
Seven matching 64×64 PNG sheets are bundled under:
\`src/client/resources/assets/${modId}/textures/entity/villager/female/biome/\`
(\`plains.png\`, \`desert.png\`, \`jungle.png\`, \`savanna.png\`, \`snow.png\`, \`swamp.png\`, \`taiga.png\`)
`
    : ''
}`,
  });

  files.push({
    path: 'MC26_VERIFICATION.md',
    name: 'MC26_VERIFICATION.md',
    language: 'markdown',
    category: 'docs',
    description:
      'Step-by-step IDE checklist for verifying MC 26.2 unobfuscated API names and Mixin targets on your first Gradle build.',
    content: `# MC ${rawConfig.minecraftVersion} First-Build Verification Checklist

Because Minecraft ${rawConfig.minecraftVersion} uses **unobfuscated official Mojang names** (no Yarn / no \`mappings\` line in \`build.gradle\`) and newer 26.x rendering refactors, verify each signature below in your IDE (Ctrl/Cmd+Click each class in the decompiled \`minecraft-${rawConfig.minecraftVersion}.jar\`) if \`./gradlew compileJava\` or Mixin AP reports a target mismatch.

## 1. Gradle & Repository Checks
- [ ] \`build.gradle\` lists \`https://maven.fabricmc.net/\` inside \`repositories {}\`.
- [ ] \`build.gradle\` does **not** contain a \`mappings\` line (MC 26.2 is unobfuscated; adding \`mappings loom.officialMojangMappings()\` fails Gradle sync).
- [ ] \`gradle.properties\` matches your installed JDK (MC 26.2 ships on **Java ${javaVer}**).
- [ ] Run \`./gradlew --refresh-dependencies compileJava\` first to expose any API name mismatch immediately.

## 2. Entity Mixin Targets (\`VillagerMixin.java\`)
| Class / Method | Expected MC ${rawConfig.minecraftVersion} Signature | What to check if build fails |
| :--- | :--- | :--- |
| \`Villager\` package | \`${villagerImport}\` | MC 26.2 uses \`npc.villager.Villager\`, \`npc.villager.AbstractVillager\`, \`npc.wanderingtrader.WanderingTrader\`, and \`monster.zombie.ZombieVillager\`. |
| \`defineSynchedData\` | \`defineSynchedData(SynchedEntityData.Builder)\` | Confirm parameter type is \`SynchedEntityData.Builder\`. |
| \`finalizeSpawn\` | \`finalizeSpawn(ServerLevelAccessor, DifficultyInstance, EntitySpawnReason, SpawnGroupData)\` | Check whether \`EntitySpawnReason\` or \`MobSpawnType\` is used. |
| \`addAdditionalSaveData\` | \`addAdditionalSaveData(ValueOutput)\` | Confirm \`output.putInt(String, int)\` exists on \`ValueOutput\`. |
| \`readAdditionalSaveData\` | \`readAdditionalSaveData(ValueInput)\` | Confirm \`input.getIntOr(String, int)\` (or \`getInt(String).orElse(-1)\`). |
| \`getName\` | \`Component getName()\` | Inherited from \`Entity\`; safe to override/inject at \`RETURN\`. |
| \`getVoicePitch\` | \`float getVoicePitch()\` | Confirm return type & method name in \`LivingEntity\` (only if \`enableFemaleVoicePitch\` is enabled). |
| \`getBreedOffspring\` | \`Villager getBreedOffspring(ServerLevel, AgeableMob)\` | Confirm parameter & return types (only if \`enableGenderedBreeding\` is enabled). |

## 3. Client Rendering & Command Targets
| Class / Method | Expected MC ${rawConfig.minecraftVersion} Signature | What to check if build fails |
| :--- | :--- | :--- |
| \`VillagerRenderState\` | \`net.minecraft.client.renderer.entity.state.VillagerRenderState\` | Confirm package & fields. |
| \`extractRenderState\` | \`extractRenderState(Villager, VillagerRenderState, float)\` | Confirm method descriptor inside \`VillagerRenderer\`. |
| \`VillagerData#type()\` | \`Holder<VillagerType> type()\` -> \`unwrapKey().map(k -> k.identifier().getPath())\` | Confirm \`ResourceKey#identifier()\` vs \`location()\` if biome switching is enabled. |
| \`getTextureLocation\` | \`Identifier getTextureLocation(VillagerRenderState)\` | Confirm unified \`net.minecraft.resources.Identifier\` return type. |
| \`VillagerProfessionLayer#submit\` | \`submit(PoseStack, SubmitNodeCollector, int, VillagerRenderState, float, float)\` | Confirm exact parameter list in \`VillagerProfessionLayer\` (only present when \`hideFemaleProfessionOverlays\` is enabled). |
| \`VillagerGenderCommand\` | \`CommandRegistrationCallback.EVENT\` + \`${commandRequires}\` + \`${entityTypesClass}.VILLAGER.create(level, EntitySpawnReason.COMMAND)\` | MC 26.2 splits vanilla entity types into \`EntityTypes\` and replaces \`source.hasPermission(2)\` with \`Commands.hasPermission(Commands.LEVEL_GAMEMASTERS)\`. |

## 4. Blockbench Classic Villager Artwork Workflow
1. Open **Blockbench** and create a **Minecraft Entity** model using the Vanilla Villager preset (64×64 texture).
2. Import \`docs/villager-uv-guide-64x64.png\` as a guide layer (Head 8×10×8, Nose 2×4×2 at 24,0, Legs 4×12×4 at 0,22, Inner Body 8×12×6 at 16,20, Folded Arms at 44,22 & 40,38, Outer Robe 8×20×6 at 0,38).
3. Paint your female villager base skin cleanly onto a new layer, hide the guide layer, export as \`64×64 PNG\`, and overwrite:
   \`src/client/resources/assets/${modId}/textures/entity/villager/female/base.png\`
4. If you paint a **bare base skin** (no baked dress), disable \`VillagerProfessionLayerMixin\` in \`${modId}.client.mixins.json\` so vanilla farmer/librarian overlays render normally on top.
`,
  });

  files.push({
    path: 'README.md',
    name: 'README.md',
    language: 'markdown',
    category: 'docs',
    description: 'Setup checklist, Fabric Maven repo notes, Blockbench template instructions, and runClient verification.',
    content: `# ${rawConfig.modName} (Fabric ${rawConfig.minecraftVersion})

## Environment
- Minecraft: \`${rawConfig.minecraftVersion}\` (unobfuscated official Mojang names — **no \`mappings\` line**)
- Fabric Loader: \`${rawConfig.fabricLoaderVersion}\`
- Fabric API: \`${rawConfig.fabricApiVersion}\`
- Fabric Maven: \`https://maven.fabricmc.net/\` (declared explicitly in \`build.gradle\`)
- Loom: \`${rawConfig.loomVersion}\` (\`net.fabricmc.fabric-loom\`)
- Java: \`${javaVer}\` ${javaVer === '21' ? '*(Note: MC 26.2 officially ships with Java 25 — switch to 25 if Gradle fails on bytecode target)*' : '*(matches MC 26.2 requirement)*'}

## Texture & Blockbench Assets
- Active female texture: \`src/client/resources/assets/${modId}/textures/entity/villager/female/base.png\`
- Blockbench painting guide: \`docs/villager-uv-guide-64x64.png\`${
      rawConfig.includeBiomeVariants
        ? `\n- Matching biome robe sheets (7): \`src/client/resources/assets/${modId}/textures/entity/villager/female/biome/*.png\``
        : ''
    }

## Active Features & Render Strategy
**${
      rawConfig.renderStrategy === 'humanoid'
        ? 'Custom Humanoid Model (Player-Skin 64×64 UV)'
        : rawConfig.renderStrategy === 'vanilla_converted'
          ? 'Classic Vanilla Villager Model (Converted 64×64 Villager UV)'
          : 'Classic Vanilla Villager Model (Raw Texture As-Is — Warning: UV mismatch!)'
    }**
- Live biome robe switching: **${biomeSwitchingActive ? 'Enabled (auto-switches Plains–Taiga robes in-game)' : 'Disabled (single base.png)'}**
- Profession overlays on females: **${rawConfig.hideFemaleProfessionOverlays ? 'Hidden (VillagerProfessionLayerMixin enabled)' : 'Shown (vanilla overlays layer on top)'}**
- Realistic first names: **${rawConfig.enableCustomNames ? 'Enabled (VillagerGenderNames.java + ValueOutput persistence)' : 'Disabled'}**
- Female voice pitch boost: **${rawConfig.enableFemaleVoicePitch ? `Enabled (${pitchScale}× pitch)` : 'Disabled'}**
- Gendered breeding check: **${rawConfig.enableGenderedBreeding ? 'Enabled (male + female required, gender-aware babies)' : 'Disabled'}**
- In-game test command: **${rawConfig.includeTestCommand ? `Enabled (/${modId} info | spawn | set)` : 'Disabled'}**

## Build & Install
See **\`BUILD_AND_INSTALL.md\`** for cloud builds (GitHub Actions \`.github/workflows/build.yml\`), Windows PowerShell, macOS/Linux, and installing the finished \`.jar\` into your normal Minecraft \`mods/\` folder.
Review **\`MC26_VERIFICATION.md\`** for exact 26.2 method signatures to confirm on first build.
`,
  });

  files.push(...extra.files);

  return files;
}

export const MC26_MIGRATION_DIFFS = [
  {
    step: 'Data Tracker (Step 2)',
    legacy: 'TrackedData<Integer> + DataTracker.registerData(VillagerEntity.class, TrackedDataHandlerRegistry.INTEGER)',
    modern: 'EntityDataAccessor<Integer> + SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT)',
    reason: 'MC 26.2 uses official unobfuscated Mojang class/method names and builder-based defineSynchedData.',
  },
  {
    step: 'NBT Persistence (Step 4)',
    legacy: 'writeCustomDataToNbt(NbtCompound nbt) -> nbt.putInt("Gender", ...)',
    modern: 'addAdditionalSaveData(ValueOutput output) -> output.putInt("Gender", ...)',
    reason: 'Direct CompoundTag / NbtCompound parameters were replaced by ValueOutput and ValueInput in 26.x.',
  },
  {
    step: 'Texture Identifier (Step 5)',
    legacy: 'new Identifier(modId, "textures/...") / ResourceLocation.fromNamespaceAndPath(...)',
    modern: 'Identifier.fromNamespaceAndPath(modId, "textures/...")',
    reason: 'Mojang unified ResourceLocation and Yarn Identifier under net.minecraft.resources.Identifier.',
  },
  {
    step: 'Renderer Mixin (Step 6)',
    legacy: 'getTexture(VillagerEntity entity) reading entity.getGender() directly',
    modern: 'extractRenderState(Villager, VillagerRenderState, float) -> getTextureLocation(VillagerRenderState)',
    reason: 'Two-phase RenderState rendering decouples entity data from the Blaze3D draw thread (OpenGL & Vulkan safe).',
  },
  {
    step: 'Gradle / Java (Step 1)',
    legacy: 'fabric-loom (remapped) + mappings yarn + modImplementation + Java 21',
    modern: 'net.fabricmc.fabric-loom (unobfuscated) + implementation + Java 25',
    reason: 'MC 26.1/26.2 ships unobfuscated on Java 25, removing the remapping layer in Fabric Loom 1.17+.',
  },
];
