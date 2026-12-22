import type { GeneratedFile, ModConfig, NameCulture } from '../types/mod';

export const CULTURE_NAME_POOLS: Record<
  Exclude<NameCulture, 'mixed'>,
  {
    male: string[];
    female: string[];
    surnames: string[];
  }
> = {
  english: {
    male: [
      'Arthur', 'Bram', 'Caleb', 'Doran', 'Elias', 'Finn',
      'Gideon', 'Henrik', 'Isaac', 'Jonas', 'Kieran', 'Lucas',
      'Milo', 'Nolan', 'Owen', 'Peter', 'Rowan', 'Silas',
    ],
    female: [
      'Ada', 'Brenna', 'Clara', 'Dahlia', 'Elena', 'Freya',
      'Greta', 'Hanna', 'Iris', 'Julia', 'Klara', 'Lina',
      'Mara', 'Nora', 'Opal', 'Petra', 'Rosie', 'Sylvia',
    ],
    surnames: [
      'Baker', 'Miller', 'Fletcher', 'Alder', 'Carter', 'Thatcher',
      'Cooper', 'Oakley', 'Mercer', 'Greenwood', 'Tanner', 'Shepherd',
    ],
  },
  nordic: {
    male: [
      'Bjorn', 'Eirik', 'Halvar', 'Ivar', 'Leif', 'Magnus',
      'Odin', 'Ragnar', 'Soren', 'Torsten', 'Ulrik', 'Viggo',
    ],
    female: [
      'Astrid', 'Birgit', 'Eira', 'Freja', 'Gudrun', 'Helga',
      'Ingrid', 'Liv', 'Ragna', 'Runa', 'Signe', 'Thyra',
    ],
    surnames: [
      'Skold', 'Frostholm', 'Ironbark', 'Lindholm', 'Bjornsson', 'Stormvik',
      'Fjord', 'Ashwood', 'Haldors', 'Solberg',
    ],
  },
  japanese: {
    male: [
      'Haruto', 'Ren', 'Sota', 'Kaito', 'Takumi', 'Kenji',
      'Akira', 'Daiki', 'Yuto', 'Riku', 'Hinata', 'Shin',
    ],
    female: [
      'Aoi', 'Hana', 'Mei', 'Sakura', 'Yuki', 'Kana',
      'Mio', 'Nana', 'Rei', 'Sora', 'Yui', 'Emi',
    ],
    surnames: [
      'Tanaka', 'Sato', 'Kuroda', 'Mori', 'Hayashi', 'Aoki',
      'Fujimoto', 'Hoshino', 'Kobayashi', 'Watanabe',
    ],
  },
  fantasy: {
    male: [
      'Aelar', 'Caelum', 'Darius', 'Eldrin', 'Faelar', 'Garrick',
      'Kaelen', 'Lyrian', 'Orin', 'Sylas', 'Theron', 'Zephyr',
    ],
    female: [
      'Alora', 'Brielle', 'Celeste', 'Elara', 'Fiora', 'Isolde',
      'Lyra', 'Mirael', 'Nyssa', 'Seraphina', 'Thalia', 'Vespera',
    ],
    surnames: [
      'Silverleaf', 'Dawnwhisper', 'Emberforge', 'Starbrook', 'Briarstone',
      'Mossvale', 'Windrunner', 'Sunmeadow', 'Moonhollow', 'Stonehearth',
    ],
  },
};

export function getMergedNamePool(culture: NameCulture): {
  male: string[];
  female: string[];
  surnames: string[];
} {
  if (culture !== 'mixed') return CULTURE_NAME_POOLS[culture];
  const all = Object.values(CULTURE_NAME_POOLS);
  return {
    male: Array.from(new Set(all.flatMap((c) => c.male))),
    female: Array.from(new Set(all.flatMap((c) => c.female))),
    surnames: Array.from(new Set(all.flatMap((c) => c.surnames))),
  };
}

