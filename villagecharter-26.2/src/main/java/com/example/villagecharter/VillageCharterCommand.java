package com.example.villagecharter;

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class VillageCharterCommand {
    private VillageCharterCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(VillageCharterMod.MOD_ID)
            .then(Commands.literal("status").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                ServerLevel level = ctx.getSource().getLevel();
                VillageCharterService.sendCharterReport(level, player, player.blockPosition());
                return 1;
            }))
            .then(Commands.literal("homes").executes(ctx -> {
                ServerLevel level = ctx.getSource().getLevel();
                int count = VillageCharterService.getClaimCount(level);
                ctx.getSource().sendSuccess(() -> Component.literal("§a[Homes] §fClaimed family doors in this dimension: §e" + count), false);
                return 1;
            }))
            .then(Commands.literal("borders").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                ServerLevel level = ctx.getSource().getLevel();
                BlockPos pos = player.blockPosition();
                VillageCharterService.pulseBorders(level, pos, VillageCharterMod.BASE_BORDER_RADIUS);
                ctx.getSource().sendSuccess(() -> Component.literal("§6[Village Charter] §fPulsed territory border preview (" + VillageCharterMod.BASE_BORDER_RADIUS + "m)."), false);
                return 1;
            }))
            .then(Commands.literal("festival").then(Commands.literal("start").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                VillageFestivalService.triggerFestival(ctx.getSource().getLevel(), player.blockPosition(), player);
                return 1;
            })))
        );
    }
}
