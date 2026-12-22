package com.example.golemfamily;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import com.example.golemfamily.economy.VillageResourceLedger;
import com.example.golemfamily.village.GolemVillagePlacer;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.level.storage.LevelResource;
import net.minecraft.world.phys.AABB;
import java.util.Comparator;

public final class GolemFamilyCommand {
    private static final Identifier IRON_INGOT_ID = Identifier.parse("minecraft:iron_ingot");

    private GolemFamilyCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("golemfamily")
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
                            a.golemfamily$ensureInitialized();
                            String msg = String.format(
                                    "Golem: %s | Stage: %s | Family: %s | Mutation: %s | Poppy: %s (%dt) | Pregnant: %dt | Parents: %s/%s | Ledger[%s]: %d iron",
                                    a.golemfamily$getGender().name(),
                                    a.golemfamily$getLifeStage().name(),
                                    a.golemfamily$getFamilyId(),
                                    a.golemfamily$getMutationTrait().name(),
                                    a.golemfamily$hasPoppyOffering(),
                                    a.golemfamily$getPoppyTimer(),
                                    a.golemfamily$getPregnancyTicks(),
                                    a.golemfamily$getParentA() == null ? "none" : "set",
                                    a.golemfamily$getParentB() == null ? "none" : "set",
                                    key,
                                    iron
                            );
                            src.sendSuccess(() -> Component.literal(msg), false);
                            return 1;
                        }))
                .then(Commands.literal("spawn")
                        .then(Commands.argument("variant", StringArgumentType.word())
                                .executes(ctx -> {
                                    String variant = StringArgumentType.getString(ctx, "variant").toLowerCase();
                                    CommandSourceStack src = ctx.getSource();
                                    IronGolem golem = EntityTypes.IRON_GOLEM.create(src.getLevel(), EntitySpawnReason.COMMAND);
                                    if (golem == null) return 0;
                                    golem.snapTo(src.getPosition().x, src.getPosition().y, src.getPosition().z, 0.0f, 0.0f);
                                    IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
                                    if ("female".equals(variant)) {
                                        access.golemfamily$setGender(GolemGender.FEMALE);
                                        access.golemfamily$setLifeStage(GolemLifeStage.ADULT);
                                    } else if ("baby".equals(variant) || "baby_female".equals(variant) || "baby_male".equals(variant)) {
                                        GolemGender babyGender = "baby_female".equals(variant)
                                                ? GolemGender.FEMALE
                                                : ("baby_male".equals(variant)
                                                        ? GolemGender.MALE
                                                        : (src.getLevel().getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                                                                ? GolemGender.FEMALE
                                                                : GolemGender.MALE));
                                        access.golemfamily$setGender(babyGender);
                                        access.golemfamily$setLifeStage(GolemLifeStage.BABY);
                                        access.golemfamily$setAgeTicks(0);
                                        golem.setHealth((float) GolemLifeStage.BABY.maxHealth);
                                    } else {
                                        access.golemfamily$setGender(GolemGender.MALE);
                                        access.golemfamily$setLifeStage(GolemLifeStage.ADULT);
                                    }
                                    src.getLevel().addFreshEntity(golem);
                                    src.sendSuccess(() -> Component.literal("Spawned " + access.golemfamily$getGender().name() + " " + access.golemfamily$getLifeStage().name() + " iron golem."), false);
                                    return 1;
                                })))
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
                                    if ("female".equals(val)) a.golemfamily$setGender(GolemGender.FEMALE);
                                    else if ("male".equals(val)) a.golemfamily$setGender(GolemGender.MALE);
                                    else if ("baby".equals(val)) { a.golemfamily$setLifeStage(GolemLifeStage.BABY); a.golemfamily$setAgeTicks(0); }
                                    else if ("adult".equals(val)) a.golemfamily$setLifeStage(GolemLifeStage.ADULT);
                                    else if ("elder".equals(val)) a.golemfamily$setLifeStage(GolemLifeStage.ELDER);
                                    else {
                                        src.sendFailure(Component.literal("Use: male, female, baby, adult, or elder."));
                                        return 0;
                                    }
                                    src.sendSuccess(() -> Component.literal("Updated golem: " + a.golemfamily$getGender().name() + " / " + a.golemfamily$getLifeStage().name()), false);
                                    return 1;
                                })))
                .then(Commands.literal("village")
                        .executes(ctx -> {
                            CommandSourceStack src = ctx.getSource();
                            boolean placed = GolemVillagePlacer.tryTriggerNear(src.getLevel(), net.minecraft.core.BlockPos.containing(src.getPosition()));
                            src.sendSuccess(() -> Component.literal(
                                    placed ? "Golem Village placement triggered!" : "Threshold (8 golems) not met or already placed."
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
                                        })))));
    }
}
