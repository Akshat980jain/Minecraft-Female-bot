package com.example.golemfamily.mixin;

import com.example.golemfamily.GolemAlloyRegistry;
import com.example.golemfamily.GolemFamilyMod;
import com.example.golemfamily.data.GolemFamilyData;
import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemJobRole;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import com.example.golemfamily.data.MutationTrait;
import com.example.golemfamily.economy.VillageResourceLedger;
import com.example.golemfamily.worker.GolemWorkerEngine;
import com.example.golemfamily.worker.GolemWorkerTaskManager;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.NonNullList;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.ContainerHelper;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.LevelResource;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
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
    private static final Identifier IRON_INGOT_ID = Identifier.parse("minecraft:iron_ingot");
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

    // Worker job & 54-slot chest cargo state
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
    private void gf$saveState(ValueOutput output) {
        output.putInt("GolemGender", golemfamily$getGender().getCode());
        output.putBoolean("GolemGenderInit", gfGenderInitialized);
        output.putInt("GolemStage", golemfamily$getLifeStage().ordinal());
        output.putString("GolemSize", golemfamily$getSize().id);
        output.putString("GolemOre", golemfamily$getOre().id);
        output.putInt("GolemPregnancy", golemfamily$getPregnancyTicks());
        output.putInt("GolemAge", gfAgeTicks);
        output.putString("GolemFamilyId", gfFamilyId == null ? "Oakridge" : gfFamilyId);
        output.putString("GolemMutation", gfMutation == null ? MutationTrait.NONE.name() : gfMutation.name());
        output.putString("GolemParentA", gfParentA == null ? "" : gfParentA.toString());
        output.putString("GolemParentB", gfParentB == null ? "" : gfParentB.toString());
        output.putString("GolemMate", gfMate == null ? "" : gfMate.toString());
        output.putString("GolemPendingFather", gfPendingFather == null ? "" : gfPendingFather.toString());
        output.putBoolean("GolemPoppy", gfPoppyOffering);
        output.putInt("GolemPoppyTimer", gfPoppyTimer);
        output.putString("GolemJobRole", golemfamily$getJobRole().id);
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
        output.putString("GolemCargoFacing", gfCargoFacing == null ? "north" : gfCargoFacing.getName());
        ContainerHelper.saveAllItems(output, gfCargoItems);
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
    private void gf$loadState(ValueInput input) {
        IronGolem self = (IronGolem) (Object) this;
        boolean hasInit = input.getBooleanOr("GolemGenderInit", false);
        if (hasInit) {
            int g = input.getIntOr("GolemGender", 0);
            golemfamily$setGender(GolemGender.fromCode(g));
        } else {
            gf$ensureInitialized(self);
        }
        int stageIdx = input.getIntOr("GolemStage", GolemLifeStage.ADULT.ordinal());
        GolemLifeStage[] stages = GolemLifeStage.values();
        GolemLifeStage loadedStage = stages[Math.max(0, Math.min(stages.length - 1, stageIdx))];
        GolemSize loadedSize = GolemSize.fromId(input.getStringOr("GolemSize", GolemSize.REGULAR.id));
        GolemOre loadedOre = GolemOre.fromId(input.getStringOr("GolemOre", GolemOre.IRON.id));
        self.getEntityData().set(GF_STAGE, loadedStage.ordinal());
        self.getEntityData().set(GF_SIZE, loadedSize.ordinal());
        self.getEntityData().set(GF_ORE, loadedOre.ordinal());
        gf$applyStats(self, loadedStage, loadedSize, loadedOre, false, false);
        golemfamily$setPregnancyTicks(input.getIntOr("GolemPregnancy", 0));
        gfAgeTicks = input.getIntOr("GolemAge", 0);
        String fam = input.getStringOr("GolemFamilyId", "Oakridge");
        gfFamilyId = (fam == null || fam.isEmpty()) ? "Oakridge" : fam;
        String mut = input.getStringOr("GolemMutation", "NONE");
        try {
            gfMutation = MutationTrait.valueOf(mut);
        } catch (IllegalArgumentException ignored) {
            gfMutation = MutationTrait.NONE;
        }
        gfParentA = gf$parseUuid(input.getStringOr("GolemParentA", ""));
        gfParentB = gf$parseUuid(input.getStringOr("GolemParentB", ""));
        gfMate = gf$parseUuid(input.getStringOr("GolemMate", ""));
        gfPendingFather = gf$parseUuid(input.getStringOr("GolemPendingFather", ""));
        gfPoppyOffering = input.getBooleanOr("GolemPoppy", false);
        gfPoppyTimer = input.getIntOr("GolemPoppyTimer", 0);
        self.getEntityData().set(GF_JOB, GolemJobRole.fromId(input.getStringOr("GolemJobRole", "guardian")).ordinal());
        gfWorkerActive = input.getBooleanOr("GolemWorkerActive", false);
        gfWorkRadius = Math.max(16, Math.min(32, input.getIntOr("GolemWorkRadius", 24)));
        gfTargetY = input.getIntOr("GolemTargetY", Integer.MIN_VALUE);
        gfWorkAnchor = gf$decodePos(input.getStringOr("GolemAnchor", ""));
        gfRouteStart = gf$decodePos(input.getStringOr("GolemRouteStart", ""));
        gfRouteEnd = gf$decodePos(input.getStringOr("GolemRouteEnd", ""));
        gfHaulPhase = input.getIntOr("GolemHaulPhase", GolemWorkerEngine.HAUL_IDLE);
        gfHaulSource = gf$decodePos(input.getStringOr("GolemHaulSource", ""));
        gfHaulDest = gf$decodePos(input.getStringOr("GolemHaulDest", ""));
        gfOwnerPlayer = gf$parseUuid(input.getStringOr("GolemOwner", ""));
        gfCargoDouble = input.getBooleanOr("GolemCargoDouble", false);
        gfCargoTrapped = input.getBooleanOr("GolemCargoTrapped", false);
        String faceRaw = input.getStringOr("GolemCargoFacing", "north");
        Direction parsedFace = Direction.byName(faceRaw);
        gfCargoFacing = (parsedFace != null && parsedFace.getAxis().isHorizontal()) ? parsedFace : Direction.NORTH;
        for (int i = 0; i < gfCargoItems.size(); i++) gfCargoItems.set(i, ItemStack.EMPTY);
        ContainerHelper.loadAllItems(input, gfCargoItems);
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
    private void gf$addSaveData(ValueOutput output, CallbackInfo ci) {
        gf$saveState(output);
    }

    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void gf$readSaveData(ValueInput input, CallbackInfo ci) {
        gf$loadState(input);
    }

    @Unique
    private void gf$ensureInitialized(IronGolem self) {
        if (gfGenderInitialized) return;
        GolemGender assigned = GolemFamilyData.assignDeterministic(self.getUUID());
        golemfamily$setGender(assigned);
    }

    @Unique
    private static void gf$notify(Player player, String message) {
        if (player != null) {
            player.sendOverlayMessage(Component.literal(message));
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
                GolemJobRole nextRole = golemfamily$getJobRole().next();
                golemfamily$setJobRole(nextRole);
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
                gf$notify(player, golemfamily$getOre().displayName + " Golem job → " + nextRole.displayName
                        + (nextRole == GolemJobRole.HAULER ? " (click chest → destination!)" : nextRole == GolemJobRole.LEVELER ? " (r=" + gfWorkRadius + ", y=" + gfTargetY + ")" : nextRole == GolemJobRole.MASON ? " (auto-repairing craters!)" : ""));
            }
            cir.setReturnValue(InteractionResult.SUCCESS);
            return;
        }

        // Sneak + right-click with Iron Ingot deposits into Shared Village Resource Ledger
        if (true && player.isShiftKeyDown() && stack.is(Items.IRON_INGOT)) {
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
        if (true && stack.is(Items.POPPY)) {
            if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                if (golemfamily$getLifeStage() != GolemLifeStage.ADULT) {
                    gf$notify(player, "Only adult iron golems can breed.");
                    cir.setReturnValue(InteractionResult.SUCCESS);
                    return;
                }
                if (golemfamily$getPregnancyTicks() > 0) {
                    int secsLeft = Math.max(1, golemfamily$getPregnancyTicks() / 20);
                    gf$notify(player, "This female golem is already pregnant (" + secsLeft + "s left).");
                    cir.setReturnValue(InteractionResult.SUCCESS);
                    return;
                }
                golemfamily$setPoppyOffering(true);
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
        GolemOre activeOre = golemfamily$getOre();
        if (activeOre != GolemOre.IRON && stack.is(activeOre.getRepairItem())) {
            if (golemfamily$getLifeStage() == GolemLifeStage.BABY) {
                if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                    gfAgeTicks += 2400;
                    if (!player.getAbilities().instabuild) {
                        stack.shrink(1);
                    }
                    serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, self.getX(), self.getY() + 1.2, self.getZ(), 6, 0.25, 0.25, 0.25, 0.05);
                    if (gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS) {
                        golemfamily$setLifeStage(GolemLifeStage.ADULT);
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
                    serverLevel.sendParticles(ParticleTypes.WAX_ON, self.getX(), self.getY() + 1.3 * golemfamily$getSize().renderScale, self.getZ(), 8, 0.35, 0.35, 0.35, 0.04);
                    self.playSound(SoundEvents.IRON_GOLEM_REPAIR, 1.0f, 1.0f + (serverLevel.getRandom().nextFloat() - 0.5f) * 0.2f);
                    gf$notify(player, "Repaired " + activeOre.displayName + " Golem (" + Math.round(self.getHealth()) + "/" + Math.round(self.getMaxHealth()) + " HP)");
                }
                cir.setReturnValue(InteractionResult.SUCCESS);
                return;
            }
        }

        // Extended #2: Iron ingot accelerates iron baby growth
        if (true && stack.is(Items.IRON_INGOT) && golemfamily$getLifeStage() == GolemLifeStage.BABY) {
            if (!self.level().isClientSide() && self.level() instanceof ServerLevel serverLevel) {
                gfAgeTicks += 2400;
                if (!player.getAbilities().instabuild) {
                    stack.shrink(1);
                }
                serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, self.getX(), self.getY() + 1.2, self.getZ(), 6, 0.25, 0.25, 0.25, 0.05);
                if (gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS) {
                    golemfamily$setLifeStage(GolemLifeStage.ADULT);
                    gf$notify(player, "Baby golem grew into an adult " + golemfamily$getGender().name() + " golem!");
                } else {
                    int pct = Math.min(99, (gfAgeTicks * 100) / Math.max(1, GolemFamilyMod.GROWTH_DURATION_TICKS));
                    gf$notify(player, "Baby golem growth boosted (" + pct + "%).");
                }
            }
            cir.setReturnValue(InteractionResult.SUCCESS);
            return;
        }

        // Extended #13: Adoption via name tag for orphan baby golems
        if (true && stack.is(Items.NAME_TAG) && golemfamily$getLifeStage() == GolemLifeStage.BABY && gfParentA == null) {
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
        if (golemfamily$getOre().fireImmune && self.isOnFire()) {
            self.clearFire();
        }
        GolemLifeStage stage = golemfamily$getLifeStage();
        if (stage == GolemLifeStage.BABY && gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS) {
            golemfamily$setLifeStage(GolemLifeStage.ADULT);
        } else if (stage == GolemLifeStage.ADULT && gfAgeTicks >= GolemFamilyMod.GROWTH_DURATION_TICKS * 12) {
            golemfamily$setLifeStage(GolemLifeStage.ELDER);
        }
        // Distinct ore ambient particle aura, village/weather buff & melee swing power
        com.example.golemfamily.GolemOrePowers.tickAndCombat(
                serverLevel, self, golemfamily$getOre(), golemfamily$getSize(), golemfamily$getLifeStage(), gfAgeTicks
        );
        // Physically animated Hauler / Mason / Village Leveler AI
        GolemWorkerEngine.tickWorker(serverLevel, self, this, gfAgeTicks);
        // Elder golems remain permanent veteran village defenders and are never silently discarded.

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
        int preg = golemfamily$getPregnancyTicks();
        if (true && preg > 0) {
            if (preg % 100 == 0) {
                serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, self.getX(), self.getY() + 2.0, self.getZ(), 2, 0.3, 0.2, 0.3, 0.02);
            }
            if (preg == 1) {
                gf$birthBaby(serverLevel, self, gfPendingFather);
                gfPendingFather = null;
            }
            golemfamily$setPregnancyTicks(preg - 1);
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
            o.golemfamily$ensureInitialized();
            if (!o.golemfamily$hasPoppyOffering()) continue;
            if (o.golemfamily$getLifeStage() != GolemLifeStage.ADULT) continue;
            if (o.golemfamily$getPregnancyTicks() > 0) {
                lastReject = "Nearby partner golem is already pregnant.";
                continue;
            }
            if (o.golemfamily$getGender() == golemfamily$getGender()) {
                lastReject = "Same gender (both " + golemfamily$getGender().name() + ") — need one Male and one Female golem.";
                continue;
            }
            if (true
                    && GolemFamilyData.areCloseRelatives(this, self.getUUID(), o, other.getUUID())) {
                lastReject = "Blocked by inbreeding prevention (parents/children/siblings).";
                continue;
            }

            if (true) {
                boolean creativeBypass = true && player != null && player.getAbilities().instabuild;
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
                        return "Need " + cost + " iron ingots to breed (ledger: " + inLedger + ", inventory: " + inInv + "). Sneak+click a golem with iron or run /golemfamily ledger add " + cost;
                    }
                }
            }

            boolean selfIsFemale = golemfamily$getGender() == GolemGender.FEMALE;
            IronGolem motherEntity = selfIsFemale ? self : other;
            IronGolem fatherEntity = selfIsFemale ? other : self;
            IronGolemFamilyAccess mother = (IronGolemFamilyAccess) motherEntity;
            IronGolemFamilyAccess father = (IronGolemFamilyAccess) fatherEntity;

            golemfamily$setPoppyOffering(false);
            o.golemfamily$setPoppyOffering(false);
            gfPoppyTimer = 0;
            mother.golemfamily$setMate(fatherEntity.getUUID());
            father.golemfamily$setMate(motherEntity.getUUID());

            if (true && GolemFamilyMod.PREGNANCY_DURATION_TICKS > 0) {
                mother.golemfamily$setPendingFather(fatherEntity.getUUID());
                mother.golemfamily$setPregnancyTicks(GolemFamilyMod.PREGNANCY_DURATION_TICKS);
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
        GolemGender needed = golemfamily$getGender() == GolemGender.FEMALE ? GolemGender.MALE : GolemGender.FEMALE;
        return golemfamily$getGender().name() + " golem accepted poppy! Offer a poppy to an adult " + needed.name() + " golem within 16 blocks.";
    }

    @Unique
    private static void gf$applyMaxHealth(IronGolem golem, GolemLifeStage stage, boolean scaleExistingRatio, boolean refillFull) {
        IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
        gf$applyStats(golem, stage, access.golemfamily$getSize(), access.golemfamily$getOre(), scaleExistingRatio, refillFull);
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
        double targetMaxHp = Math.max(20.0, Math.round(stage.maxHealth * size.healthMult * ore.healthMult));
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
        IronGolem baby = EntityTypes.IRON_GOLEM.create(level, EntitySpawnReason.BREEDING);
        if (baby == null) return;
        baby.snapTo(mother.getX() + 0.4, mother.getY(), mother.getZ() + 0.4, 0.0f, 0.0f);
        IronGolemFamilyAccess bAccess = (IronGolemFamilyAccess) baby;
        IronGolemFamilyAccess mAccess = (IronGolemFamilyAccess) mother;
        IronGolemFamilyAccess fAccess = (fatherId != null && level.getEntity(fatherId) instanceof IronGolem father)
                ? (IronGolemFamilyAccess) father
                : null;

        GolemOre motherOre = mAccess.golemfamily$getOre();
        GolemOre fatherOre = fAccess != null ? fAccess.golemfamily$getOre() : motherOre;
        GolemOre babyOre = motherOre == fatherOre
                ? motherOre
                : (level.getRandom().nextBoolean() ? motherOre : fatherOre);

        GolemSize motherSize = mAccess.golemfamily$getSize();
        GolemSize fatherSize = fAccess != null ? fAccess.golemfamily$getSize() : motherSize;
        int avgOrd = (int) Math.round((motherSize.ordinal() + fatherSize.ordinal()) / 2.0);
        int sizeRoll = level.getRandom().nextInt(10);
        int babySizeOrd = sizeRoll == 0 ? avgOrd - 1 : (sizeRoll == 9 ? avgOrd + 1 : avgOrd);
        GolemSize babySize = GolemSize.fromOrdinalSafe(babySizeOrd);

        GolemGender rolledGender = level.getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                ? GolemGender.FEMALE
                : GolemGender.MALE;
        bAccess.golemfamily$setGender(rolledGender);
        bAccess.golemfamily$setOre(babyOre);
        bAccess.golemfamily$setSize(babySize);
        bAccess.golemfamily$setLifeStage(GolemLifeStage.BABY);
        bAccess.golemfamily$setAgeTicks(0);
        bAccess.golemfamily$setParents(mother.getUUID(), fatherId);
        bAccess.golemfamily$setFamilyId(mAccess.golemfamily$getFamilyId());
        bAccess.golemfamily$setMutationTrait(GolemFamilyData.rollMutation(new Random()));
        gf$applyStats(baby, GolemLifeStage.BABY, babySize, babyOre, false, true);
        level.addFreshEntity(baby);
        if (true) {
            level.sendParticles(ParticleTypes.CHERRY_LEAVES, mother.getX(), mother.getY() + 1.5, mother.getZ(), 18, 0.5, 0.5, 0.5, 0.06);
            mother.playSound(SoundEvents.ANVIL_USE, 0.7f, 1.35f);
            for (ServerPlayer nearby : level.getPlayers(p -> p.distanceToSqr(mother) <= 256.0)) {
                nearby.sendOverlayMessage(Component.literal(
                        "A baby " + babySize.displayName + " " + babyOre.displayName + " Golem (" + bAccess.golemfamily$getGender().name() + ") was born!"
                ));
            }
        }
    }

    @Override public GolemGender golemfamily$getGender() {
        IronGolem self = (IronGolem) (Object) this;
        if (!gfGenderInitialized && !self.level().isClientSide()) {
            gf$ensureInitialized(self);
        }
        return GolemGender.fromCode(self.getEntityData().get(GF_GENDER));
    }
    @Override public void golemfamily$setGender(GolemGender gender) {
        ((IronGolem) (Object) this).getEntityData().set(GF_GENDER, gender.getCode());
        this.gfGenderInitialized = true;
    }
    @Override public boolean golemfamily$isGenderInitialized() { return gfGenderInitialized; }
    @Override public void golemfamily$ensureInitialized() { gf$ensureInitialized((IronGolem) (Object) this); }
    @Override public GolemLifeStage golemfamily$getLifeStage() {
        int idx = ((IronGolem) (Object) this).getEntityData().get(GF_STAGE);
        GolemLifeStage[] values = GolemLifeStage.values();
        return values[Math.max(0, Math.min(values.length - 1, idx))];
    }
    @Override public void golemfamily$setLifeStage(GolemLifeStage stage) {
        IronGolem self = (IronGolem) (Object) this;
        GolemLifeStage prev = golemfamily$getLifeStage();
        self.getEntityData().set(GF_STAGE, stage.ordinal());
        gf$applyStats(self, stage, golemfamily$getSize(), golemfamily$getOre(), prev != stage, false);
    }
    @Override public GolemSize golemfamily$getSize() {
        return GolemSize.fromOrdinalSafe(((IronGolem) (Object) this).getEntityData().get(GF_SIZE));
    }
    @Override public void golemfamily$setSize(GolemSize size) {
        IronGolem self = (IronGolem) (Object) this;
        GolemSize safe = size == null ? GolemSize.REGULAR : size;
        GolemSize prev = golemfamily$getSize();
        self.getEntityData().set(GF_SIZE, safe.ordinal());
        gf$applyStats(self, golemfamily$getLifeStage(), safe, golemfamily$getOre(), prev != safe, false);
    }
    @Override public GolemOre golemfamily$getOre() {
        return GolemOre.fromOrdinalSafe(((IronGolem) (Object) this).getEntityData().get(GF_ORE));
    }
    @Override public void golemfamily$setOre(GolemOre ore) {
        IronGolem self = (IronGolem) (Object) this;
        GolemOre safe = ore == null ? GolemOre.IRON : ore;
        GolemOre prev = golemfamily$getOre();
        self.getEntityData().set(GF_ORE, safe.ordinal());
        gf$applyStats(self, golemfamily$getLifeStage(), golemfamily$getSize(), safe, prev != safe, false);
    }
    @Override public String golemfamily$getFamilyId() { return gfFamilyId; }
    @Override public void golemfamily$setFamilyId(String familyId) { this.gfFamilyId = familyId; }
    @Override public MutationTrait golemfamily$getMutationTrait() { return gfMutation; }
    @Override public void golemfamily$setMutationTrait(MutationTrait trait) { this.gfMutation = trait; }
    @Override public UUID golemfamily$getParentA() { return gfParentA; }
    @Override public UUID golemfamily$getParentB() { return gfParentB; }
    @Override public void golemfamily$setParents(UUID parentA, UUID parentB) {
        this.gfParentA = parentA;
        this.gfParentB = parentB;
    }
    @Override public UUID golemfamily$getMate() { return gfMate; }
    @Override public void golemfamily$setMate(UUID mate) { this.gfMate = mate; }
    @Override public int golemfamily$getPregnancyTicks() {
        return ((IronGolem) (Object) this).getEntityData().get(GF_PREGNANCY);
    }
    @Override public void golemfamily$setPregnancyTicks(int ticks) {
        ((IronGolem) (Object) this).getEntityData().set(GF_PREGNANCY, Math.max(0, ticks));
    }
    @Override public int golemfamily$getAgeTicks() { return gfAgeTicks; }
    @Override public void golemfamily$setAgeTicks(int ticks) { this.gfAgeTicks = Math.max(0, ticks); }
    @Override public boolean golemfamily$hasPoppyOffering() { return gfPoppyOffering; }
    @Override public void golemfamily$setPoppyOffering(boolean value) {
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

    @Override public int golemfamily$getPoppyTimer() { return gfPoppyTimer; }
    @Override public void golemfamily$setPendingFather(UUID fatherId) { this.gfPendingFather = fatherId; }

    @Override public GolemJobRole golemfamily$getJobRole() {
        return GolemJobRole.fromOrdinalSafe(((IronGolem) (Object) this).getEntityData().get(GF_JOB));
    }
    @Override public void golemfamily$setJobRole(GolemJobRole role) {
        GolemJobRole safe = role == null ? GolemJobRole.GUARDIAN : role;
        ((IronGolem) (Object) this).getEntityData().set(GF_JOB, safe.ordinal());
    }
    @Override public boolean golemfamily$isWorkerActive() { return gfWorkerActive; }
    @Override public void golemfamily$setWorkerActive(boolean active) { this.gfWorkerActive = active; }
    @Override public int golemfamily$getWorkTimer() { return gfWorkTimer; }
    @Override public void golemfamily$setWorkTimer(int ticks) { this.gfWorkTimer = Math.max(0, ticks); }
    @Override public BlockPos golemfamily$getWorkAnchor() { return gfWorkAnchor; }
    @Override public int golemfamily$getTargetY() { return gfTargetY; }
    @Override public int golemfamily$getWorkRadius() { return Math.max(16, Math.min(32, gfWorkRadius)); }
    @Override public void golemfamily$setWorkAnchor(BlockPos pos, int targetY, int radius) {
        this.gfWorkAnchor = pos == null ? null : pos.immutable();
        this.gfTargetY = targetY;
        this.gfWorkRadius = Math.max(16, Math.min(32, radius));
    }
    @Override public BlockPos golemfamily$getRouteStart() { return gfRouteStart; }
    @Override public BlockPos golemfamily$getRouteEnd() { return gfRouteEnd; }
    @Override public void golemfamily$setMasonRoute(BlockPos start, BlockPos end) {
        this.gfRouteStart = start == null ? null : start.immutable();
        this.gfRouteEnd = end == null ? null : end.immutable();
    }
    @Override public void golemfamily$clearMasonRoute() {
        this.gfRouteStart = null;
        this.gfRouteEnd = null;
    }
    @Override public int golemfamily$getHaulPhase() { return gfHaulPhase; }
    @Override public void golemfamily$setHaulPhase(int phase) { this.gfHaulPhase = phase; }
    @Override public BlockPos golemfamily$getHaulSource() { return gfHaulSource; }
    @Override public BlockPos golemfamily$getHaulDest() { return gfHaulDest; }
    @Override public UUID golemfamily$getOwnerPlayer() { return gfOwnerPlayer; }
    @Override public void golemfamily$assignHaulTask(BlockPos source, BlockPos dest, UUID ownerPlayer) {
        this.gfHaulSource = source == null ? null : source.immutable();
        this.gfHaulDest = dest == null ? null : dest.immutable();
        this.gfOwnerPlayer = ownerPlayer;
        this.gfHaulPhase = GolemWorkerEngine.HAUL_TO_SOURCE;
        this.gfWorkTimer = 0;
    }
    @Override public void golemfamily$clearHaulTask() {
        this.gfHaulSource = null;
        this.gfHaulDest = null;
        this.gfHaulPhase = GolemWorkerEngine.HAUL_IDLE;
        this.gfWorkTimer = 0;
    }
    @Override public NonNullList<ItemStack> golemfamily$getCargoItems() { return gfCargoItems; }
    @Override public boolean golemfamily$isCargoDouble() { return gfCargoDouble; }
    @Override public boolean golemfamily$isCargoTrapped() { return gfCargoTrapped; }
    @Override public Direction golemfamily$getCargoFacing() { return gfCargoFacing == null ? Direction.NORTH : gfCargoFacing; }
    @Override public void golemfamily$setCargoMeta(boolean isDouble, boolean isTrapped, Direction facing) {
        this.gfCargoDouble = isDouble;
        this.gfCargoTrapped = isTrapped;
        this.gfCargoFacing = (facing != null && facing.getAxis().isHorizontal()) ? facing : Direction.NORTH;
    }
}
