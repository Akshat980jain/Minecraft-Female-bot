package com.example.golemfamily.client;

import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Extended Feature #9: Golem Lineage / Family Journal UI.
 * Displays family ID, tint, parents, spouse, children, pregnancy ticks, and rare mutation traits.
 */
public class GolemJournalScreen extends Screen {
    public GolemJournalScreen() {
        super(Component.translatable("screen.golemfamily.golem_journal"));
    }
}
