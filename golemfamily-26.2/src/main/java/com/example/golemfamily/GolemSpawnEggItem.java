package com.example.golemfamily;

import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;

/**
 * Custom Spawn Egg item for any Ore × Size/Baby Iron Golem variant.
 * Supports optional forced gender (Male / Female eggs) or 50/50 random with Sneak = Female.
 */
public class GolemSpawnEggItem extends Item {
    private final GolemOre ore;
    private final GolemSize size;
    private final GolemLifeStage lifeStage;
    private final GolemGender forcedGender;

    public GolemSpawnEggItem(Properties properties, GolemOre ore, GolemSize size, GolemLifeStage lifeStage) {
        this(properties, ore, size, lifeStage, null);
    }

    public GolemSpawnEggItem(
            Properties properties,
            GolemOre ore,
            GolemSize size,
            GolemLifeStage lifeStage,
            GolemGender forcedGender
    ) {
        super(properties);
        this.ore = ore;
        this.size = size;
        this.lifeStage = lifeStage;
        this.forcedGender = forcedGender;
    }

    public GolemOre getOre() { return ore; }
    public GolemSize getSize() { return size; }
    public GolemLifeStage getLifeStage() { return lifeStage; }
    public GolemGender getForcedGender() { return forcedGender; }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        Level level = context.getLevel();
        if (level.isClientSide() || !(level instanceof ServerLevel serverLevel)) {
            return InteractionResult.SUCCESS;
        }

        BlockPos clicked = context.getClickedPos();
        BlockPos spawnPos = level.getBlockState(clicked).canBeReplaced()
                ? clicked
                : clicked.relative(context.getClickedFace());

        IronGolem golem = EntityTypes.IRON_GOLEM.create(serverLevel, EntitySpawnReason.SPAWN_ITEM_USE);
        if (golem == null) {
            return InteractionResult.FAIL;
        }

        Player player = context.getPlayer();
        float yaw = player != null ? player.getYRot() + 180.0f : 0.0f;
        double sx = spawnPos.getX() + 0.5;
        double sy = spawnPos.getY() + 0.05;
        double sz = spawnPos.getZ() + 0.5;
        golem.snapTo(sx, sy, sz, yaw, 0.0f);
        golem.setPlayerCreated(true);

        IronGolemFamilyAccess access = (IronGolemFamilyAccess) golem;
        GolemGender gender;
        if (forcedGender != null) {
            gender = forcedGender;
        } else if (player != null && player.isShiftKeyDown()) {
            gender = GolemGender.FEMALE;
        } else {
            gender = serverLevel.getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE
                    ? GolemGender.FEMALE
                    : GolemGender.MALE;
        }

        access.golemfamily$setGender(gender);
        access.golemfamily$setOre(ore);
        access.golemfamily$setSize(size);
        access.golemfamily$setLifeStage(lifeStage);
        if (lifeStage == GolemLifeStage.BABY) {
            access.golemfamily$setAgeTicks(0);
        }
        golem.setHealth(golem.getMaxHealth());

        serverLevel.addFreshEntity(golem);
        serverLevel.sendParticles(
                gender == GolemGender.FEMALE ? ParticleTypes.CHERRY_LEAVES : ParticleTypes.HAPPY_VILLAGER,
                sx, sy + 1.0 * size.renderScale, sz, 10, 0.4, 0.5, 0.4, 0.05
        );
        serverLevel.sendParticles(ParticleTypes.ENCHANT, sx, sy + 1.2 * size.renderScale, sz, 8, 0.35, 0.35, 0.35, 0.06);
        float pitch = lifeStage == GolemLifeStage.BABY ? 1.55f : (size == GolemSize.LARGE ? 0.75f : (size == GolemSize.SMALL ? 1.35f : 1.0f));
        golem.playSound(SoundEvents.ANVIL_USE, 0.65f, pitch);

        ItemStack stack = context.getItemInHand();
        if (player != null && !player.getAbilities().instabuild) {
            stack.shrink(1);
        }
        if (player instanceof ServerPlayer serverPlayer) {
            String label = lifeStage == GolemLifeStage.BABY
                    ? "Baby " + ore.displayName + " Golem"
                    : size.displayName + " " + ore.displayName + " Golem";
            serverPlayer.sendOverlayMessage(Component.literal(
                    "Spawned " + label + " (" + gender.name() + ", " + Math.round(golem.getMaxHealth()) + " HP)!"
            ));
        }
        return InteractionResult.SUCCESS;
    }
}