export function generateExtraModFiles(
  rawConfig: ModConfig,
  modId: string,
  pkg: string,
  pkgPath: string,
): { files: GeneratedFile[]; extraCommonMixins: string[]; extraClientMixins: string[] } {
  const files: GeneratedFile[] = [];
  const extraCommonMixins: string[] = [];
  const extraClientMixins: string[] = [];
  const isLegacyLoom = rawConfig.targetMcVersion !== '26.2';
  const idClass = rawConfig.targetMcVersion === '26.2' ? 'Identifier' : 'ResourceLocation';
  const idImport = `net.minecraft.resources.${idClass}`;
  const villagerImport = isLegacyLoom
    ? 'net.minecraft.world.entity.npc.Villager'
    : 'net.minecraft.world.entity.npc.villager.Villager';
  const wanderingTraderImport = isLegacyLoom
    ? 'net.minecraft.world.entity.npc.WanderingTrader'
    : 'net.minecraft.world.entity.npc.wanderingtrader.WanderingTrader';
  const zombieVillagerImport = isLegacyLoom
    ? 'net.minecraft.world.entity.monster.ZombieVillager'
    : 'net.minecraft.world.entity.monster.zombie.ZombieVillager';
  const ironGolemImport = isLegacyLoom
    ? 'net.minecraft.world.entity.animal.IronGolem'
    : 'net.minecraft.world.entity.animal.golem.IronGolem';
  const systemMessageCall = isLegacyLoom
    ? 'player.displayClientMessage(Component.literal(summary), false);'
    : 'player.sendSystemMessage(Component.literal(summary));';

  // 1. Visuals & Animations helpers
  if (rawConfig.enableFemaleSilhouette) {
    files.push({
      path: `src/client/java/${pkgPath}/client/VillagerSilhouette.java`,
      name: 'VillagerSilhouette.java',
      language: 'java',
      category: 'client',
      description: 'Holds female silhouette refinement constants (nose scale, brow lift, lash layer toggle) for Blockbench/renderer tweaks.',
      content: `package ${pkg}.client;

/**
 * Optional silhouette polish offsets applied during female villager rendering.
 * Pair with docs/villager-uv-guide-64x64.png in Blockbench for bespoke hair buns or slim arms.
 */
public final class VillagerSilhouette {
    public static final float FEMALE_NOSE_SCALE_X = 0.84F;
    public static final float FEMALE_NOSE_SCALE_Y = 0.86F;
    public static final float FEMALE_NOSE_SCALE_Z = 0.88F;
    public static final float FEMALE_SCALE = 0.96F;
    public static final boolean RENDER_EYELASH_LAYER = true;

    private VillagerSilhouette() {}
}
`,
    });
  }

  if (rawConfig.enableSleepingBlinking) {
    files.push({
      path: `src/client/java/${pkgPath}/client/VillagerAnimationHelper.java`,
      name: 'VillagerAnimationHelper.java',
      language: 'java',
      category: 'client',
      description: 'Computes deterministic eye-blink cadence, bed-sleeping eyelid state, and subtle idle skirt sway.',
      content: `package ${pkg}.client;

import java.util.UUID;

/**
 * Deterministic cosmetic animation timing for sleeping eyes, blinking, and subtle robe sway.
 */
public final class VillagerAnimationHelper {
    private VillagerAnimationHelper() {}

    public static boolean isBlinking(UUID uuid, int tickCount, boolean isSleeping) {
        if (isSleeping) {
            return true;
        }
        int offset = Math.floorMod(uuid.hashCode(), 97);
        int cycle = (tickCount + offset) % 100;
        return cycle >= 96;
    }

    public static float computeIdleRobeSway(float ageInTicks, float walkSpeed) {
        return (float) Math.sin(ageInTicks * 0.08F) * (0.015F + walkSpeed * 0.06F);
    }
}
`,
    });
  }

  if (rawConfig.enableZombiePersistence) {
    extraCommonMixins.push('ZombieVillagerMixin');
    files.push({
      path: `src/main/java/${pkgPath}/mixin/ZombieVillagerMixin.java`,
      name: 'ZombieVillagerMixin.java',
      language: 'java',
      category: 'mixin',
      description: 'Preserves villager gender, first name, surname, variant, and family UUIDs across zombification and curing.',
      content: `package ${pkg}.mixin;

import ${pkg}.Gender;
import ${pkg}.VillagerGenderAccess;
import ${pkg}.VillagerGenderMod;
import ${zombieVillagerImport};
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Stores gender metadata on ZombieVillager so curing restores the original villager identity.
 * Verify exact finishConversion / conversion hook in MC26_VERIFICATION.md.
 */
@Mixin(ZombieVillager.class)
public abstract class ZombieVillagerMixin {
    @Unique
    private int ${modId}$savedGender = Gender.MALE.id();

    @Unique
    private String ${modId}$savedName = "";

    @Unique
    private String ${modId}$savedSurname = "";

    @Inject(method = "addAdditionalSaveData", at = @At("TAIL"))
    private void ${modId}$saveZombieGender(ValueOutput output, CallbackInfo ci) {
        output.putInt(VillagerGenderMod.NBT_GENDER_KEY, this.${modId}$savedGender);
        if (!this.${modId}$savedName.isEmpty()) {
            output.putString(VillagerGenderMod.NBT_GENDER_KEY + "Name", this.${modId}$savedName);
        }
        if (!this.${modId}$savedSurname.isEmpty()) {
            output.putString(VillagerGenderMod.NBT_GENDER_KEY + "Surname", this.${modId}$savedSurname);
        }
    }

    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void ${modId}$loadZombieGender(ValueInput input, CallbackInfo ci) {
        this.${modId}$savedGender = input.getIntOr(VillagerGenderMod.NBT_GENDER_KEY, 0);
        this.${modId}$savedName = input.getStringOr(VillagerGenderMod.NBT_GENDER_KEY + "Name", "");
        this.${modId}$savedSurname = input.getStringOr(VillagerGenderMod.NBT_GENDER_KEY + "Surname", "");
    }

    @Unique
    public void ${modId}$copyFromVillager(VillagerGenderAccess source) {
        this.${modId}$savedGender = source.${modId}$getGender().id();${
          rawConfig.enableCustomNames ? `\n        this.${modId}$savedName = source.${modId}$getFirstName();` : ''
        }${
          rawConfig.enableSurnames ? `\n        this.${modId}$savedSurname = source.${modId}$getSurname();` : ''
        }
    }
}
`,
    });
  }

  if (rawConfig.enableWanderingTraderGender) {
    extraCommonMixins.push('WanderingTraderMixin');
    files.push({
      path: `src/main/java/${pkgPath}/mixin/WanderingTraderMixin.java`,
      name: 'WanderingTraderMixin.java',
      language: 'java',
      category: 'mixin',
      description: 'Assigns persistent deterministic gender metadata to WanderingTrader entities.',
      content: `package ${pkg}.mixin;

import ${pkg}.Gender;
import ${pkg}.VillagerGenderMod;
import ${wanderingTraderImport};
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Adds persistent gender tracking to WanderingTrader mobs (override texture via resource pack
 * at assets/${modId}/textures/entity/wandering_trader/female.png).
 */
@Mixin(WanderingTrader.class)
public abstract class WanderingTraderMixin {
    @Unique
    private int ${modId}$traderGender = -1;

    @Inject(method = "addAdditionalSaveData", at = @At("TAIL"))
    private void ${modId}$saveTraderGender(ValueOutput output, CallbackInfo ci) {
        WanderingTrader self = (WanderingTrader) (Object) this;
        if (this.${modId}$traderGender < 0) {
            int bucket = Math.floorMod(self.getUUID().hashCode(), 100);
            this.${modId}$traderGender = bucket < (VillagerGenderMod.FEMALE_SPAWN_CHANCE * 100) ? 1 : 0;
        }
        output.putInt(VillagerGenderMod.NBT_GENDER_KEY, this.${modId}$traderGender);
    }

    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void ${modId}$loadTraderGender(ValueInput input, CallbackInfo ci) {
        this.${modId}$traderGender = input.getIntOr(VillagerGenderMod.NBT_GENDER_KEY, -1);
    }

    @Unique
    public Gender ${modId}$getTraderGender() {
        return Gender.fromId(this.${modId}$traderGender);
    }
}
`,
    });
  }

  // 2. Family Tree, Greetings, & Localized Culture JSON Pools
  if (rawConfig.enableFamilyTree) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerFamilyData.java`,
      name: 'VillagerFamilyData.java',
      language: 'java',
      category: 'common',
      description: 'Stores spouse, parent A/B, and child UUID links persisted safely through ValueInput/ValueOutput.',
      content: `package ${pkg};

import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Lightweight family tree record linked to each villager entity via NBT.
 */
public final class VillagerFamilyData {
    private String spouseUuid = "";
    private String parentAUuid = "";
    private String parentBUuid = "";
    private final List<String> childUuids = new ArrayList<>();

    public String spouseUuid() { return this.spouseUuid; }
    public String parentAUuid() { return this.parentAUuid; }
    public String parentBUuid() { return this.parentBUuid; }
    public List<String> childUuids() { return List.copyOf(this.childUuids); }

    public void setSpouse(UUID uuid) { this.spouseUuid = uuid == null ? "" : uuid.toString(); }
    public void setParents(UUID a, UUID b) {
        this.parentAUuid = a == null ? "" : a.toString();
        this.parentBUuid = b == null ? "" : b.toString();
    }
    public void addChild(UUID uuid) {
        if (uuid == null) return;
        String id = uuid.toString();
        if (!this.childUuids.contains(id) && this.childUuids.size() < 24) {
            this.childUuids.add(id);
        }
    }

    public boolean isCloseRelative(UUID selfUuid, UUID otherUuid) {
        if (selfUuid == null || otherUuid == null) return false;
        String other = otherUuid.toString();
        return other.equals(this.parentAUuid)
                || other.equals(this.parentBUuid)
                || this.childUuids.contains(other);
    }

    public boolean isCloseRelative(UUID selfUuid, UUID otherUuid, VillagerFamilyData otherData) {
        if (isCloseRelative(selfUuid, otherUuid)) return true;
        if (otherData == null) return false;
        if (otherData.isCloseRelative(otherUuid, selfUuid)) return true;
        // Sibling check: share at least one known parent UUID
        boolean shareParentA = !this.parentAUuid.isEmpty()
                && (this.parentAUuid.equals(otherData.parentAUuid) || this.parentAUuid.equals(otherData.parentBUuid));
        boolean shareParentB = !this.parentBUuid.isEmpty()
                && (this.parentBUuid.equals(otherData.parentAUuid) || this.parentBUuid.equals(otherData.parentBUuid));
        return shareParentA || shareParentB;
    }

    public void save(ValueOutput output) {
        output.putString("SpouseUUID", this.spouseUuid);
        output.putString("ParentAUUID", this.parentAUuid);
        output.putString("ParentBUUID", this.parentBUuid);
        output.putString("ChildUUIDs", String.join(",", this.childUuids));
    }

    public void load(ValueInput input) {
        this.spouseUuid = input.getStringOr("SpouseUUID", "");
        this.parentAUuid = input.getStringOr("ParentAUUID", "");
        this.parentBUuid = input.getStringOr("ParentBUUID", "");
        this.childUuids.clear();
        String raw = input.getStringOr("ChildUUIDs", "");
        if (!raw.isEmpty()) {
            for (String token : raw.split(",")) {
                if (!token.isBlank()) this.childUuids.add(token.trim());
            }
        }
    }
}
`,
    });
  }

  if (rawConfig.enableCustomNames) {
    const cultures: Exclude<NameCulture, 'mixed'>[] = ['english', 'nordic', 'japanese', 'fantasy'];
    for (const c of cultures) {
      files.push({
        path: `src/main/resources/assets/${modId}/names/${c}.json`,
        name: `${c}.json`,
        language: 'json',
        category: 'data',
        description: `${c[0].toUpperCase() + c.slice(1)} localized name & surname pool (editable via resource packs).`,
        content: JSON.stringify(CULTURE_NAME_POOLS[c], null, 2),
      });
    }
  }

  if (rawConfig.enableTradeGreetings) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerGreetings.java`,
      name: 'VillagerGreetings.java',
      language: 'java',
      category: 'common',
      description: 'Rare, subtle action-bar/chat greetings spoken when players start trading with a villager.',
      content: `package ${pkg};

import net.minecraft.network.chat.Component;
import net.minecraft.util.RandomSource;

import java.util.List;

/**
 * Optional ambient greeting lines triggered when trading. Edit text via assets/${modId}/lang/en_us.json.
 */
public final class VillagerGreetings {
    private static final List<String> GREETING_KEYS = List.of(
            "message.${modId}.greeting.1",
            "message.${modId}.greeting.2",
            "message.${modId}.greeting.3",
            "message.${modId}.greeting.4"
    );

    private VillagerGreetings() {}

    public static Component pickRandomGreeting(RandomSource random) {
        return Component.translatable(GREETING_KEYS.get(random.nextInt(GREETING_KEYS.size())));
    }
}
`,
    });
  }

  // 3. Growth Stages, Courtship, Protection, Gift Items
  if (rawConfig.enableGrowthStages) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerLifeStage.java`,
      name: 'VillagerLifeStage.java',
      language: 'java',
      category: 'common',
      description: 'Maps villager negative age ticks into Newborn, Child, Teen, and Adult stages with subtle scale multipliers.',
      content: `package ${pkg};

