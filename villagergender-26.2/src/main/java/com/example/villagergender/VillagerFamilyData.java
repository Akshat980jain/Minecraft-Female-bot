package com.example.villagergender;

import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Lightweight family tree record linked to each villager entity via NBT.
 */
public final class VillagerFamilyData {
    private String spouseUuid = "";
    private String parentAUuid = "";
    private String parentBUuid = "";
    private final List<String> childUuids = new ArrayList<>();

    public String spouseUuid() { return this.spouseUuid; }
    public String parentAUuid() { return this.parentAUuid; }
    public String parentBUuid() { return this.parentBUuid; }
    public List<String> childUuids() { return List.copyOf(this.childUuids); }

    public void setSpouse(UUID uuid) { this.spouseUuid = uuid == null ? "" : uuid.toString(); }
    public void setParents(UUID a, UUID b) {
        this.parentAUuid = a == null ? "" : a.toString();
        this.parentBUuid = b == null ? "" : b.toString();
    }
    public void addChild(UUID uuid) {
        if (uuid == null) return;
        String id = uuid.toString();
        if (!this.childUuids.contains(id) && this.childUuids.size() < 24) {
            this.childUuids.add(id);
        }
    }

    public boolean isCloseRelative(UUID selfUuid, UUID otherUuid) {
        if (selfUuid == null || otherUuid == null) return false;
        if (selfUuid.equals(otherUuid)) return true;
        String other = otherUuid.toString();
        return other.equals(this.parentAUuid)
                || other.equals(this.parentBUuid)
                || this.childUuids.contains(other);
    }

    public boolean isCloseRelative(UUID selfUuid, UUID otherUuid, VillagerFamilyData otherData) {
        if (isCloseRelative(selfUuid, otherUuid)) return true;
        if (otherData == null) return false;
        if (otherData.isCloseRelative(otherUuid, selfUuid)) return true;
        // Sibling check: share at least one known parent UUID
        boolean shareParentA = !this.parentAUuid.isEmpty()
                && (this.parentAUuid.equals(otherData.parentAUuid) || this.parentAUuid.equals(otherData.parentBUuid));
        boolean shareParentB = !this.parentBUuid.isEmpty()
                && (this.parentBUuid.equals(otherData.parentAUuid) || this.parentBUuid.equals(otherData.parentBUuid));
        return shareParentA || shareParentB;
    }

    public void save(ValueOutput output) {
        output.putString("SpouseUUID", this.spouseUuid);
        output.putString("ParentAUUID", this.parentAUuid);
        output.putString("ParentBUUID", this.parentBUuid);
        output.putString("ChildUUIDs", String.join(",", this.childUuids));
    }

    public void load(ValueInput input) {
        this.spouseUuid = input.getStringOr("SpouseUUID", "");
        this.parentAUuid = input.getStringOr("ParentAUUID", "");
        this.parentBUuid = input.getStringOr("ParentBUUID", "");
        this.childUuids.clear();
        String raw = input.getStringOr("ChildUUIDs", "");
        if (!raw.isEmpty()) {
            for (String token : raw.split(",")) {
                if (!token.isBlank()) this.childUuids.add(token.trim());
            }
        }
    }
}
