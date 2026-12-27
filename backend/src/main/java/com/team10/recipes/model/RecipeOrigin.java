package com.team10.recipes.model;

import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public record RecipeOrigin(String country, String region, String city) {

    public RecipeOrigin {
        country = trimToNull(country);
        region = trimToNull(region);
        city = trimToNull(city);
    }

    public String text() {
        String text = Stream.of(city, region, country)
                .filter(Objects::nonNull)
                .collect(Collectors.joining(", "));
        return trimToNull(text);
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
