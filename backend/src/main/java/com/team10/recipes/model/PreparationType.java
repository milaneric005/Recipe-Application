package com.team10.recipes.model;

// databaseName matches preparation_types.name from recipes.sql
public enum PreparationType {
    BOILING("Boiling", true),
    BAKING("Baking", true),
    FRYING("Frying", true),
    STEWING("Stewing", true),
    GRILLING("Grilling", true),
    BREADING("Breading and frying", true),
    STEAMING("Steaming", true),
    NO_HEAT("No heat treatment", false),
    OTHER("Other", false);

    private final String databaseName;
    private final boolean durationRequired;

    PreparationType(String databaseName, boolean durationRequired) {
        this.databaseName = databaseName;
        this.durationRequired = durationRequired;
    }

    public String getDatabaseName() {
        return databaseName;
    }

    public boolean isDurationRequired() {
        return durationRequired;
    }

    public static PreparationType fromDatabaseName(String name) {
        for (PreparationType type : values()) {
            if (type.databaseName.equals(name)) {
                return type;
            }
        }
        return OTHER;
    }
}