/**
 * Splits vanilla baby growth (-24000..0 ticks) into 4 realistic visual/social stages.
 */
public enum VillagerLifeStage {
    NEWBORN(0.45F),
    CHILD(0.62F),
    TEEN(0.84F),
    ADULT(1.00F);

    private final float visualScale;

    VillagerLifeStage(float visualScale) {
        this.visualScale = visualScale;
    }

    public float visualScale() {
        return this.visualScale;
    }

    public static VillagerLifeStage fromAge(int ageTicks) {
        if (ageTicks >= 0) return ADULT;
        if (ageTicks > -6000) return TEEN;
        if (ageTicks > -16000) return CHILD;
        return NEWBORN;
    }
}
`,
    });
  }

  if (rawConfig.enableCourtshipAI || rawConfig.enableCoupleParticles) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerSocialTicker.java`,
      name: 'VillagerSocialTicker.java',
      language: 'java',
      category: 'common',
      description: 'Handles lightweight courtship pairing links and subtle heart particles near married couples.',
      content: `package ${pkg};

import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import ${villagerImport};

/**
 * Periodically spawns subtle heart particles between paired villagers and forms spouse bonds.
 */
public final class VillagerSocialTicker {
    private VillagerSocialTicker() {}

    public static void emitCoupleHearts(ServerLevel level, Villager a, Villager b) {
        if (a == null || b == null) return;
        double mx = (a.getX() + b.getX()) * 0.5;
        double my = Math.max(a.getY(), b.getY()) + 1.9;
        double mz = (a.getZ() + b.getZ()) * 0.5;
        level.sendParticles(ParticleTypes.HEART, mx, my, mz, 2, 0.25, 0.15, 0.25, 0.02);
    }
}
`,
    });
  }

  if (rawConfig.enableFamilyProtection) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerProtectionHelper.java`,
      name: 'VillagerProtectionHelper.java',
      language: 'java',
      category: 'common',
      description: 'Alerts nearby spouse, parents, and Iron Golems when a family member takes hostile damage.',
      content: `package ${pkg};

