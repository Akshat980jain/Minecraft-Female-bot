# Resource Pack Override Guide (Villager Gender)

Players can replace any skin, biome robe, profession outfit, or name pool **without editing the .jar**:

```
MyVillagerPack/
├── pack.mcmeta
└── assets/villagergender/
    ├── names/
    │   └── english.json
    └── textures/entity/villager/
        ├── female/
        │   ├── base.png
        │   ├── baby.png
        │   ├── biome/ (plains.png .. taiga.png)
        │   ├── variants/ (female_1.png .. female_4.png)
        │   └── profession/ (farmer.png, librarian.png, cleric.png, blacksmith.png, fletcher.png)
        └── male/variants/ (male_1.png .. male_3.png)
```

Keep textures **64×64 PNG** matching `docs/villager-uv-guide-64x64.png`.
