package com.example.villagergender;

public enum Gender {
    MALE(0, "♂"),
    FEMALE(1, "♀");

    private final int id;
    private final String symbol;

    Gender(int id, String symbol) {
        this.id = id;
        this.symbol = symbol;
    }

    public int id() {
        return this.id;
    }

    public String symbol() {
        return this.symbol;
    }

    public boolean isFemale() {
        return this == FEMALE;
    }

    public static Gender fromId(int id) {
        return id == 1 ? FEMALE : MALE;
    }
}
