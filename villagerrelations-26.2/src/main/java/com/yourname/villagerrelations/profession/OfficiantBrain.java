package com.yourname.villagerrelations.profession;

import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.entity.ai.behavior.Behavior;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

import java.util.*;

/**
 * Officiant AI brain & 100-tick CeremonyTask (Specification Sec. 4.4 & Sec. 10.2).
 */
public class OfficiantBrain {
    public record QueuedCeremony(UUID partnerA, UUID partnerB, BlockPos altarPos,
                                 int ringStandingBonus, UUID initiatorPlayerUuid) {}

    private static final Queue<QueuedCeremony> CEREMONY_QUEUE = new ArrayDeque<>();
    public static final int CEREMONY_DURATION_TICKS = 100;
    public static final int GUEST_SEATING_CAPACITY = 12;

    public static void queueCeremony(UUID a, UUID b, BlockPos altarPos, int ringBonus, UUID playerUuid) {
        CEREMONY_QUEUE.add(new QueuedCeremony(a, b, altarPos, ringBonus, playerUuid));
    }

    public static boolean hasQueuedCeremony() {
        return !CEREMONY_QUEUE.isEmpty();
    }

    public static class CeremonyTask extends Behavior<Villager> {
        private QueuedCeremony active;
        private int timer = 0;

        public CeremonyTask() {
            super(Map.of(), CEREMONY_DURATION_TICKS + 40);
        }

        @Override
        protected boolean checkExtraStartConditions(ServerLevel level, Villager officiant) {
            if (!OfficiantProfession.isOfficiant(officiant) || CEREMONY_QUEUE.isEmpty()) {
                return false;
            }
            QueuedCeremony peek = CEREMONY_QUEUE.peek();
            if (peek == null) return false;
            var a = level.getEntity(peek.partnerA());
            var b = level.getEntity(peek.partnerB());
            if (!(a instanceof Villager va) || !(b instanceof Villager vb)) {
                CEREMONY_QUEUE.poll();
                return false;
            }
            Vec3 center = Vec3.atCenterOf(peek.altarPos());
            return va.distanceToSqr(center) <= 36.0 && vb.distanceToSqr(center) <= 36.0;
        }

        @Override
        protected void start(ServerLevel level, Villager officiant, long gameTime) {
            this.active = CEREMONY_QUEUE.poll();
            this.timer = 0;
            if (active == null) return;

            if (level.getEntity(active.partnerA()) instanceof Villager va
                    && level.getEntity(active.partnerB()) instanceof Villager vb) {
                va.getEntityData().set(RelationshipComponent.CEREMONY_POSE, true);
                vb.getEntityData().set(RelationshipComponent.CEREMONY_POSE, true);
                inviteGuests(level, active.altarPos(), va.getUUID(), vb.getUUID());
            }
        }

        @Override
        protected void tick(ServerLevel level, Villager officiant, long gameTime) {
            if (active == null) return;
            timer++;

            if (timer >= CEREMONY_DURATION_TICKS) {
                if (level.getEntity(active.partnerA()) instanceof Villager va
                        && level.getEntity(active.partnerB()) instanceof Villager vb) {
                    long worldDay = level.getOverworldClockTime() / 24000L;
                    ServerPlayer initiator = active.initiatorPlayerUuid() != null
                            ? level.getServer().getPlayerList().getPlayer(active.initiatorPlayerUuid())
                            : null;
                    RelationshipComponent.marry(va, vb, worldDay, active.ringStandingBonus(), initiator);

                    level.sendParticles(ParticleTypes.TOTEM_OF_UNDYING,
                            active.altarPos().getX() + 0.5,
                            active.altarPos().getY() + 1.5,
                            active.altarPos().getZ() + 0.5,
                            45, 0.8, 0.8, 0.8, 0.25);
                    level.playSound(null, active.altarPos(), MRRegistries.WEDDING_BELL_CHIME,
                            SoundSource.NEUTRAL, 1.0f, 1.0f);

                    if (initiator != null) {
                        initiator.sendSystemMessage(
                                Component.literal("A wedding ceremony has concluded at the Altar Stand!"));
                    }
                }
                active = null;
            }
        }

        @Override
        protected void stop(ServerLevel level, Villager officiant, long gameTime) {
            if (active != null) {
                if (level.getEntity(active.partnerA()) instanceof Villager va) {
                    va.getEntityData().set(RelationshipComponent.CEREMONY_POSE, false);
                }
                if (level.getEntity(active.partnerB()) instanceof Villager vb) {
                    vb.getEntityData().set(RelationshipComponent.CEREMONY_POSE, false);
                }
            }
            active = null;
            timer = 0;
        }

        @Override
        protected boolean canStillUse(ServerLevel level, Villager officiant, long gameTime) {
            return active != null && timer < CEREMONY_DURATION_TICKS;
        }

        private void inviteGuests(ServerLevel level, BlockPos altarPos, UUID a, UUID b) {
            int minGuestStanding = VRConfig.get().standing.minStandingForWeddingGuest;
            List<Villager> guests = level.getEntitiesOfClass(
                    Villager.class,
                    new AABB(altarPos).inflate(48.0),
                    v -> !v.getUUID().equals(a) && !v.getUUID().equals(b)
                            && RelationshipComponent.get(v).getStandingScore() >= minGuestStanding
            );
            guests.stream()
                    .limit(GUEST_SEATING_CAPACITY)
                    .forEach(g -> g.getNavigation().moveTo(
                            altarPos.getX(), altarPos.getY(), altarPos.getZ(), 0.55));
        }
    }
}