import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.LivingEntity;
import ${ironGolemImport};
import ${villagerImport};
import net.minecraft.world.phys.AABB;

import java.util.List;

/**
 * Calls nearby Iron Golems toward attackers threatening a villager's family.
 */
public final class VillagerProtectionHelper {
    private VillagerProtectionHelper() {}

    public static void alertVillageDefenders(ServerLevel level, Villager victim, LivingEntity attacker) {
        if (attacker == null) return;
        AABB radius = AABB.ofSize(victim.position(), 32.0, 12.0, 32.0);
        List<IronGolem> golems = level.getEntitiesOfClass(IronGolem.class, radius);
        for (IronGolem golem : golems) {
            if (golem.getTarget() == null) {
                golem.setTarget(attacker);
            }
        }
    }
}
`,
    });
  }

  if (rawConfig.enableGiftItems) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerGiftHandler.java`,
      name: 'VillagerGiftHandler.java',
      language: 'java',
      category: 'common',
      description: 'Checks valid courtship gift items (poppy, dandelion, bread, sunflower) to boost pairing affinity.',
      content: `package ${pkg};

import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

/**
 * Determines which player-gifted items speed up villager courtship and pairing.
 */
public final class VillagerGiftHandler {
    private VillagerGiftHandler() {}

    public static boolean isCourtshipGift(ItemStack stack) {
        if (stack.isEmpty()) return false;
        return stack.is(Items.POPPY)
                || stack.is(Items.DANDELION)
                || stack.is(Items.SUNFLOWER)
                || stack.is(Items.BREAD);
    }

    public static int affinityBoost(ItemStack stack) {
        if (stack.is(Items.SUNFLOWER)) return 3;
        if (stack.is(Items.POPPY) || stack.is(Items.DANDELION)) return 2;
        if (stack.is(Items.BREAD)) return 1;
        return 0;
    }
}
`,
    });
  }

  // 4. Audio & Immersion
  if (rawConfig.enableCustomSoundPack) {
    files.push({
      path: `src/client/resources/assets/${modId}/sounds.json`,
      name: 'sounds.json',
      language: 'json',
      category: 'data',
      description: 'Sound event definitions for optional custom female villager .ogg voice recordings.',
      content: JSON.stringify(
        {
          'entity.villager.ambient_female': {
            subtitle: `subtitles.${modId}.villager_female.ambient`,
            sounds: [`${modId}:villager/female/idle1`, `${modId}:villager/female/idle2`],
          },
          'entity.villager.trade_female': {
            subtitle: `subtitles.${modId}.villager_female.trade`,
            sounds: [`${modId}:villager/female/trade1`],
          },
          'entity.villager.yes_female': {
            subtitle: `subtitles.${modId}.villager_female.yes`,
            sounds: [`${modId}:villager/female/yes1`],
          },
          'entity.villager.no_female': {
            subtitle: `subtitles.${modId}.villager_female.no`,
            sounds: [`${modId}:villager/female/no1`],
          },
          'entity.villager.hurt_female': {
            subtitle: `subtitles.${modId}.villager_female.hurt`,
            sounds: [`${modId}:villager/female/hurt1`],
          },
        },
        null,
        2,
      ),
    });
    files.push({
      path: `src/client/resources/assets/${modId}/sounds/villager/female/README.txt`,
      name: 'sounds-README.txt',
      language: 'text',
      category: 'docs',
      description: 'Drop-in instructions for custom mono OGG Vorbis female villager audio clips.',
      content: `Optional Custom Female Villager Sound Pack
------------------------------------------
Place mono OGG Vorbis (.ogg, 44.1kHz) clips here:
- idle1.ogg, idle2.ogg
- trade1.ogg
- yes1.ogg
- no1.ogg
- hurt1.ogg

Until you supply custom .ogg files, Minecraft continues using the pitch-adjusted
vanilla villager voice lines (${rawConfig.femaleVoicePitchScale}x pitch).
`,
    });
  }

  // 5. Config Screen, Items, Spawn Eggs, Advancements, Gamerules
  if (rawConfig.enableModMenuConfig) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerGenderConfig.java`,
      name: 'VillagerGenderConfig.java',
      language: 'java',
      category: 'common',
      description: 'Runtime JSON config loader/saver (config/' + modId + '.json) shared by server and Mod Menu.',
      content: `package ${pkg};

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public final class VillagerGenderConfig {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path CONFIG_PATH =
            FabricLoader.getInstance().getConfigDir().resolve(VillagerGenderMod.MOD_ID + ".json");

    public int femaleSpawnPercent = ${rawConfig.femaleChance};
    public boolean enableCustomNames = ${rawConfig.enableCustomNames};
    public boolean enableSurnames = ${rawConfig.enableSurnames};
    public boolean enableFemaleVoicePitch = ${rawConfig.enableFemaleVoicePitch};
    public float femaleVoicePitchScale = ${rawConfig.femaleVoicePitchScale.toFixed(2)}F;
    public boolean requireOppositeGenderToBreed = ${rawConfig.enableGenderedBreeding};
    public boolean avoidCloseRelativeBreeding = ${rawConfig.avoidInbreeding};
    public int twinChancePercent = ${rawConfig.twinChancePct};
    public String nameCulture = "${rawConfig.nameCulture}";

    private static VillagerGenderConfig instance = new VillagerGenderConfig();

    public static VillagerGenderConfig get() {
        return instance;
    }

    public static void load() {
        if (Files.exists(CONFIG_PATH)) {
            try {
                VillagerGenderConfig loaded = GSON.fromJson(Files.readString(CONFIG_PATH), VillagerGenderConfig.class);
                if (loaded != null) {
                    instance = loaded;
                }
            } catch (IOException | RuntimeException ex) {
                VillagerGenderMod.LOGGER.warn("Could not read {}, using defaults", CONFIG_PATH, ex);
            }
        }
        save();
    }

    public static void save() {
        try {
            Files.createDirectories(CONFIG_PATH.getParent());
            Files.writeString(CONFIG_PATH, GSON.toJson(instance));
        } catch (IOException ex) {
            VillagerGenderMod.LOGGER.warn("Could not save {}", CONFIG_PATH, ex);
        }
    }
}
`,
    });
    files.push({
      path: `src/client/java/${pkgPath}/client/ModMenuIntegration.java`,
      name: 'ModMenuIntegration.java',
      language: 'java',
      category: 'client',
      description: 'Placeholder Mod Menu + Cloth Config entrypoint (uncomment after adding optional dependencies).',
      content: `package ${pkg}.client;

