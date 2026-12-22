package com.example.golemfamily.client;

import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Unified Build-Order GUI (Design Spec §3.3):
 *  1. Pick a blueprint first (determines footprint size)
 *  2. Enter X/Z (auto ground Y) or click "Use My Position"
 *  3. Choose fixed cardinal rotation (N / E / S / W)
 *  4. Click Check Location (range cap, rotation-adjusted bounds, overlap rejection)
 *  5. Live material checklist (always capped at 100%)
 *  6. Start button (skipped automatically server-side for Creative mode)
 *  7. Cancel button (available before Start; refunds materials & frees reservation)
 */
public class BuilderOrderScreen extends Screen {
    public BuilderOrderScreen() {
        super(Component.translatable("screen.golemfamily.builder_order"));
    }
}
