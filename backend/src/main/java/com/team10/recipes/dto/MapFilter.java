package com.team10.recipes.dto;

import com.team10.recipes.model.RecipeOrigin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Objects;

public record MapFilter(
        List<Long> dishTypeIds,
        List<Long> mealTypeIds,
        @Size(max = 100) String country,
        @Size(max = 150) String region,
        Integer minTime,
        Integer maxTime,
        @Min(1) @Max(5) Integer minRating
) {
    public MapFilter {
        dishTypeIds = withoutNulls(dishTypeIds);
        mealTypeIds = withoutNulls(mealTypeIds);
        country = RecipeOrigin.trimToNull(country);
        region = RecipeOrigin.trimToNull(region);
    }

    public boolean hasSearchCriteria() {
        return !dishTypeIds.isEmpty() || !mealTypeIds.isEmpty() || minTime != null || maxTime != null;
    }

    public RecipeSearchCriteria toSearchCriteria() {
        return new RecipeSearchCriteria(null, dishTypeIds, null, mealTypeIds, null, null, minTime, maxTime);
    }

    private static List<Long> withoutNulls(List<Long> ids) {
        return ids == null ? List.of() : ids.stream().filter(Objects::nonNull).toList();
    }
}