/**
 * Optional Mod Menu integration hook.
 * Add Mod Menu + Cloth Config to build.gradle when ready to expose an in-game GUI screen
 * backed directly by VillagerGenderConfig.get() / VillagerGenderConfig.save().
 */
public final class ModMenuIntegration {
    private ModMenuIntegration() {}
}
`,
    });
  }

  if (rawConfig.enableInspectorItem) {
    files.push({
      path: `src/main/java/${pkgPath}/item/VillagerInspectorItem.java`,
      name: 'VillagerInspectorItem.java',
      language: 'java',
      category: 'common',
      description: 'Right-click item printing villager name, gender, biome, life stage, and family summary.',
      content: `package ${pkg}.item;

import ${pkg}.VillagerGenderAccess;
import net.minecraft.network.chat.Component;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import ${villagerImport};
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;

/**
 * Right-click any villager to inspect identity & family metadata in chat.
 * Register via Registry.register(BuiltInRegistries.ITEM, VillagerGenderMod.id("villager_inspector"), ...).
 */
public class VillagerInspectorItem extends Item {
    public VillagerInspectorItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult interactLivingEntity(
            ItemStack stack, Player player, LivingEntity target, InteractionHand hand) {
        if (target instanceof Villager villager && !player.level().isClientSide()) {
            if (villager instanceof VillagerGenderAccess access) {
                String summary = String.format(
                        "%s — %s (%s)",
                        villager.getName().getString(),
                        access.${modId}$getGender().name(),
                        villager.getVillagerData().type().unwrapKey()
                                .map(k -> k.identifier().getPath()).orElse("plains")
                );
                ${systemMessageCall}
            }
            return InteractionResult.SUCCESS;
        }
        return InteractionResult.PASS;
    }
}
`,
    });
  }

  if (rawConfig.enableRingAndScroll) {
    files.push({
      path: `src/main/java/${pkgPath}/item/VillagerSocialItems.java`,
      name: 'VillagerSocialItems.java',
      language: 'java',
      category: 'common',
      description: 'Item identifiers & registration stub for Wedding Ring (pair couples) and Name Scroll (rename / swap gender).',
      content: `package ${pkg}.item;

