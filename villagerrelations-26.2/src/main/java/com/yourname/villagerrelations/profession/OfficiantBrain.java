package com.yourname.villagerrelations.profession;

import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.VillagerRelationsAccess;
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
 * Supports both brain-scheduled CeremonyTask execution and a direct per-officiant tick driver
 * so ceremonies always progress reliably on MC 26.2.
 */
public class OfficiantBrain {
    public record QueuedCeremony(UUID partnerA, UUID partnerB, BlockPos altarPos,
                                 int ringStandingBonus, UUID initiatorPlayerUuid) {}

    private static final Queue<QueuedCeremony> CEREMONY_QUEUE = new ArrayDeque<>();
    private static final Map<UUID, ActiveCeremonyState> ACTIVE_BY_OFFICIANT = new HashMap<>();
    public static final int CEREMONY_DURATION_TICKS = 100;
    public static final int GUEST_SEATING_CAPACITY = 12;

    private static final class ActiveCeremonyState {
        final QueuedCeremony ceremony;
        int timer = 0;

        ActiveCeremonyState(QueuedCeremony ceremony) {
            this.ceremony = ceremony;
        }
    }

    public static void queueCeremony(UUID a, UUID b, BlockPos altarPos, int ringBonus, UUID playerUuid) {
        CEREMONY_QUEUE.add(new QueuedCeremony(a, b, altarPos, ringBonus, playerUuid));
    }

    public static boolean hasQueuedCeremony() {
        return !CEREMONY_QUEUE.isEmpty() || !ACTIVE_BY_OFFICIANT.isEmpty();
    }

    public static void clearForOfficiant(UUID officiantUuid) {
        ACTIVE_BY_OFFICIANT.remove(officiantUuid);
    }

    public static void clearAll() {
        CEREMONY_QUEUE.clear();
        ACTIVE_BY_OFFICIANT.clear();
    }

    /**
     * Drives Officiant pathing to the Altar Stand and executing the 100-tick ceremony.
     * Called from VillagerEntityMixin for Officiant villagers so ceremonies always fire reliably.
     */
    public static void tickOfficiant(ServerLevel level, Villager officiant) {
        if (!OfficiantProfession.isOfficiant(officiant)) {
            return;
        }
        ActiveCeremonyState state = ACTIVE_BY_OFFICIANT.get(officiant.getUUID());
        if (state == null) {
            QueuedCeremony peek = CEREMONY_QUEUE.peek();
            if (peek == null) {
                return;
            }
            var entA = level.getEntity(peek.partnerA());
            var entB = level.getEntity(peek.partnerB());
            if (!(entA instanceof Villager va) || !(entB instanceof Villager vb)) {
                CEREMONY_QUEUE.poll();
                return;
            }

            Vec3 center = Vec3.atCenterOf(peek.altarPos());
            // Guide Officiant and engaged couple toward the Altar Stand
            if (officiant.distanceToSqr(center) > 9.0) {
                officiant.getNavigation().moveTo(center.x, center.y, center.z, 0.6);
            }
            if (va.distanceToSqr(center) > 16.0) {
                va.getNavigation().moveTo(center.x, center.y, center.z, 0.6);
            }
            if (vb.distanceToSqr(center) > 16.0) {
                vb.getNavigation().moveTo(center.x, center.y, center.z, 0.6);
            }

            if (officiant.distanceToSqr(center) <= 16.0
                    && va.distanceToSqr(center) <= 36.0
                    && vb.distanceToSqr(center) <= 36.0) {
                CEREMONY_QUEUE.poll();
                state = new ActiveCeremonyState(peek);
                ACTIVE_BY_OFFICIANT.put(officiant.getUUID(), state);
                beginCeremony(level, peek, va, vb);
            }
            return;
        }

        state.timer++;
        if (state.timer % 20 == 0) {
            level.sendParticles(ParticleTypes.HEART,
                    state.ceremony.altarPos().getX() + 0.5,
                    state.ceremony.altarPos().getY() + 1.4,
                    state.ceremony.altarPos().getZ() + 0.5,
                    4, 0.6, 0.4, 0.6, 0.02);
        }

        if (state.timer >= CEREMONY_DURATION_TICKS) {
            completeCeremony(level, state.ceremony);
            ACTIVE_BY_OFFICIANT.remove(officiant.getUUID());
        }
    }

    private static void setCeremonyPose(Villager villager, boolean value) {
        if (villager instanceof VillagerRelationsAccess access) {
            access.vr$setCeremonyPose(value);
        }
    }

    private static void beginCeremony(ServerLevel level, QueuedCeremony ceremony, Villager va, Villager vb) {
        setCeremonyPose(va, true);
        setCeremonyPose(vb, true);
        inviteGuests(level, ceremony.altarPos(), va.getUUID(), vb.getUUID());
    }

    private static void completeCeremony(ServerLevel level, QueuedCeremony ceremony) {
        if (level.getEntity(ceremony.partnerA()) instanceof Villager va
                && level.getEntity(ceremony.partnerB()) instanceof Villager vb) {
            setCeremonyPose(va, false);
            setCeremonyPose(vb, false);
            long worldDay = level.getOverworldClockTime() / 24000L;
            ServerPlayer initiator = ceremony.initiatorPlayerUuid() != null
                    ? level.getServer().getPlayerList().getPlayer(ceremony.initiatorPlayerUuid())
                    : null;
            RelationshipComponent.marry(va, vb, worldDay, ceremony.ringStandingBonus(), initiator);

            level.sendParticles(ParticleTypes.TOTEM_OF_UNDYING,
                    ceremony.altarPos().getX() + 0.5,
                    ceremony.altarPos().getY() + 1.5,
                    ceremony.altarPos().getZ() + 0.5,
                    45, 0.8, 0.8, 0.8, 0.25);
            level.playSound(null, ceremony.altarPos(), MRRegistries.WEDDING_BELL_CHIME,
                    SoundSource.NEUTRAL, 1.0f, 1.0f);

            if (initiator != null) {
                initiator.sendSystemMessage(
                        Component.literal("A wedding ceremony has concluded at the Altar Stand!"));
            }
        }
    }

    private static void inviteGuests(ServerLevel level, BlockPos altarPos, UUID a, UUID b) {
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
            if (ACTIVE_BY_OFFICIANT.containsKey(officiant.getUUID())) {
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
                beginCeremony(level, active, va, vb);
            }
        }

        @Override
        protected void tick(ServerLevel level, Villager officiant, long gameTime) {
            if (active == null) return;
            timer++;

            if (timer >= CEREMONY_DURATION_TICKS) {
                completeCeremony(level, active);
                active = null;
            }
        }

        @Override
        protected void stop(ServerLevel level, Villager officiant, long gameTime) {
            if (active != null) {
                if (level.getEntity(active.partnerA()) instanceof Villager va) {
                    setCeremonyPose(va, false);
                }
                if (level.getEntity(active.partnerB()) instanceof Villager vb) {
                    setCeremonyPose(vb, false);
                }
            }
            active = null;
            timer = 0;
        }

        @Override
        protected boolean canStillUse(ServerLevel level, Villager officiant, long gameTime) {
            return active != null && timer < CEREMONY_DURATION_TICKS;
        }
    }
}
