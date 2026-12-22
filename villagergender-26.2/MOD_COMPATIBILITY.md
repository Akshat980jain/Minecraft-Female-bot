# Mod Compatibility Notes (Villager Gender)

| Mod | Notes |
| :--- | :--- |
| **MCA Reborn** | Disable `enableCustomNames`, `enableFamilyTree`, and `enableGenderedBreeding` when running alongside MCA so the two family systems do not compete. |
| **Villager Recruits** | Safe for gender & texture persistence; recruits keep their underlying villager UUID. |
| **Guard Villagers** | Fully compatible with texture variants and `VillagerProtectionHelper`. |
| **Easy Villagers** | Serialized NBT tags (`Gender`, `GenderName`, `SpouseUUID`) survive item pickup & placement automatically via `ValueOutput`/`ValueInput`. |
