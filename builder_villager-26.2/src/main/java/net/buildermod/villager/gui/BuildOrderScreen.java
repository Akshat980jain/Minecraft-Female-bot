package net.buildermod.villager.gui;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;
import org.jspecify.annotations.Nullable;
import net.buildermod.villager.net.ModPayloads;

public final class BuildOrderScreen extends AbstractContainerScreen<BuildOrderScreenHandler> {
    private static final String[] BLUEPRINT_IDS = {
        "builder_villager:oak_cottage",
        "builder_villager:small_house",
        "builder_villager:wheat_farmstead",
        "builder_villager:storage_barn",
        "builder_villager:watchtower",
        "builder_villager:village_hall"
    };
    private static final String[] BLUEPRINT_LABELS = {
        "Oak Cottage (M · 3)",
        "Small House (S · 1)",
        "Wheat Farm (M · 3)",
        "Storage Barn (L · 6)",
        "Watchtower (S · 1)",
        "Village Hall (L · 6)"
    };
    private static final String[] DIRECTIONS = { "N", "E", "S", "W" };

    private int blueprintIndex = 0;
    private int directionIndex = 0;
    private @Nullable String coordXText = null;
    private @Nullable String coordYText = null;
    private @Nullable String coordZText = null;
    private @Nullable String coordError = null;
    private EditBox xBox;
    private EditBox yBox;
    private EditBox zBox;

    public BuildOrderScreen(BuildOrderScreenHandler handler, Inventory inventory, Component title) {
        // 176x274 gives a dedicated X/Y/Z coordinate row plus Direction, all action buttons, 27-slot storage, and player inventory
        super(handler, inventory, title, 176, 274);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;

        if (coordXText == null || coordYText == null || coordZText == null) {
            if (this.minecraft != null && this.minecraft.player != null) {
                BlockPos pos = this.minecraft.player.blockPosition();
                coordXText = String.valueOf(pos.getX());
                coordYText = String.valueOf(pos.getY());
                coordZText = String.valueOf(pos.getZ());
            } else {
                coordXText = "0";
                coordYText = "64";
                coordZText = "0";
            }
        }

        // Row 1: Blueprint selector + Guide Book
        this.addRenderableWidget(
            Button.builder(Component.literal("Plan: " + BLUEPRINT_LABELS[blueprintIndex]), btn -> {
                blueprintIndex = (blueprintIndex + 1) % BLUEPRINT_IDS.length;
                btn.setMessage(Component.literal("Plan: " + BLUEPRINT_LABELS[blueprintIndex]));
            }).bounds(x + 8, y + 18, 118, 16).build()
        );

        this.addRenderableWidget(
            Button.builder(Component.literal("Guide"), btn -> {
                if (this.minecraft != null) {
                    this.minecraft.gui.setScreen(new BuilderGuideScreen());
                }
            }).bounds(x + 129, y + 18, 39, 16).build()
        );

        // Row 2: Editable X / Y / Z starting coordinates + snap-to-player button ("Pos")
        xBox = createCoordBox(x + 16, y + 36, 34, "X", coordXText, val -> coordXText = val);
        yBox = createCoordBox(x + 61, y + 36, 28, "Y", coordYText, val -> coordYText = val);
        zBox = createCoordBox(x + 100, y + 36, 34, "Z", coordZText, val -> coordZText = val);
        this.addRenderableWidget(xBox);
        this.addRenderableWidget(yBox);
        this.addRenderableWidget(zBox);

        this.addRenderableWidget(
            Button.builder(Component.literal("Pos"), btn -> {
                if (this.minecraft != null && this.minecraft.player != null) {
                    BlockPos pos = this.minecraft.player.blockPosition();
                    coordXText = String.valueOf(pos.getX());
                    coordYText = String.valueOf(pos.getY());
                    coordZText = String.valueOf(pos.getZ());
                    xBox.setValue(coordXText);
                    yBox.setValue(coordYText);
                    zBox.setValue(coordZText);
                    coordError = null;
                }
            }).bounds(x + 137, y + 36, 31, 16).build()
        );

        // Row 3: Facing direction (N/E/S/W), Check Site, Recruit Builder
        this.addRenderableWidget(
            Button.builder(Component.literal("Dir: " + DIRECTIONS[directionIndex]), btn -> {
                directionIndex = (directionIndex + 1) % DIRECTIONS.length;
                btn.setMessage(Component.literal("Dir: " + DIRECTIONS[directionIndex]));
            }).bounds(x + 8, y + 54, 44, 16).build()
        );

        this.addRenderableWidget(
            Button.builder(Component.literal("Check Site"), btn -> {
                BlockPos target = parseInputCoords();
                if (target != null) {
                    ClientPlayNetworking.send(new ModPayloads.CheckLocationC2S(
                        this.menu.entityId,
                        BLUEPRINT_IDS[blueprintIndex],
                        target,
                        DIRECTIONS[directionIndex]
                    ));
                }
            }).bounds(x + 55, y + 54, 66, 16).build()
        );

        this.addRenderableWidget(
            Button.builder(Component.literal("Recruit"), btn ->
                ClientPlayNetworking.send(new ModPayloads.RecruitNearestC2S(this.menu.entityId))
            ).bounds(x + 124, y + 54, 44, 16).build()
        );

        // Row 4: Start Build (using typed X/Y/Z + Direction), Cancel & Refund, Materials
        this.addRenderableWidget(
            Button.builder(Component.literal("Start Build"), btn -> {
                BlockPos target = parseInputCoords();
                if (target != null) {
                    ClientPlayNetworking.send(new ModPayloads.StartOrderC2S(
                        this.menu.entityId,
                        BLUEPRINT_IDS[blueprintIndex],
                        target,
                        DIRECTIONS[directionIndex]
                    ));
                }
            }).bounds(x + 8, y + 72, 62, 16).build()
        );

        this.addRenderableWidget(
            Button.builder(Component.literal("Cancel"), btn ->
                ClientPlayNetworking.send(new ModPayloads.CancelOrderC2S(this.menu.entityId))
            ).bounds(x + 73, y + 72, 42, 16).build()
        );

        this.addRenderableWidget(
            Button.builder(Component.literal("Materials"), btn ->
                ClientPlayNetworking.send(new ModPayloads.ShowMaterialsC2S(
                    this.menu.entityId,
                    BLUEPRINT_IDS[blueprintIndex]
                ))
            ).bounds(x + 118, y + 72, 50, 16).build()
        );

        // Row 5: Dismiss All crew (right side, aligned with Storage status header)
        this.addRenderableWidget(
            Button.builder(Component.literal("Dismiss All"), btn ->
                ClientPlayNetworking.send(new ModPayloads.DismissCrewC2S(this.menu.entityId))
            ).bounds(x + 104, y + 90, 64, 15).build()
        );
    }

