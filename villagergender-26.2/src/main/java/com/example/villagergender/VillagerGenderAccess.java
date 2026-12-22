package com.example.villagergender;

public interface VillagerGenderAccess {
    Gender villagergender$getGender();

    void villagergender$setGender(Gender gender);

    boolean villagergender$isGenderInitialized();

    void villagergender$ensureGenderInitialized();

    String villagergender$getFirstName();

    void villagergender$setFirstName(String name);

    String villagergender$getSurname();

    void villagergender$setSurname(String surname);

    int villagergender$getVariantIndex();

    void villagergender$setVariantIndex(int index);

    VillagerFamilyData villagergender$getFamilyData();
}
