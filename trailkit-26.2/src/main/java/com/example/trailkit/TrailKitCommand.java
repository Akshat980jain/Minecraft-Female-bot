package com.example.trailkit;

import com.mojang.brigadier.CommandDispatcher;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class TrailKitCommand {
    private TrailKitCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(TrailKitMod.MOD_ID)
            .then(Commands.literal("status").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§a[Trail & Camp Kit] §fSwap threshold: §e" + TrailKitMod.LOW_DURABILITY_THRESHOLD
                        + " §7| §fMax logs: §e" + TrailKitMod.MAX_LOGS_PER_FELL
                        + " §7| §fMagnet radius: §e" + TrailKitMod.MAGNET_RADIUS + "m"
                ), false);
                return 1;
            }))
            .then(Commands.literal("stash").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                ServerLevel level = ctx.getSource().getLevel();
                SortingService.quickStashNearby(level, player.blockPosition(), player);
                return 1;
            }))
            .then(Commands.literal("magnet").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                boolean active = PocketSatchelItem.toggleMagnet(player);
                player.sendSystemMessage(Component.literal("§6[Pocket Satchel] §fMagnet ring " + (active ? "§aON" : "§7OFF") + "§f."));
                return 1;
            }))
            .then(Commands.literal("guide").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                TrailKitGuideBook.giveBook(player);
                ServerPlayNetworking.send(player, new ModPayloads.OpenGuideS2C());
                return 1;
            }))
        );
    }
}
