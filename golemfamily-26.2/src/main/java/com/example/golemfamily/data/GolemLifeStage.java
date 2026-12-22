package com.example.golemfamily.data;

public enum GolemLifeStage {
    BABY(0.55f, 45.0),
    ADULT(1.0f, 100.0),
    ELDER(0.96f, 80.0);

    public final float renderScale;
    public final double maxHealth;

    GolemLifeStage(float renderScale, double maxHealth) {
        this.renderScale = renderScale;
        this.maxHealth = maxHealth;
    }
}