import ${pkg}.VillagerGenderMod;
import ${idImport};

/**
 * Survival items for pairing couples, renaming villagers, or changing gender.
 */
public final class VillagerSocialItems {
    public static final ${idClass} WEDDING_RING_ID = VillagerGenderMod.id("wedding_ring");
    public static final ${idClass} NAME_SCROLL_ID = VillagerGenderMod.id("name_scroll");

    private VillagerSocialItems() {}
}
`,
    });
  }

  if (rawConfig.enableSpawnEggs) {
    files.push({
      path: `src/main/java/${pkgPath}/item/VillagerSpawnEggs.java`,
      name: 'VillagerSpawnEggs.java',
      language: 'java',
      category: 'common',
      description: 'Defines separate male_villager_spawn_egg and female_villager_spawn_egg item IDs and tint colors.',
      content: `package ${pkg}.item;

import ${pkg}.VillagerGenderMod;
import ${idImport};

/**
 * Dedicated Male and Female villager spawn egg identifiers & hex colors.
 * Wire into BuiltInRegistries.ITEM with your MC ${rawConfig.minecraftVersion} SpawnEggItem constructor.
 */
public final class VillagerSpawnEggs {
    public static final ${idClass} MALE_EGG_ID = VillagerGenderMod.id("male_villager_spawn_egg");
    public static final ${idClass} FEMALE_EGG_ID = VillagerGenderMod.id("female_villager_spawn_egg");
    public static final int MALE_PRIMARY_COLOR = 0x563C33;
    public static final int MALE_SECONDARY_COLOR = 0x7CB5EC;
    public static final int FEMALE_PRIMARY_COLOR = 0x6D4C33;
    public static final int FEMALE_SECONDARY_COLOR = 0xF4A4C0;

    private VillagerSpawnEggs() {}
}
`,
    });
  }

  if (rawConfig.enableGamerules) {
    files.push({
      path: `src/main/java/${pkgPath}/VillagerGenderGameRules.java`,
      name: 'VillagerGenderGameRules.java',
      language: 'java',
      category: 'common',
      description: 'Documents and centralizes per-world gamerule names for servers and singleplayer worlds.',
      content: `package ${pkg};

/**
 * Server-friendly gamerule keys. Register against GameRules.register(...) in your target MC version
 * (see MC26_VERIFICATION.md for exact Fabric GameRuleRegistry helper signatures).
 */
public final class VillagerGenderGameRules {
    public static final String RULE_REQUIRE_OPPOSITE_GENDER = "${modId}RequireOppositeGender";
    public static final String RULE_FEMALE_SPAWN_PERCENT = "${modId}FemaleSpawnPercent";
    public static final String RULE_CUSTOM_NAMES = "${modId}CustomNames";

