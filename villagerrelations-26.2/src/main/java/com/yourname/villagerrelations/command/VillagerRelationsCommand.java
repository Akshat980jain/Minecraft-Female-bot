package com.yourname.villagerrelations.command;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.StandingLedger;
import net.fabricmc.fabric.api.permission.v1.PermissionPredicates;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.arguments.EntityArgument;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.permissions.PermissionLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

import java.util.List;
import java.util.UUID;

import static net.minecraft.commands.Commands.argument;
import static net.minecraft.commands.Commands.literal;

/**
 * Full /vrelations command suite matching Specification Sec. 15 (MC 26.2 Mojmap).
 */
public class VillagerRelationsCommand {
    private static final Identifier ADMIN_PERMISSION =
            Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "command/admin");

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(literal("vrelations")
                .then(literal("info")
                        .then(argument("target", EntityArgument.entity())
                                .executes(ctx -> info(ctx.getSource(), EntityArgument.getEntity(ctx, "target")))))
                .then(literal("setaffection")
                        .requires(PermissionPredicates.require(ADMIN_PERMISSION, PermissionLevel.ADMINS))
                        .then(argument("uuid1", StringArgumentType.word())
                                .then(argument("uuid2", StringArgumentType.word())
                                        .then(argument("value", IntegerArgumentType.integer(0, 100))
                                                .executes(ctx -> setAffection(
                                                        ctx.getSource(),
                                                        StringArgumentType.getString(ctx, "uuid1"),
                                                        StringArgumentType.getString(ctx, "uuid2"),
                                                        IntegerArgumentType.getInteger(ctx, "value")))))))
                .then(literal("marry")
                        .requires(PermissionPredicates.require(ADMIN_PERMISSION, PermissionLevel.ADMINS))
                        .then(argument("uuid1", StringArgumentType.word())
                                .then(argument("uuid2", StringArgumentType.word())
                                        .executes(ctx -> marry(
                                                ctx.getSource(),
                                                StringArgumentType.getString(ctx, "uuid1"),
                                                StringArgumentType.getString(ctx, "uuid2"))))))
                .then(literal("divorce")
                        .requires(PermissionPredicates.require(ADMIN_PERMISSION, PermissionLevel.ADMINS))
                        .then(argument("uuid1", StringArgumentType.word())
                                .then(argument("uuid2", StringArgumentType.word())
                                        .executes(ctx -> divorce(
                                                ctx.getSource(),
                                                StringArgumentType.getString(ctx, "uuid1"),
                                                StringArgumentType.getString(ctx, "uuid2"))))))
                .then(literal("standing")
                        .requires(PermissionPredicates.require(ADMIN_PERMISSION, PermissionLevel.ADMINS))
                        .then(argument("uuid", StringArgumentType.word())
                                .then(argument("delta", IntegerArgumentType.integer(-1000, 1000))
                                        .then(argument("reason", StringArgumentType.greedyString())
                                                .executes(ctx -> adjustStanding(
                                                        ctx.getSource(),
                                                        StringArgumentType.getString(ctx, "uuid"),
                                                        IntegerArgumentType.getInteger(ctx, "delta"),
                                                        StringArgumentType.getString(ctx, "reason")))))))
                .then(literal("election")
                        .requires(PermissionPredicates.require(ADMIN_PERMISSION, PermissionLevel.ADMINS))
                        .then(literal("start")
                                .then(argument("villageId", StringArgumentType.word())
                                        .executes(ctx -> startElection(
                                                ctx.getSource(),
                                                StringArgumentType.getString(ctx, "villageId"))))))
                .then(literal("reload")
                        .requires(PermissionPredicates.require(ADMIN_PERMISSION, PermissionLevel.ADMINS))
                        .executes(ctx -> {
                            VRConfig.load();
                            ctx.getSource().sendSuccess(() -> Component.literal("Reloaded villagerrelations.json"), true);
                            return 1;
                        }))
        );
    }

    private static int info(CommandSourceStack src, Entity entity) {
        if (!(entity instanceof Villager v)) {
            src.sendFailure(Component.literal("Target must be a villager."));
            return 0;
        }
        RelationshipComponent rc = RelationshipComponent.get(v);
        src.sendSuccess(() -> Component.literal(
                "State=" + rc.getState().getLabel()
                        + ", Affection=" + rc.getAffection()
                        + ", Spouse=" + (rc.getSpouseUuid() == null ? "none" : rc.getSpouseUuid())
                        + ", Standing=" + rc.getStandingScore()
                        + ", Elder=" + rc.isElder()
                        + ", Mayor=" + rc.isMayor()
        ), false);
        return 1;
    }

    private static int setAffection(CommandSourceStack src, String id1, String id2, int value) {
        Villager a = findVillager(src, id1);
        Villager b = findVillager(src, id2);
        if (a == null || b == null) {
            src.sendFailure(Component.literal("Could not locate both villagers."));
            return 0;
        }
        RelationshipComponent.get(a).setAffection(value);
        RelationshipComponent.get(b).setAffection(value);
        RelationshipComponent.get(a).syncToTracker(a);
        RelationshipComponent.get(b).syncToTracker(b);
        src.sendSuccess(() -> Component.literal("Set affection to " + value), true);
        return 1;
    }

    private static int marry(CommandSourceStack src, String id1, String id2) {
        Villager a = findVillager(src, id1);
        Villager b = findVillager(src, id2);
        if (a == null || b == null) {
            src.sendFailure(Component.literal("Could not locate both villagers."));
            return 0;
        }
        long day = src.getLevel().getOverworldClockTime() / 24000L;
        RelationshipComponent.marry(a, b, day, 0, src.getPlayer());
        src.sendSuccess(() -> Component.literal("Villagers are now married."), true);
        return 1;
    }

    private static int divorce(CommandSourceStack src, String id1, String id2) {
        Villager a = findVillager(src, id1);
        Villager b = findVillager(src, id2);
        if (a == null || b == null) {
            src.sendFailure(Component.literal("Could not locate both villagers."));
            return 0;
        }
        long day = src.getLevel().getOverworldClockTime() / 24000L;
        RelationshipComponent.divorce(a, b, day, "Command");
        src.sendSuccess(() -> Component.literal("Villagers divorced. Parent/child links preserved."), true);
        return 1;
    }

    private static int adjustStanding(CommandSourceStack src, String id, int delta, String reason) {
        Villager v = findVillager(src, id);
        if (v == null) {
            src.sendFailure(Component.literal("Could not locate villager."));
            return 0;
        }
        long day = src.getLevel().getOverworldClockTime() / 24000L;
        RelationshipComponent.get(v).adjustStanding(delta, reason, day);
        RelationshipComponent.get(v).syncToTracker(v);
        src.sendSuccess(() -> Component.literal("Adjusted standing by " + delta + " (" + reason + ")"), true);
        return 1;
    }

    private static int startElection(CommandSourceStack src, String villageId) {
        ServerLevel level = src.getLevel();
        List<Villager> villagers = level.getEntitiesOfClass(
                Villager.class,
                AABB.ofSize(src.getPosition(), 96, 32, 96),
                v -> true
        );
        StandingLedger ledger = StandingLedger.forVillage(level, BlockPos.containing(src.getPosition()));
        boolean started = ledger.startElection(villagers);
        if (started) {
            src.sendSuccess(() -> Component.literal("Election started for " + villageId), true);
            return 1;
        }
        src.sendFailure(Component.literal("Cannot start election (cooldown active or no eligible candidates)."));
        return 0;
    }

    private static Villager findVillager(CommandSourceStack src, String rawUuid) {
        try {
            UUID uuid = UUID.fromString(rawUuid);
            Entity e = src.getLevel().getEntity(uuid);
            return e instanceof Villager v ? v : null;
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
