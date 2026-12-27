package com.yourname.villagerrelations.gametest;

import com.yourname.villagerrelations.block.CradleBlock;
import com.yourname.villagerrelations.block.DoubleBedBlock;
import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.RelationshipState;
import com.yourname.villagerrelations.data.StandingLedger;
import com.yourname.villagerrelations.registry.MRRegistries;
import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.item.DyeColor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Automated GameTest suite covering all 9 checks in Specification Sec. 21.1 (MC 26.2).
 */
public class VillagerRelationsGameTests {

    @GameTest
    public void testCourtshipViaRepeatedPoppies(GameTestHelper helper) {
        Villager a = helper.spawn(EntityTypes.VILLAGER, 1, 1, 1);
        Villager b = helper.spawn(EntityTypes.VILLAGER, 2, 1, 1);
        RelationshipComponent rcA = RelationshipComponent.get(a);
        for (int i = 0; i < 8; i++) {
            rcA.giveGift(a, b, b.getUUID(), "Partner", Identifier.withDefaultNamespace("poppy"), i);
        }
        helper.assertTrue(rcA.getState() == RelationshipState.COURTING,
                Component.literal("Expected COURTING state after 8 poppies (+64)"));
        helper.succeed();
    }

    @GameTest
    public void testAffectionDecayAfterInactivity(GameTestHelper helper) {
        Villager a = helper.spawn(EntityTypes.VILLAGER, 1, 1, 1);
        Villager b = helper.spawn(EntityTypes.VILLAGER, 2, 1, 1);
        RelationshipComponent rcA = RelationshipComponent.get(a);
        rcA.giveGift(a, b, b.getUUID(), "Partner", Identifier.withDefaultNamespace("netherite_scrap"), 0);
        rcA.giveGift(a, b, b.getUUID(), "Partner", Identifier.withDefaultNamespace("netherite_scrap"), 0);
        int before = rcA.getAffection();
        rcA.tickDaily(a, helper.getLevel(), VRConfig.get().affection.inactivityDaysBeforeDecay + 1);
        helper.assertTrue(rcA.getAffection() < before,
                Component.literal("Expected affection decay after inactivity window"));
        helper.succeed();
    }

    @GameTest
    public void testCeremonyMarriesBothParties(GameTestHelper helper) {
        Villager a = helper.spawn(EntityTypes.VILLAGER, 1, 1, 1);
        Villager b = helper.spawn(EntityTypes.VILLAGER, 2, 1, 1);
        RelationshipComponent.marry(a, b, 10, 2, null);
        helper.assertTrue(RelationshipComponent.get(a).getState() == RelationshipState.MARRIED,
                Component.literal("A must be MARRIED"));
        helper.assertTrue(b.getUUID().equals(RelationshipComponent.get(a).getSpouseUuid()),
                Component.literal("A spouse must be B"));
        helper.assertTrue(a.getUUID().equals(RelationshipComponent.get(b).getSpouseUuid()),
                Component.literal("B spouse must be A"));
        helper.succeed();
    }

    @GameTest
    public void testDivorceClearsSpousesAndResetsAffection(GameTestHelper helper) {
        Villager a = helper.spawn(EntityTypes.VILLAGER, 1, 1, 1);
        Villager b = helper.spawn(EntityTypes.VILLAGER, 2, 1, 1);
        RelationshipComponent.marry(a, b, 10, 0, null);
        RelationshipComponent.divorce(a, b, 12, "Test");
        helper.assertTrue(RelationshipComponent.get(a).getSpouseUuid() == null,
                Component.literal("A spouse must be cleared"));
        helper.assertTrue(RelationshipComponent.get(b).getSpouseUuid() == null,
                Component.literal("B spouse must be cleared"));
        helper.assertTrue(RelationshipComponent.get(a).getAffection() == 0,
                Component.literal("Affection must reset to 0"));
        helper.succeed();
    }