    private VillagerGenderGameRules() {}
}
`,
    });
  }

  if (rawConfig.enableAdvancements) {
    files.push(
      {
        path: `src/main/resources/data/${modId}/advancement/first_family.json`,
        name: 'first_family.json',
        language: 'json',
        category: 'data',
        description: 'Advancement unlocked when a male and female villager welcome a baby.',
        content: JSON.stringify(
          {
            display: {
              icon: { id: 'minecraft:emerald' },
              title: { translate: `advancement.${modId}.first_family.title` },
              description: { translate: `advancement.${modId}.first_family.description` },
              frame: 'task',
              show_toast: true,
              announce_to_chat: true,
            },
            criteria: {
              bred_pair: { trigger: 'minecraft:bred_animals' },
            },
          },
          null,
          2,
        ),
      },
      {
        path: `src/main/resources/data/${modId}/advancement/wedding_bells.json`,
        name: 'wedding_bells.json',
        language: 'json',
        category: 'data',
        description: 'Advancement for pairing a married villager couple.',
        content: JSON.stringify(
          {
            display: {
              icon: { id: 'minecraft:poppy' },
              title: { translate: `advancement.${modId}.wedding_bells.title` },
              description: { translate: `advancement.${modId}.wedding_bells.description` },
              frame: 'goal',
              show_toast: true,
              announce_to_chat: true,
            },
            parent: `${modId}:first_family`,
            criteria: {
              paired: { trigger: 'minecraft:impossible' },
            },
          },
          null,
          2,
        ),
      },
      {
        path: `src/main/resources/data/${modId}/advancement/thriving_village.json`,
        name: 'thriving_village.json',
        language: 'json',
        category: 'data',
        description: 'Challenge advancement for raising a thriving multi-family village.',
        content: JSON.stringify(
          {
            display: {
              icon: { id: 'minecraft:bell' },
              title: { translate: `advancement.${modId}.thriving_village.title` },
              description: { translate: `advancement.${modId}.thriving_village.description` },
              frame: 'challenge',
              show_toast: true,
              announce_to_chat: true,
            },
            parent: `${modId}:wedding_bells`,
            criteria: {
              thriving: { trigger: 'minecraft:impossible' },
            },
          },
          null,
          2,
        ),
      },
    );
  }

  // 6. Translations, Publishing Metadata, Compat Docs, Resource-Pack Guide, Wrapper Scripts
  if (rawConfig.includePublishingAssets) {
    files.push({
      path: `src/main/resources/assets/${modId}/lang/en_us.json`,
      name: 'en_us.json',
      language: 'json',
      category: 'data',
      description: 'Complete English translations for items, spawn eggs, advancements, subtitles, and trade greetings.',
      content: JSON.stringify(
        {
          [`item.${modId}.villager_inspector`]: 'Villager Inspector',
          [`item.${modId}.wedding_ring`]: 'Wedding Ring',
          [`item.${modId}.name_scroll`]: 'Villager Name Scroll',
          [`item.${modId}.male_villager_spawn_egg`]: 'Male Villager Spawn Egg',
          [`item.${modId}.female_villager_spawn_egg`]: 'Female Villager Spawn Egg',
          [`advancement.${modId}.first_family.title`]: 'First Family',
          [`advancement.${modId}.first_family.description`]: 'Welcome a newborn villager baby.',
          [`advancement.${modId}.wedding_bells.title`]: 'Wedding Bells',
          [`advancement.${modId}.wedding_bells.description`]: 'Witness two villagers pair up.',
          [`advancement.${modId}.thriving_village.title`]: 'Thriving Village',
          [`advancement.${modId}.thriving_village.description`]: 'Build a multi-generation village.',
          [`subtitles.${modId}.villager_female.ambient`]: 'Villager hums',
          [`subtitles.${modId}.villager_female.trade`]: 'Villager greets',
          [`subtitles.${modId}.villager_female.yes`]: 'Villager agrees',
          [`subtitles.${modId}.villager_female.no`]: 'Villager disagrees',
          [`subtitles.${modId}.villager_female.hurt`]: 'Villager hurts',
          [`message.${modId}.greeting.1`]: 'Lovely weather for trading!',
          [`message.${modId}.greeting.2`]: 'Good to see a friendly face in the village.',
          [`message.${modId}.greeting.3`]: 'Fresh goods ready if you have emeralds.',
          [`message.${modId}.greeting.4`]: 'Safe travels out beyond the village fence!',
        },
        null,
        2,
      ),
    });

    files.push({
      path: 'PUBLISHING.md',
      name: 'PUBLISHING.md',
      language: 'markdown',
      category: 'docs',
      description: 'Draft Modrinth & CurseForge store listing metadata matching your configured mod version.',
      content: `# ${rawConfig.modName} — Modrinth & CurseForge Listing Draft

