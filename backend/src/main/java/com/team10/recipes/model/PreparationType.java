package com.team10.recipes.model;

// id = row in the preparation_types table (same order as the INSERT in recipes.sql)
public enum PreparationType {
    BOILING(1, true),
    BAKING(2, true),
    FRYING(3, true),
    STEWING(4, true),
    GRILLING(5, true),
    BREADING(6, true),
    STEAMING(7, true),
    NO_HEAT(8, false),
    OTHER(9, false);

    private final int id;
    private final boolean durationRequired;

    PreparationType(int id, boolean durationRequired) {
        this.id = id;
        this.durationRequired = durationRequired;
    }

    public int getId() {
        return id;
    }

    public boolean isDurationRequired() {
        return durationRequired;
    }

    public static PreparationType fromId(int id) {
        for (PreparationType type : values()) {
            if (type.id == id) {
                return type;
            }
        }
        throw new IllegalArgumentException("Unknown preparation type id: " + id);
    }
}