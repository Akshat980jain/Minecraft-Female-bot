package com.example.builderkit;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.StringArgumentType;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;

public final class BuilderKitCommand {
    private BuilderKitCommand() {}

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal(BuilderKitMod.MOD_ID)
            .then(Commands.literal("status").executes(ctx -> {
                ctx.getSource().sendSuccess(() -> Component.literal(
                    "§b[Builder's Field Kit] §fMeasure cap: §e" + BuilderKitMod.MAX_MEASURE_BLOCKS
                        + "m §7| §fBrush radius: §e" + BuilderKitMod.BRUSH_RADIUS
                        + " §7| §fTorch range: §e" + BuilderKitMod.TORCH_LAUNCH_RANGE
                        + "m §7| §fMax pole: §e" + BuilderKitMod.MAX_POLE_HEIGHT
                ), false);
                return 1;
            }))
            .then(Commands.literal("symmetry")
                .then(Commands.argument("mode", StringArgumentType.word()).executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    String mode = StringArgumentType.getString(ctx, "mode");
                    SymmetryWandItem.setMode(player, mode);
                    player.sendSystemMessage(Component.literal("§b[Symmetry Wand] §fSet mode to §e" + mode + "§f."));
                    return 1;
                })))
            .then(Commands.literal("brush")
                .then(Commands.argument("mode", StringArgumentType.word()).executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    String mode = StringArgumentType.getString(ctx, "mode");
                    MossBrushItem.setMode(player, mode);
                    player.sendSystemMessage(Component.literal("§a[Moss Brush] §fSet mode to §e" + mode + "§f."));
                    return 1;
                })))
        );
    }
}
