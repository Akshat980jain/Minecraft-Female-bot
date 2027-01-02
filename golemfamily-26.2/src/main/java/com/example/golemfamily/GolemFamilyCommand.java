package com.example.golemfamily;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemJobRole;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import com.example.golemfamily.builder.GolemBuildPlacer;
import com.example.golemfamily.economy.VillageResourceLedger;
import com.example.golemfamily.village.GolemVillagePlacer;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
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

    private static boolean isOreId(String raw) {
        for (GolemOre ore : GolemOre.values()) {
            if (ore.id.equalsIgnoreCase(raw) || ore.name().equalsIgnoreCase(raw)) return true;
        }
        return false;
    }

    private static boolean isSizeId(String raw) {
        for (GolemSize size : GolemSize.values()) {
            if (size.id.equalsIgnoreCase(raw) || size.name().equalsIgnoreCase(raw)) return true;
        }
        return false;
    }

    private static int spawnConfigured(CommandSourceStack src, GolemOre ore, GolemSize size, String variant) {
        IronGolem golem = EntityTypes.IRON_GOLEM.create(src.getLevel(), EntitySpawnReason.COMMAND);
        if (golem == null) return 0;
        golem.snapTo(src.getPosition().x, src.getPosition().y, src.getPosition().z, 0.0f, 0.0f);
        IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
        String v = variant == null ? "random" : variant.toLowerCase();
        if ("female".equals(v)) {
            access.golemfamily$setGender(GolemGender.FEMALE);
            access.golemfamily$setLifeStage(GolemLifeStage.ADULT);
        } else if ("baby".equals(v) || "baby_female".equals(v) || "baby_male".equals(v)) {
            GolemGender babyGender = "baby_female".equals(v)
                    ? GolemGender.FEMALE
                    : ("baby_male".equals(v)
                            ? GolemGender.MALE
                            : (src.getLevel().getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                                    ? GolemGender.FEMALE
                                    : GolemGender.MALE));
            access.golemfamily$setGender(babyGender);
            access.golemfamily$setLifeStage(GolemLifeStage.BABY);
            access.golemfamily$setAgeTicks(0);
        } else if ("male".equals(v)) {
            access.golemfamily$setGender(GolemGender.MALE);
            access.golemfamily$setLifeStage(GolemLifeStage.ADULT);
        } else {
            access.golemfamily$setGender(src.getLevel().getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                    ? GolemGender.FEMALE
                    : GolemGender.MALE);
            access.golemfamily$setLifeStage(GolemLifeStage.ADULT);
        }
        access.golemfamily$setOre(ore);
        access.golemfamily$setSize(size);
        golem.setHealth(golem.getMaxHealth());
        src.getLevel().addFreshEntity(golem);
        src.sendSuccess(() -> Component.literal(
                "Spawned " + size.displayName + " " + ore.displayName + " Golem ("
                        + access.golemfamily$getGender().name() + " / " + access.golemfamily$getLifeStage().name()
                        + ", " + Math.round(golem.getMaxHealth()) + " HP)."
        ), false);
        return 1;
    }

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
                                    "Golem: %s %s %s | Stage: %s | HP: %d/%d | Family: %s | Mutation: %s | Poppy: %s (%dt) | Pregnant: %dt | Ledger[%s]: %d iron",
                                    a.golemfamily$getSize().displayName,
                                    a.golemfamily$getOre().displayName,
                                    a.golemfamily$getGender().name(),
                                    a.golemfamily$getLifeStage().name(),
                                    Math.round(nearest.getHealth()),
                                    Math.round(nearest.getMaxHealth()),
                                    a.golemfamily$getFamilyId(),
                                    a.golemfamily$getMutationTrait().name(),
                                    a.golemfamily$hasPoppyOffering(),
                                    a.golemfamily$getPoppyTimer(),
                                    a.golemfamily$getPregnancyTicks(),
                                    key,
                                    iron
                            );
                            src.sendSuccess(() -> Component.literal(msg), false);
                            return 1;
                        }))
                .then(Commands.literal("spawn")
                        .then(Commands.argument("variant", StringArgumentType.word())
                                .executes(ctx -> {
                                    String arg = StringArgumentType.getString(ctx, "variant").toLowerCase();
                                    CommandSourceStack src = ctx.getSource();
                                    if (isOreId(arg)) {
                                        return spawnConfigured(src, GolemOre.fromId(arg), GolemSize.REGULAR, "male");
                                    }
                                    if (isSizeId(arg)) {
                                        return spawnConfigured(src, GolemOre.IRON, GolemSize.fromId(arg), "male");
                                    }
                                    return spawnConfigured(src, GolemOre.IRON, GolemSize.REGULAR, arg);
                                })
                                .then(Commands.argument("size", StringArgumentType.word())
                                        .executes(ctx -> {
                                            String oreArg = StringArgumentType.getString(ctx, "variant").toLowerCase();
                                            String sizeArg = StringArgumentType.getString(ctx, "size").toLowerCase();
                                            return spawnConfigured(ctx.getSource(), GolemOre.fromId(oreArg), GolemSize.fromId(sizeArg), "random");
                                        })
                                        .then(Commands.argument("gender", StringArgumentType.word())
                                                .executes(ctx -> {
                                                    String oreArg = StringArgumentType.getString(ctx, "variant").toLowerCase();
                                                    String sizeArg = StringArgumentType.getString(ctx, "size").toLowerCase();
                                                    String genderArg = StringArgumentType.getString(ctx, "gender").toLowerCase();
                                                    return spawnConfigured(ctx.getSource(), GolemOre.fromId(oreArg), GolemSize.fromId(sizeArg), genderArg);
                                                })))))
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
                                    else if (isSizeId(val)) a.golemfamily$setSize(GolemSize.fromId(val));
                                    else if (isOreId(val)) a.golemfamily$setOre(GolemOre.fromId(val));
                                    else {
                                        src.sendFailure(Component.literal("Use: male, female, baby, adult, elder, a size (small/regular/big/large), or an ore id."));
                                        return 0;
                                    }
                                    src.sendSuccess(() -> Component.literal(
                                            "Updated golem: " + a.golemfamily$getSize().displayName + " "
                                                    + a.golemfamily$getOre().displayName + " "
                                                    + a.golemfamily$getGender().name() + " / " + a.golemfamily$getLifeStage().name()
                                    ), false);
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
                                        }))))
                .then(Commands.literal("build")
                        .then(Commands.literal("statue")
                                .then(Commands.argument("ore", StringArgumentType.word())
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            GolemOre ore = GolemOre.fromId(StringArgumentType.getString(ctx, "ore"));
                                            Direction facing = src.getEntity() != null ? src.getEntity().getDirection() : Direction.NORTH;
                                            BlockPos origin = BlockPos.containing(src.getPosition()).relative(facing, 4);
                                            int count = GolemBuildPlacer.buildStatue(src.getLevel(), origin, facing.getOpposite(), ore, "regular");
                                            src.sendSuccess(() -> Component.literal("Built Regular " + ore.displayName + " Golem Monument (" + count + " blocks)."), false);
                                            return 1;
                                        })
                                        .then(Commands.argument("scale", StringArgumentType.word())
                                                .executes(ctx -> {
                                                    CommandSourceStack src = ctx.getSource();
                                                    GolemOre ore = GolemOre.fromId(StringArgumentType.getString(ctx, "ore"));
                                                    String scale = StringArgumentType.getString(ctx, "scale");
                                                    Direction facing = src.getEntity() != null ? src.getEntity().getDirection() : Direction.NORTH;
                                                    BlockPos origin = BlockPos.containing(src.getPosition()).relative(facing, 5);
                                                    int count = GolemBuildPlacer.buildStatue(src.getLevel(), origin, facing.getOpposite(), ore, scale);
                                                    src.sendSuccess(() -> Component.literal("Built " + scale + " " + ore.displayName + " Golem Monument (" + count + " blocks)."), false);
                                                    return 1;
                                                }))))
                        .then(Commands.literal("rig")
                                .then(Commands.argument("shape", StringArgumentType.word())
                                        .then(Commands.argument("ore", StringArgumentType.word())
                                                .executes(ctx -> {
                                                    CommandSourceStack src = ctx.getSource();
                                                    String shape = StringArgumentType.getString(ctx, "shape").toLowerCase();
                                                    GolemOre ore = GolemOre.fromId(StringArgumentType.getString(ctx, "ore"));
                                                    Direction facing = src.getEntity() != null ? src.getEntity().getDirection() : Direction.NORTH;
                                                    BlockPos origin = BlockPos.containing(src.getPosition()).relative(facing, 3);
                                                    int count = GolemBuildPlacer.buildSummonRig(src.getLevel(), origin, facing.getOpposite(), ore, shape);
                                                    src.sendSuccess(() -> Component.literal("Placed " + shape + " " + ore.displayName + " rig (" + count + " blocks) — top it with a Carved Pumpkin!"), false);
                                                    return 1;
                                                }))))
                        .then(Commands.literal("pad")
                                .then(Commands.argument("ore", StringArgumentType.word())
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            GolemOre ore = GolemOre.fromId(StringArgumentType.getString(ctx, "ore"));
                                            BlockPos origin = BlockPos.containing(src.getPosition()).below();
                                            int count = GolemBuildPlacer.buildFoundryPad(src.getLevel(), origin, ore);
                                            src.sendSuccess(() -> Component.literal("Built " + ore.displayName + " Golem Foundry Pad (" + count + " blocks)."), false);
                                            return 1;
                                        }))))
                .then(Commands.literal("job")
                        .then(Commands.argument("role", StringArgumentType.word())
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    GolemJobRole role = GolemJobRole.fromId(StringArgumentType.getString(ctx, "role"));
                                    AABB box = AABB.ofSize(src.getPosition(), 20.0, 12.0, 20.0);
                                    IronGolem nearest = src.getLevel().getEntitiesOfClass(IronGolem.class, box).stream()
                                            .min(Comparator.comparingDouble(g -> g.distanceToSqr(src.getPosition())))
                                            .orElse(null);
                                    if (nearest == null) {
                                        src.sendFailure(Component.literal("No iron golem within 10 blocks."));
                                        return 0;
                                    }
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) nearest;
                                    a.golemfamily$setJobRole(role);
                                    if (role == GolemJobRole.MASON || role == GolemJobRole.LEVELER) {
                                        a.golemfamily$setWorkAnchor(nearest.blockPosition(), nearest.blockPosition().getY(), a.golemfamily$getWorkRadius());
                                        a.golemfamily$setWorkerActive(true);
                                    } else {
                                        a.golemfamily$setWorkerActive(false);
                                    }
                                    src.sendSuccess(() -> Component.literal("Assigned nearest golem job: " + role.displayName), false);
                                    return 1;
                                })))
                .then(Commands.literal("haul")
                        .then(Commands.argument("fx", IntegerArgumentType.integer())
                                .then(Commands.argument("fy", IntegerArgumentType.integer())
                                        .then(Commands.argument("fz", IntegerArgumentType.integer())
                                                .then(Commands.argument("tx", IntegerArgumentType.integer())
                                                        .then(Commands.argument("ty", IntegerArgumentType.integer())
                                                                .then(Commands.argument("tz", IntegerArgumentType.integer())
                                                                        .executes(ctx -> {
                                                                            CommandSourceStack src = ctx.getSource();
                                                                            BlockPos from = new BlockPos(
                                                                                    IntegerArgumentType.getInteger(ctx, "fx"),
                                                                                    IntegerArgumentType.getInteger(ctx, "fy"),
                                                                                    IntegerArgumentType.getInteger(ctx, "fz")
                                                                            );
                                                                            BlockPos to = new BlockPos(
                                                                                    IntegerArgumentType.getInteger(ctx, "tx"),
                                                                                    IntegerArgumentType.getInteger(ctx, "ty"),
                                                                                    IntegerArgumentType.getInteger(ctx, "tz")
                                                                            );
                                                                            IronGolem hauler = GolemCommandBatonItem.findNearestByRole(src.getLevel(), from, GolemJobRole.HAULER, 48.0);
                                                                            if (hauler == null) {
                                                                                src.sendFailure(Component.literal("No Hauler golem within 48 blocks of source chest."));
                                                                                return 0;
                                                                            }
                                                                            java.util.UUID owner = src.getEntity() != null ? src.getEntity().getUUID() : null;
                                                                            ((IronGolemFamilyAccess) hauler).golemfamily$assignHaulTask(from, to, owner);
                                                                            src.sendSuccess(() -> Component.literal("Dispatched Hauler to move chest from " + from.toShortString() + " to " + to.toShortString()), false);
                                                                            return 1;
                                                                        }))))))))
                .then(Commands.literal("mason")
                        .then(Commands.literal("repair")
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    BlockPos here = BlockPos.containing(src.getPosition());
                                    IronGolem mason = GolemCommandBatonItem.findNearestByRole(src.getLevel(), here, GolemJobRole.MASON, 48.0);
                                    if (mason == null) {
                                        src.sendFailure(Component.literal("No Mason golem within 48 blocks."));
                                        return 0;
                                    }
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) mason;
                                    a.golemfamily$setWorkAnchor(here, here.getY() - 1, 20);
                                    a.golemfamily$setWorkerActive(true);
                                    src.sendSuccess(() -> Component.literal("Mason is now patching craters around " + here.toShortString() + "!"), false);
                                    return 1;
                                }))
                        .then(Commands.literal("stop")
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    IronGolem mason = GolemCommandBatonItem.findNearestByRole(src.getLevel(), BlockPos.containing(src.getPosition()), GolemJobRole.MASON, 48.0);
                                    if (mason == null) return 0;
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) mason;
                                    a.golemfamily$setWorkerActive(false);
                                    a.golemfamily$clearMasonRoute();
                                    src.sendSuccess(() -> Component.literal("Mason paused."), false);
                                    return 1;
                                })))
                .then(Commands.literal("leveler")
                        .then(Commands.literal("start")
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    BlockPos here = BlockPos.containing(src.getPosition());
                                    IronGolem lv = GolemCommandBatonItem.findNearestByRole(src.getLevel(), here, GolemJobRole.LEVELER, 48.0);
                                    if (lv == null) {
                                        src.sendFailure(Component.literal("No Leveler golem within 48 blocks."));
                                        return 0;
                                    }
                                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) lv;
                                    a.golemfamily$setWorkAnchor(here, here.getY() - 1, a.golemfamily$getWorkRadius());
                                    a.golemfamily$setWorkerActive(true);
                                    src.sendSuccess(() -> Component.literal("Leveler started at Y=" + (here.getY() - 1) + ", safe radius=" + a.golemfamily$getWorkRadius()), false);
                                    return 1;
                                }))
                        .then(Commands.literal("stop")
                                .executes(ctx -> {
                                    CommandSourceStack src = ctx.getSource();
                                    IronGolem lv = GolemCommandBatonItem.findNearestByRole(src.getLevel(), BlockPos.containing(src.getPosition()), GolemJobRole.LEVELER, 48.0);
                                    if (lv == null) return 0;
                                    ((IronGolemFamilyAccess) lv).golemfamily$setWorkerActive(false);
                                    src.sendSuccess(() -> Component.literal("Leveler paused."), false);
                                    return 1;
                                }))
                        .then(Commands.literal("radius")
                                .then(Commands.argument("blocks", IntegerArgumentType.integer(16, 32))
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            int r = IntegerArgumentType.getInteger(ctx, "blocks");
                                            BlockPos here = BlockPos.containing(src.getPosition());
                                            IronGolem lv = GolemCommandBatonItem.findNearestByRole(src.getLevel(), here, GolemJobRole.LEVELER, 48.0);
                                            if (lv == null) {
                                                src.sendFailure(Component.literal("No Leveler golem within 48 blocks."));
                                                return 0;
                                            }
                                            IronGolemFamilyAccess a = (IronGolemFamilyAccess) lv;
                                            BlockPos anchor = a.golemfamily$getWorkAnchor() != null ? a.golemfamily$getWorkAnchor() : here;
                                            a.golemfamily$setWorkAnchor(anchor, a.golemfamily$getTargetY(), r);
                                            src.sendSuccess(() -> Component.literal("Leveler safe radius set to " + r + " blocks."), false);
                                            return 1;
                                        })))
                        .then(Commands.literal("y")
                                .then(Commands.argument("targetY", IntegerArgumentType.integer(-60, 310))
                                        .executes(ctx -> {
                                            CommandSourceStack src = ctx.getSource();
                                            int y = IntegerArgumentType.getInteger(ctx, "targetY");
                                            BlockPos here = BlockPos.containing(src.getPosition());
                                            IronGolem lv = GolemCommandBatonItem.findNearestByRole(src.getLevel(), here, GolemJobRole.LEVELER, 48.0);
                                            if (lv == null) {
                                                src.sendFailure(Component.literal("No Leveler golem within 48 blocks."));
                                                return 0;
                                            }
                                            IronGolemFamilyAccess a = (IronGolemFamilyAccess) lv;
                                            BlockPos anchor = a.golemfamily$getWorkAnchor() != null ? a.golemfamily$getWorkAnchor() : here;
                                            a.golemfamily$setWorkAnchor(anchor, y, a.golemfamily$getWorkRadius());
                                            src.sendSuccess(() -> Component.literal("Leveler target ground Y set to " + y + "."), false);
                                            return 1;
                                        }))))
                .then(Commands.literal("guide")
                        .executes(ctx -> {
                            net.minecraft.server.level.ServerPlayer sp = ctx.getSource().getPlayerOrException();
                            GolemFamilyGuideBook.giveBook(sp);
                            return 1;
                        })));
    }
}
