package com.team10.recipes.model;

public enum PreparationType {
    BOILING(true), BAKING(true), FRYING(true), STEWING(true), GRILLING(true),
    BREADING(true), STEAMING(true), NO_HEAT(false), OTHER(false);

    private final boolean durationRequired;

    PreparationType(boolean durationRequired) {
        this.durationRequired = durationRequired;
    }

    public boolean isDurationRequired() {
        return durationRequired;
    }
}