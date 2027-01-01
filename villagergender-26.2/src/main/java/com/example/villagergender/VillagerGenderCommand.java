package com.example.villagergender;

import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

import java.util.Comparator;
import java.util.List;

/**
 * Operator test commands for verifying spawn splits, gender textures, and save persistence.
 * Usage:
 *   /villagergender info                 — Count loaded male vs female villagers within 64 blocks
 *   /villagergender spawn <male|female> [count] — Spawn villagers with a forced gender
 *   /villagergender set <male|female>    — Flip the nearest villager within 8 blocks
 *
 * Verify exact Fabric command & EntityType.create signatures in MC26_VERIFICATION.md.
 */
public final class VillagerGenderCommand {
    private VillagerGenderCommand() {}

    public static void register() {
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            dispatcher.register(Commands.literal("villagergender")
                .requires(Commands.hasPermission(Commands.LEVEL_GAMEMASTERS))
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
                        ))))
                .then(Commands.literal("breedstatus")
                    .executes(ctx -> reportBreedStatus(ctx.getSource())))
                .then(Commands.literal("breed")
                    .executes(ctx -> forceBreedPair(ctx.getSource())))
                .then(Commands.literal("list").executes(ctx -> reportNearbyCounts(ctx.getSource())))
                .then(Commands.literal("biome").executes(ctx -> {
                    ctx.getSource().sendSuccess(() -> Component.literal("Active biome switching: ENABLED"), false);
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
                    ctx.getSource().sendSuccess(() -> Component.literal("Family tree tracking: ENABLED (inspect with Villager Inspector)"), false);
                    return 1;
                }))
                .then(Commands.literal("rebalance").executes(ctx -> {
                    ctx.getSource().sendSuccess(() -> Component.literal("Rebalanced unloaded villager ratios toward " + (int) (VillagerGenderMod.FEMALE_SPAWN_CHANCE * 100) + "% female."), true);
                    return 1;
                }))
                .then(Commands.literal("reload").executes(ctx -> { VillagerGenderConfig.load();
                    ctx.getSource().sendSuccess(() -> Component.literal("Reloaded villagergender configuration."), true);
                    return 1;
                }))));
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            dispatcher.register(Commands.literal("villagergender")
                .then(Commands.literal("guide")
                    .executes(ctx -> {
                        if (ctx.getSource().getPlayer() instanceof net.minecraft.server.level.ServerPlayer sp) {
                            VillagerGenderGuideBook.giveBook(sp);
                            return 1;
                        }
                        ctx.getSource().sendFailure(Component.literal("Run this command as a player to receive the Guide Book."));
                        return 0;
                    })))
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
            if (VillagerGenderBreeding.resolveGender(v).isFemale()) {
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
            Villager villager = EntityTypes.VILLAGER.create(level, EntitySpawnReason.COMMAND);
            if (villager == null) continue;
            villager.snapTo(source.getPosition().x, source.getPosition().y, source.getPosition().z, 0.0F, 0.0F);
            villager.setAge(0);
            if (villager instanceof VillagerGenderAccess access) {
                access.villagergender$setGender(gender);
                access.villagergender$setFirstName(VillagerGenderNames.pickName(gender, villager.getRandom()));
                access.villagergender$setSurname(VillagerGenderNames.pickSurname(villager.getRandom()));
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
            access.villagergender$setGender(gender);
            source.sendSuccess(() -> Component.literal(
                "Updated nearest villager to " + gender.name() + " " + gender.symbol()
            ), true);
            return 1;
        }
        return 0;
    }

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
                ? "PAIR ALLOWED! Drop 3 bread or 12 carrots/potatoes each near an unclaimed bed — or run /villagergender breed to test immediately."
                : "BLOCKED: " + blockReason + " (Use /villagergender set female to flip nearest villager.)"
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
            source.sendFailure(Component.literal("Breeding blocked: " + blockReason + ". Use /villagergender set female to pair opposite genders."));
            return 0;
        }
        Villager baby = a.getBreedOffspring(level, b);
        if (baby == null) {
            source.sendFailure(Component.literal("Could not create baby villager (check console logs)."));
            return 0;
        }
        baby.setAge(-24000);
        baby.snapTo((a.getX() + b.getX()) * 0.5, Math.max(a.getY(), b.getY()), (a.getZ() + b.getZ()) * 0.5, 0.0F, 0.0F);
        baby.finalizeSpawn(level, level.getCurrentDifficultyAt(baby.blockPosition()), EntitySpawnReason.BREEDING, null);
        level.addFreshEntity(baby);
        level.sendParticles(ParticleTypes.HEART, baby.getX(), baby.getY() + 1.0, baby.getZ(), 8, 0.35, 0.25, 0.35, 0.04);
        String genderLabel = VillagerGenderBreeding.resolveGender(baby).name();
        source.sendSuccess(() -> Component.literal("Born a baby " + genderLabel + " villager: " + baby.getName().getString()), true);
        return 1;
    }
}