    @GameTest
    public void testSpouseDeathTriggersWidowedAndRecovers(GameTestHelper helper) {
        Villager a = helper.spawn(EntityTypes.VILLAGER, 1, 1, 1);
        Villager b = helper.spawn(EntityTypes.VILLAGER, 2, 1, 1);
        RelationshipComponent.marry(a, b, 5, 0, null);
        RelationshipComponent.get(a).onSpouseDied(a, 6, b.blockPosition());
        helper.assertTrue(RelationshipComponent.get(a).getState() == RelationshipState.WIDOWED,
                Component.literal("Must enter WIDOWED"));
        RelationshipComponent.get(a).tickDaily(a, helper.getLevel(), 7);
        helper.assertTrue(RelationshipComponent.get(a).getState() == RelationshipState.SINGLE,
                Component.literal("Must recover to SINGLE"));
        helper.succeed();
    }

    @GameTest
    public void testDoubleBedOnlyAllowsMarriedPair(GameTestHelper helper) {
        Villager a = helper.spawn(EntityTypes.VILLAGER, 1, 1, 1);
        Villager b = helper.spawn(EntityTypes.VILLAGER, 2, 1, 1);
        DoubleBedBlock bed = (DoubleBedBlock) MRRegistries.DOUBLE_BEDS.get(DyeColor.RED);
        helper.assertTrue(!bed.canSleepTwo(a, b),
                Component.literal("Unmarried villagers must not share double bed"));
        RelationshipComponent.marry(a, b, 1, 0, null);
        helper.assertTrue(bed.canSleepTwo(a, b),
                Component.literal("Married pair must share double bed"));
        helper.succeed();
    }

    @GameTest
    public void testCradleDetectsFamilyHome(GameTestHelper helper) {
        BlockPos bedPos = new BlockPos(2, 1, 2);
        BlockPos cradlePos = new BlockPos(4, 1, 2);
        helper.setBlock(bedPos, MRRegistries.DOUBLE_BEDS.get(DyeColor.WHITE).defaultBlockState());
        helper.setBlock(cradlePos, MRRegistries.CRADLE.defaultBlockState());
        helper.assertTrue(CradleBlock.isPartOfFamilyHome(helper.getLevel(), helper.absolutePos(cradlePos)),
                Component.literal("Cradle within 8x8x4 of DoubleBed must detect as Family Home"));
        helper.succeed();
    }

    @GameTest
    public void testStandingDeltasApplyCorrectly(GameTestHelper helper) {
        Villager a = helper.spawn(EntityTypes.VILLAGER, 1, 1, 1);
        Villager b = helper.spawn(EntityTypes.VILLAGER, 2, 1, 1);
        RelationshipComponent.marry(a, b, 1, 0, null);
        helper.assertTrue(RelationshipComponent.get(a).getStandingScore() == VRConfig.get().standing.marriageBonus,
                Component.literal("Marriage standing bonus mismatch"));
        RelationshipComponent.divorce(a, b, 2, "Check");
        int expected = VRConfig.get().standing.marriageBonus - VRConfig.get().divorce.standingPenalty;
        helper.assertTrue(RelationshipComponent.get(a).getStandingScore() == expected,
                Component.literal("Divorce penalty mismatch"));
        helper.succeed();
    }

    @GameTest
    public void testMayorElectionIsDeterministic(GameTestHelper helper) {
        Villager a = helper.spawn(EntityTypes.VILLAGER, 1, 1, 1);
        Villager b = helper.spawn(EntityTypes.VILLAGER, 2, 1, 1);
        RelationshipComponent.get(a).adjustStanding(30, "Seed", 1);
        RelationshipComponent.get(b).adjustStanding(50, "Seed", 1);
        StandingLedger ledger = new StandingLedger();
        Optional<UUID> winner = ledger.resolveElection(List.of(a, b), null);
        helper.assertTrue(winner.isPresent() && winner.get().equals(b.getUUID()),
                Component.literal("Highest standing candidate must deterministically win"));
        helper.succeed();
    }
}
