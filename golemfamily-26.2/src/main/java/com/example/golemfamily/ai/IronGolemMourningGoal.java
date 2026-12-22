package com.example.golemfamily.ai;

import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.animal.golem.IronGolem;

/** Extended #6: Mourning behavior — pauses and offers poppies when a relative dies. */
public class IronGolemMourningGoal extends Goal {
    private final IronGolem golem;

    public IronGolemMourningGoal(IronGolem golem) {
        this.golem = golem;
    }

    @Override
    public boolean canUse() {
        return true && golem.isAlive();
    }
}
