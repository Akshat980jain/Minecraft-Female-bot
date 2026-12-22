package com.example.villagergender.mixin;

import com.example.villagergender.Gender;
import com.example.villagergender.VillagerFamilyData;
import com.example.villagergender.VillagerGenderAccess;
import com.example.villagergender.VillagerGenderMod;
import com.example.villagergender.VillagerGenderNames;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.network.chat.TextColor;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.world.DifficultyInstance;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.SpawnGroupData;
import net.minecraft.world.entity.npc.villager.AbstractVillager;
import net.minecraft.world.entity.npc.villager.Villager;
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
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);

    @Unique
    private static final EntityDataAccessor<String> FIRST_NAME_DATA =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.STRING);

    @Unique
    private static final EntityDataAccessor<String> SURNAME_DATA =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.STRING);

    @Unique
    private static final EntityDataAccessor<Integer> VARIANT_DATA =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);

    @Unique
    private boolean villagergender$genderInitialized = false;

    @Unique
    private final VillagerFamilyData villagergender$familyData = new VillagerFamilyData();

    protected VillagerMixin(EntityType<? extends AbstractVillager> entityType, Level level) {
        super(entityType, level);
    }

    // Step 2: Register synchronized gender data (0 = MALE, 1 = FEMALE)
    @Inject(method = "defineSynchedData", at = @At("TAIL"))
    private void villagergender$defineGenderData(SynchedEntityData.Builder builder, CallbackInfo ci) {
        builder.define(GENDER_DATA, Gender.MALE.id());
        builder.define(FIRST_NAME_DATA, "");
        builder.define(SURNAME_DATA, "");
        builder.define(VARIANT_DATA, 0);
    }

    // Step 3: Assign random gender & matching first name & surname ONCE on initial spawn
    @Inject(method = "finalizeSpawn", at = @At("TAIL"))
    private void villagergender$assignGenderOnFirstSpawn(
            ServerLevelAccessor level,
            DifficultyInstance difficulty,
            EntitySpawnReason spawnReason,
            SpawnGroupData spawnData,
            CallbackInfoReturnable<SpawnGroupData> cir
    ) {
        if (!this.villagergender$genderInitialized) {
            boolean isFemale = this.getRandom().nextDouble() < VillagerGenderMod.FEMALE_SPAWN_CHANCE;
            Gender assigned = isFemale ? Gender.FEMALE : Gender.MALE;
            this.villagergender$setGender(assigned);
            if (this.villagergender$getFirstName().isEmpty()) {
                this.villagergender$setFirstName(VillagerGenderNames.pickName(assigned, this.getRandom()));
            }
            if (this.villagergender$getSurname().isEmpty()) {
                this.villagergender$setSurname(VillagerGenderNames.pickSurname(this.getRandom()));
            }
            int count = assigned.isFemale() ? 4 : 3;
            this.villagergender$setVariantIndex(Math.floorMod(this.getUUID().hashCode(), count));
        }
    }

    // Step 4a: Persist gender, names, variant & family tree via ValueOutput API
    @Inject(method = "addAdditionalSaveData", at = @At("TAIL"))
    private void villagergender$saveGender(ValueOutput output, CallbackInfo ci) {
        output.putInt(VillagerGenderMod.NBT_GENDER_KEY, this.villagergender$getGender().id());
        String firstName = this.villagergender$getFirstName();
        if (!firstName.isEmpty()) {
            output.putString(VillagerGenderMod.NBT_NAME_KEY, firstName);
        }
        String surname = this.villagergender$getSurname();
        if (!surname.isEmpty()) {
            output.putString(VillagerGenderMod.NBT_SURNAME_KEY, surname);
        }
        output.putInt(VillagerGenderMod.NBT_GENDER_KEY + "Variant", this.villagergender$getVariantIndex());
        this.villagergender$familyData.save(output);
    }

    // Step 4b: Restore metadata via ValueInput API (deterministic UUID backfill for old worlds)
    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void villagergender$loadGender(ValueInput input, CallbackInfo ci) {
        int stored = input.getIntOr(VillagerGenderMod.NBT_GENDER_KEY, -1);
        if (stored == 0 || stored == 1) {
            this.villagergender$setGender(Gender.fromId(stored));
        } else if (!this.villagergender$genderInitialized) {
            boolean isFemale = Math.floorMod(this.getUUID().hashCode(), 100) < (VillagerGenderMod.FEMALE_SPAWN_CHANCE * 100);
            this.villagergender$setGender(isFemale ? Gender.FEMALE : Gender.MALE);
        }
        String storedName = input.getStringOr(VillagerGenderMod.NBT_NAME_KEY, "");
        if (!storedName.isEmpty()) {
            this.villagergender$setFirstName(storedName);
        } else {
            this.villagergender$setFirstName(VillagerGenderNames.pickName(this.villagergender$getGender(), this.getRandom()));
        }
        String storedSurname = input.getStringOr(VillagerGenderMod.NBT_SURNAME_KEY, "");
        if (!storedSurname.isEmpty()) {
            this.villagergender$setSurname(storedSurname);
        } else {
            this.villagergender$setSurname(VillagerGenderNames.pickSurname(this.getRandom()));
        }
        int fallbackVar = Math.floorMod(this.getUUID().hashCode(), this.villagergender$getGender().isFemale() ? 4 : 3);
        this.villagergender$setVariantIndex(input.getIntOr(VillagerGenderMod.NBT_GENDER_KEY + "Variant", fallbackVar));
        this.villagergender$familyData.load(input);
    }

    // Step 7: Apply name format (first_last_symbol) and optional gender tint
    @Inject(method = "getName", at = @At("RETURN"), cancellable = true)
    private void villagergender$appendGenderSymbol(CallbackInfoReturnable<Component> cir) {
        Component base = cir.getReturnValue();
        if (base == null) return;
        Gender gender = this.villagergender$getGender();
        String firstName = this.villagergender$getFirstName();
        String fullLabel = firstName;
        String surname = this.villagergender$getSurname();
        if (!surname.isEmpty()) fullLabel = fullLabel + " " + surname;
        Component resolved = (!this.hasCustomName() && !fullLabel.isEmpty())
                ? Component.literal(fullLabel)
                : base;
        String suffix = " " + gender.symbol();
        if (!resolved.getString().endsWith(suffix)) {
            resolved = resolved.copy().append(suffix);
        }
        int rgb = gender.isFemale() ? VillagerGenderMod.FEMALE_NAMETAG_COLOR : VillagerGenderMod.MALE_NAMETAG_COLOR;
        resolved = resolved.copy().withStyle(Style.EMPTY.withColor(TextColor.fromRgb(rgb)));
        cir.setReturnValue(resolved);
    }

    // Dynamic voice pitch scaling (female boost, baby soft pitch, per-villager UUID jitter)
    @Inject(method = "getVoicePitch", at = @At("RETURN"), cancellable = true)
    private void villagergender$femaleVoicePitch(CallbackInfoReturnable<Float> cir) {
        float pitch = cir.getReturnValue();
        if (this.villagergender$getGender().isFemale()) {
            pitch *= VillagerGenderMod.FEMALE_VOICE_PITCH_SCALE;
        }
        if (this.isBaby()) {
            pitch *= 1.12F;
        }
        int jitterBucket = Math.floorMod(this.getUUID().hashCode(), 13) - 6;
        pitch *= 1.0F + (jitterBucket * 0.01F);
        cir.setReturnValue(Math.max(0.65F, Math.min(1.90F, pitch)));
    }

    @Override
    @Unique
    public Gender villagergender$getGender() {
        if (!this.villagergender$genderInitialized && !this.level().isClientSide()) {
            this.villagergender$ensureGenderInitialized();
        }
        return Gender.fromId(this.entityData.get(GENDER_DATA));
    }

    @Override
    @Unique
    public void villagergender$setGender(Gender gender) {
        this.entityData.set(GENDER_DATA, gender.id());
        this.villagergender$genderInitialized = true;
    }

    @Override
    @Unique
    public boolean villagergender$isGenderInitialized() {
        return this.villagergender$genderInitialized;
    }

    @Override
    @Unique
    public void villagergender$ensureGenderInitialized() {
        if (this.villagergender$genderInitialized) {
            return;
        }
        boolean isFemale = Math.floorMod(this.getUUID().hashCode(), 100) < (VillagerGenderMod.FEMALE_SPAWN_CHANCE * 100);
        Gender assigned = isFemale ? Gender.FEMALE : Gender.MALE;
        this.villagergender$setGender(assigned);
        if (this.villagergender$getFirstName().isEmpty()) {
            this.villagergender$setFirstName(VillagerGenderNames.pickName(assigned, this.getRandom()));
        }
        if (this.villagergender$getSurname().isEmpty()) {
            this.villagergender$setSurname(VillagerGenderNames.pickSurname(this.getRandom()));
        }
        int count = assigned.isFemale() ? 4 : 3;
        this.villagergender$setVariantIndex(Math.floorMod(this.getUUID().hashCode(), count));
    }

    @Override
    @Unique
    public String villagergender$getFirstName() {
        return this.entityData.get(FIRST_NAME_DATA);
    }

    @Override
    @Unique
    public void villagergender$setFirstName(String name) {
        this.entityData.set(FIRST_NAME_DATA, name == null ? "" : name);
    }

    @Override
    @Unique
    public String villagergender$getSurname() {
        return this.entityData.get(SURNAME_DATA);
    }

    @Override
    @Unique
    public void villagergender$setSurname(String surname) {
        this.entityData.set(SURNAME_DATA, surname == null ? "" : surname);
    }

    @Override
    @Unique
    public int villagergender$getVariantIndex() {
        return this.entityData.get(VARIANT_DATA);
    }

    @Override
    @Unique
    public void villagergender$setVariantIndex(int index) {
        this.entityData.set(VARIANT_DATA, Math.max(0, index));
    }

    @Override
    @Unique
    public VillagerFamilyData villagergender$getFamilyData() {
        return this.villagergender$familyData;
    }
}
