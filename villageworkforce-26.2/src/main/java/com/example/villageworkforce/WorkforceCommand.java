package com.example.villageworkforce;

import com.mojang.brigadier.CommandDispatcher;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;

public final class WorkforceCommand {
    private WorkforceCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("workforce")
            .then(Commands.literal("list").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bVillage Workforce: §e" + SpecialistCatalog.all().size() + " §fspecialist professions across 4 guilds."
                ), false);
                return SpecialistCatalog.all().size();
            }))
            .then(Commands.literal("status").executes(ctx -> {
                long active = WorkforceState.allStations().stream().filter(s -> s.active).count();
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bActive stations: §a" + active + "§f/" + WorkforceState.allStations().size()
                        + " §7| Treasury: §e" + WorkforceState.villageTreasuryEmeralds + " emeralds"
                ), false);
                return 1;
            }))
            .then(Commands.literal("pauseall").executes(ctx -> {
                for (WorkforceState.StationData d : WorkforceState.allStations()) d.active = false;
                ctx.getSource().sendSuccess(() -> Component.literal("§ePaused all Village Workforce stations."), false);
                return 1;
            }))
            .then(Commands.literal("resumeall").executes(ctx -> {
                for (WorkforceState.StationData d : WorkforceState.allStations()) d.active = true;
                ctx.getSource().sendSuccess(() -> Component.literal("§aResumed all Village Workforce stations."), false);
                return 1;
            }))
        );
    }
}