    private EditBox createCoordBox(int bx, int by, int width, String label, String initial, java.util.function.Consumer<String> onChange) {
        EditBox box = new EditBox(this.font, bx, by, width, 16, Component.literal(label));
        box.setMaxLength(8);
        box.setValue(initial);
        box.setResponder(val -> {
            String cleaned = val.replaceAll("[^0-9-]", "");
            if (cleaned.indexOf('-', 1) >= 0) {
                cleaned = (cleaned.startsWith("-") ? "-" : "") + cleaned.replace("-", "");
            }
            if (!cleaned.equals(val)) {
                box.setValue(cleaned);
                return;
            }
            onChange.accept(cleaned);
            coordError = null;
        });
        return box;
    }

    private @Nullable BlockPos parseInputCoords() {
        try {
            int cx = Integer.parseInt(xBox.getValue().trim());
            int cy = Integer.parseInt(yBox.getValue().trim());
            int cz = Integer.parseInt(zBox.getValue().trim());
            coordError = null;
            return new BlockPos(cx, cy, cz);
        } catch (NumberFormatException ex) {
            coordError = "Enter valid integer X / Y / Z";
            return null;
        }
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;

        // Blueprint & Brass outer frame + parchment body
        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF245075);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 3, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        // Coordinate labels beside X / Y / Z EditBoxes
        graphics.text(this.font, "X", x + 8, y + 40, 0xFF245075, false);
        graphics.text(this.font, "Y", x + 53, y + 40, 0xFF245075, false);
        graphics.text(this.font, "Z", x + 92, y + 40, 0xFF245075, false);

        // Live storage / mode / coordinate error status right above the 27-slot Foreman inventory
        if (coordError != null) {
            graphics.text(this.font, coordError, x + 8, y + 107, 0xFFB23A2A, false);
        } else {
            int used = this.menu.getOccupiedSlotCount();
            boolean full = this.menu.isStorageFull();
            boolean creative = this.minecraft != null && this.minecraft.player != null && this.minecraft.player.isCreative();
            String modeTag = creative ? " | Creative" : " | Survival";
            String storageLabel = full
                ? "FULL (27/27)" + modeTag
                : "Storage: " + used + "/27" + modeTag;
            graphics.text(this.font, storageLabel, x + 8, y + 94, full ? 0xFFB23A2A : 0xFF245075, false);
        }

        // Foreman 27-slot Material Storage bevel frames (matches slots 0..26 at x+8, y+118)
        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                drawSlotFrame(graphics, x + 7 + col * 18, y + 117 + row * 18);
            }
        }

        // Player Inventory bevel frames (matches 3x9 at y+190 and hotbar at y+248)
        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                drawSlotFrame(graphics, x + 7 + col * 18, y + 189 + row * 18);
            }
        }
        for (int col = 0; col < 9; col++) {
            drawSlotFrame(graphics, x + 7 + col * 18, y + 247);
        }
    }

    private void drawSlotFrame(GuiGraphicsExtractor graphics, int sx, int sy) {
        graphics.fill(sx, sy, sx + 18, sy + 18, 0xFF5E5649);
        graphics.fill(sx + 1, sy + 1, sx + 18, sy + 18, 0xFFFFFFFF);
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFC8C2B6);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
