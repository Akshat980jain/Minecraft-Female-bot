package com.example.villageworld;

import com.mojang.brigadier.CommandDispatcher;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class VillageWorldCommand {
    private VillageWorldCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(VillageWorldMod.MOD_ID)
            .then(Commands.literal("roads").then(Commands.literal("upgrade").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                RoadPlannerService.planRoadsAround(ctx.getSource().getLevel(), player.blockPosition(), player);
                return 1;
            })))
            .then(Commands.literal("barnkeeper").then(Commands.literal("herd").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                BarnkeeperService.herdAnimalsToward(ctx.getSource().getLevel(), player.blockPosition(), player);
                return 1;
            })))
            .then(Commands.literal("weather").then(Commands.literal("status").executes(ctx -> {
                ServerLevel level = ctx.getSource().getLevel();
                String wx = level.isThundering() ? "Thunderstorm" : (level.isRaining() ? "Rain" : "Clear");
                long time = level.getOverworldClockTime() % 24000L;
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§b[Village World] §fWeather: §e" + wx + " §7| Time: §f" + time + " ticks"
                        + " §7| Umbrella Shield: §a" + (VillageWorldMod.ENABLE_STORM_UMBRELLAS ? "ON" : "OFF")
                        + " §7| Dusk Lanterns: §a" + (VillageWorldMod.ENABLE_DUSK_LANTERNS ? "ON" : "OFF")
                ), false);
                return 1;
            })))
            .then(Commands.literal("guide").executes(ctx -> {
                ServerPlayer player = ctx.getSource().getPlayerOrException();
                VillageWorldGuideBook.giveBook(player);
                ServerPlayNetworking.send(player, new ModPayloads.OpenGuideS2C());
                return 1;
            }))
        );
    }
}
