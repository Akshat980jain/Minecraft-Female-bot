package com.example.golemfamily.ai;

import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.animal.IronGolem;

/** Extended #5: Family following behavior for baby iron golems. */
public class IronGolemFollowFamilyGoal extends Goal {
    private final IronGolem child;

    public IronGolemFollowFamilyGoal(IronGolem child) {
        this.child = child;
    }

    @Override
    public boolean canUse() {
        return true && child.isAlive();
    }
}