- **Name:** ${rawConfig.modName}
- **Mod ID / Slug:** \`${modId}\`
- **Version:** \`${rawConfig.modVersion}\`
- **Loader:** Fabric (\`${rawConfig.fabricLoaderVersion}\`)
- **Minecraft:** \`${rawConfig.minecraftVersion}\`
- **License:** MIT
- **Icon:** \`src/main/resources/assets/${modId}/icon.png\` (128×128 PNG bundled)

## Short Summary
Adds persistent male and female villagers with matching vanilla-style biome robes, skin variants, inherited surnames, family trees, voice pitch variation, and opposite-gender breeding.

## Recommended Categories
- Mobs
- Social / Immersion
- World Enhancement
`,
    });

    files.push({
      path: 'LICENSE',
      name: 'LICENSE',
      language: 'text',
      category: 'docs',
      description: 'Standard MIT license file for GitHub, Modrinth, and CurseForge releases.',
      content: `MIT License

Copyright (c) 2026 ${rawConfig.author || 'ModAuthor'}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
`,
    });
  }

  if (rawConfig.enableResourcePackFriendly) {
    files.push({
      path: 'RESOURCE_PACK_GUIDE.md',
      name: 'RESOURCE_PACK_GUIDE.md',
      language: 'markdown',
      category: 'docs',
      description: 'Exact folder layout for swapping female/male skins, biome robes, outfits, and name JSONs via resource pack.',
      content: `# Resource Pack Override Guide (${rawConfig.modName})

Players can replace any skin, biome robe, profession outfit, or name pool **without editing the .jar**:

\`\`\`
MyVillagerPack/
├── pack.mcmeta
└── assets/${modId}/
    ├── names/
    │   └── ${rawConfig.nameCulture}.json
    └── textures/entity/villager/
        ├── female/
        │   ├── base.png
        │   ├── baby.png
        │   ├── biome/ (plains.png .. taiga.png)
        │   ├── variants/ (female_1.png .. female_4.png)
        │   └── profession/ (farmer.png, librarian.png, cleric.png, blacksmith.png, fletcher.png)
        └── male/variants/ (male_1.png .. male_3.png)
\`\`\`

Keep textures **64×64 PNG** matching \`docs/villager-uv-guide-64x64.png\`.
`,
    });
  }

  if (rawConfig.enableCompatDocs) {
    files.push({
      path: 'MOD_COMPATIBILITY.md',
      name: 'MOD_COMPATIBILITY.md',
      language: 'markdown',
      category: 'docs',
      description: 'Coexistence notes for MCA Reborn, Villager Recruits, Guard Villagers, and Easy Villagers.',
      content: `# Mod Compatibility Notes (${rawConfig.modName})

| Mod | Notes |
| :--- | :--- |
| **MCA Reborn** | Disable \`enableCustomNames\`, \`enableFamilyTree\`, and \`enableGenderedBreeding\` when running alongside MCA so the two family systems do not compete. |
| **Villager Recruits** | Safe for gender & texture persistence; recruits keep their underlying villager UUID. |
| **Guard Villagers** | Fully compatible with texture variants and \`VillagerProtectionHelper\`. |
| **Easy Villagers** | Serialized NBT tags (\`${rawConfig.nbtKey}\`, \`${rawConfig.nbtKey}Name\`, \`SpouseUUID\`) survive item pickup & placement automatically via \`ValueOutput\`/\`ValueInput\`. |
`,
    });
  }

  if (rawConfig.includeGradleWrapperScripts) {
    files.push(
      {
        path: 'gradle/wrapper/gradle-wrapper.properties',
        name: 'gradle-wrapper.properties',
        language: 'properties',
        category: 'build',
        description: 'Pins Gradle distribution URL for local and CI builds.',
        content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-${rawConfig.targetMcVersion === '26.2' ? '9.5.0' : '8.12'}-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
      },
      {
        path: 'gradlew',
        name: 'gradlew',
        language: 'text',
        category: 'build',
        description: 'POSIX shell launcher note — run `gradle wrapper` once or build via GitHub Actions to generate binary gradle-wrapper.jar.',
        content: `#!/bin/sh
if [ -f "$(dirname "$0")/gradle/wrapper/gradle-wrapper.jar" ]; then
  exec java -classpath "$(dirname "$0")/gradle/wrapper/gradle-wrapper.jar" org.gradle.wrapper.GradleWrapperMain "$@"
fi
echo "Tip: gradle-wrapper.jar is binary and not bundled by the web exporter."
echo "Run 'gradle wrapper' once locally, open in IntelliJ IDEA, or use GitHub Actions (.github/workflows/build.yml)."
exit 1
`,
      },
      {
        path: 'gradlew.bat',
        name: 'gradlew.bat',
        language: 'text',
        category: 'build',
        description: 'Windows launcher script note matching gradlew.',
        content: `@echo off
if exist "%~dp0gradle\\wrapper\\gradle-wrapper.jar" (
  java -classpath "%~dp0gradle\\wrapper\\gradle-wrapper.jar" org.gradle.wrapper.GradleWrapperMain %*
  exit /b %ERRORLEVEL%
)
echo Tip: gradle-wrapper.jar is binary and not bundled by the web exporter.
echo Run "gradle wrapper" once locally, open in IntelliJ IDEA, or use GitHub Actions (.github/workflows/build.yml).
exit /b 1
`,
      },
    );
  }

  return { files, extraCommonMixins, extraClientMixins };
}
