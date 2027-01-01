package com.example.villagewatch;

import com.mojang.brigadier.CommandDispatcher;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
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
            .then(Commands.literal("guide").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                VillageWatchGuideBook.giveBook(player);
                ServerPlayNetworking.send(player, new ModPayloads.OpenGuideS2C());
                return 1;
            }))
        );
    }
}
