package com.team10.recipes.dto;

public record GeoLocation(
        String name,
        double latitude,
        double longitude,
        double south,
        double north,
        double west,
        double east
) {
}
