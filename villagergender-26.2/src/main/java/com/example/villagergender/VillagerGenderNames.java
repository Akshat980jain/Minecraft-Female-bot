package com.example.villagergender;

import net.minecraft.util.RandomSource;

import java.util.List;

/**
 * Curated english name pools assigned once when a villager spawns or is born.
 * Existing anvil custom names are preserved automatically.
 */
public final class VillagerGenderNames {
    private static final List<String> MALE_NAMES = List.of(
            "Arthur", "Bram", "Caleb", "Doran", "Elias", "Finn", "Gideon", "Henrik", "Isaac", "Jonas", "Kieran", "Lucas", "Milo", "Nolan", "Owen", "Peter", "Rowan", "Silas"
    );

    private static final List<String> FEMALE_NAMES = List.of(
            "Ada", "Brenna", "Clara", "Dahlia", "Elena", "Freya", "Greta", "Hanna", "Iris", "Julia", "Klara", "Lina", "Mara", "Nora", "Opal", "Petra", "Rosie", "Sylvia"
    );

    private static final List<String> SURNAMES = List.of(
            "Baker", "Miller", "Fletcher", "Alder", "Carter", "Thatcher", "Cooper", "Oakley", "Mercer", "Greenwood", "Tanner", "Shepherd"
    );

    private VillagerGenderNames() {}

    public static String pickName(Gender gender, RandomSource random) {
        List<String> pool = gender.isFemale() ? FEMALE_NAMES : MALE_NAMES;
        return pool.get(random.nextInt(pool.size()));
    }

    public static String pickSurname(RandomSource random) {
        return SURNAMES.get(random.nextInt(SURNAMES.size()));
    }
}
