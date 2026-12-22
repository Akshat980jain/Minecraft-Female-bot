package com.example.golemfamily.data;

public enum GolemGender {
    MALE(0, "male"),
    FEMALE(1, "female"),
    BABY(2, "baby");

    private final int code;
    private final String textureKey;

    GolemGender(int code, String textureKey) {
        this.code = code;
        this.textureKey = textureKey;
    }

    public int getCode() { return code; }
    public String getTextureKey() { return textureKey; }

    public static GolemGender fromCode(int code) {
        return code == 1 ? FEMALE : MALE;
    }
}
