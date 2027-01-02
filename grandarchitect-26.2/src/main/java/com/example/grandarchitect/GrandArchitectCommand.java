package com.example.grandarchitect;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.StringArgumentType;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;

public final class GrandArchitectCommand {
    private GrandArchitectCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("architect")
            .then(Commands.literal("list").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bGrand Architect Catalog (§e" + MonumentCatalog.all().size() + "§b):"
                ), false);
                for (MonumentBlueprint bp : MonumentCatalog.all()) {
                    ctx.getSource().sendSuccess(() -> Component.literal(
                        " §e" + bp.id + " §7- " + bp.name + " [" + bp.width + "x" + bp.length + "x" + bp.height + "]"
                    ), false);
                }
                return MonumentCatalog.all().size();
            }))
            .then(Commands.literal("select")
                .then(Commands.argument("plan", StringArgumentType.word()).executes(ctx -> {
                    if (ctx.getSource().getPlayer() != null) {
                        ProjectScheduler.handleCommandControl(
                            ctx.getSource().getLevel(),
                            ctx.getSource().getPlayer(),
                            "select",
                            StringArgumentType.getString(ctx, "plan")
                        );
                    }
                    return 1;
                }))
            )
            .then(Commands.literal("start").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "start", "");
                }
                return 1;
            }))
            .then(Commands.literal("reload").executes(ctx -> {
                int count = CustomBlueprintLoader.reloadAll();
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§bReloaded §e" + count + " §fcustom blueprint JSON file(s)."
                ), false);
                return count;
            }))
            .then(Commands.literal("prep").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "prep", "");
                }
                return 1;
            }))
            .then(Commands.literal("shopping").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "shopping", "");
                }
                return 1;
            }))
            .then(Commands.literal("pause").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "pause", "");
                }
                return 1;
            }))
            .then(Commands.literal("resume").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "resume", "");
                }
                return 1;
            }))
            .then(Commands.literal("repair").executes(ctx -> {
                if (ctx.getSource().getPlayer() != null) {
                    ProjectScheduler.handleCommandControl(ctx.getSource().getLevel(), ctx.getSource().getPlayer(), "repair", "");
                }
                return 1;
            }))
        );
    }
}
