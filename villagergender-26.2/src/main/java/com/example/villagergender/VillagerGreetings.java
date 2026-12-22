package com.example.villagergender;

import net.minecraft.network.chat.Component;
import net.minecraft.util.RandomSource;

import java.util.List;

/**
 * Optional ambient greeting lines triggered when trading. Edit text via assets/villagergender/lang/en_us.json.
 */
public final class VillagerGreetings {
    private static final List<String> GREETING_KEYS = List.of(
            "message.villagergender.greeting.1",
            "message.villagergender.greeting.2",
            "message.villagergender.greeting.3",
            "message.villagergender.greeting.4"
    );

    private VillagerGreetings() {}

    public static Component pickRandomGreeting(RandomSource random) {
        return Component.translatable(GREETING_KEYS.get(random.nextInt(GREETING_KEYS.size())));
    }
}
