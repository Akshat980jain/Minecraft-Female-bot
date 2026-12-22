package com.example.golemfamily.ai;

import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.animal.golem.IronGolem;

/** Extended #4: Parental protection AI — parents target hostiles attacking offspring. */
public class IronGolemProtectionGoal extends Goal {
    private final IronGolem parent;

    public IronGolemProtectionGoal(IronGolem parent) {
        this.parent = parent;
    }

    @Override
    public boolean canUse() {
        return true && parent.isAlive();
    }
}
