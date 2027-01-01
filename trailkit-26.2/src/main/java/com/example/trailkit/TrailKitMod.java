package com.example.trailkit;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class TrailKitMod implements ModInitializer {
    public static final String MOD_ID = "trailkit";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_TOOLBELT = true;
    public static final boolean ENABLE_LOW_DURABILITY_SWAP = true;
    public static final int LOW_DURABILITY_THRESHOLD = 5;

    public static final boolean ENABLE_TIMBER_SAW = true;
    public static final boolean ENABLE_AUTO_REPLANT = true;
    public static final boolean ENABLE_LEAF_RAKE = true;
    public static final int MAX_LOGS_PER_FELL = 96;

    public static final boolean ENABLE_POCKET_SATCHEL = true;
    public static final boolean ENABLE_MAGNET_RING = true;
    public static final boolean ENABLE_DEPOSIT_LECTERN = true;
    public static final int MAGNET_RADIUS = 6;

    public static final boolean ENABLE_PICNIC_BLANKET = true;
    public static final boolean ENABLE_ROASTING_STICK = true;
    public static final boolean ENABLE_THERMOS_FLASK = true;
    public static final boolean ENABLE_STARRY_NIGHT_BONUS = true;

    private static final java.util.Map<java.util.UUID, Long> LAST_PICNIC_TICK = new java.util.concurrent.ConcurrentHashMap<>();

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC 26.2)", "Trail & Camp Kit", MOD_ID);
        ModBlocks.register();

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();

            if (ENABLE_DEPOSIT_LECTERN && level.getBlockState(pos).is(ModBlocks.DEPOSIT_LECTERN)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    SortingService.quickStashNearby(serverLevel, pos, sp);
                }
                return InteractionResult.SUCCESS;
            }

            if (ENABLE_PICNIC_BLANKET && level.getBlockState(pos).is(ModBlocks.PICNIC_BLANKET)) {
                if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
                    long now = serverLevel.getGameTime();
                    long last = LAST_PICNIC_TICK.getOrDefault(sp.getUUID(), -200L);
                    if (now - last < 200L) {
                        sp.sendOverlayMessage(Component.literal("§e[Picnic Blanket] §fResting cooldown (" + ((200L - (now - last)) / 20L + 1) + "s)..."));
                        return InteractionResult.SUCCESS;
                    }
                    LAST_PICNIC_TICK.put(sp.getUUID(), now);
                    long tod = level.getOverworldClockTime() % 24000L;
                    boolean starry = ENABLE_STARRY_NIGHT_BONUS && tod >= 13000L && tod <= 23000L;
                    int duration = starry ? 300 : 140;
                    sp.addEffect(new MobEffectInstance(MobEffects.REGENERATION, duration, starry ? 1 : 0, true, false));
                    sp.addEffect(new MobEffectInstance(MobEffects.SATURATION, 40, 0, true, false));
                    level.playSound(null, pos, SoundEvents.CAMPFIRE_CRACKLE, SoundSource.BLOCKS, 0.8f, 1.1f);
                    serverLevel.sendParticles(
                        starry ? ParticleTypes.END_ROD : ParticleTypes.CAMPFIRE_COSY_SMOKE,
                        pos.getX() + 0.5, pos.getY() + 0.7, pos.getZ() + 0.5,
                        6, 0.4, 0.25, 0.4, 0.015
                    );
                    sp.sendSystemMessage(Component.literal(starry
                        ? "§6[Picnic Blanket] §fResting under the stars — bonus Regeneration II!"
                        : "§6[Picnic Blanket] §fCozy rest on the plaid blanket."));
                }
                return InteractionResult.SUCCESS;
            }

            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            long ticks = server.getTickCount();
            for (ServerLevel level : server.getAllLevels()) {
                for (ServerPlayer player : level.players()) {
                    if (ENABLE_LOW_DURABILITY_SWAP && ticks % 10 == 0) {
                        ToolbeltItem.tryAutoSwapLowDurability(player);
                    }
                    if (ENABLE_MAGNET_RING && ticks % 6 == 0) {
                        PocketSatchelItem.tickMagnet(level, player);
                    }
                }
            }
        });

        ModPayloads.registerServer();
        TrailKitGuideBook.register();
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            TrailKitCommand.register(dispatcher)
        );
    }
}
