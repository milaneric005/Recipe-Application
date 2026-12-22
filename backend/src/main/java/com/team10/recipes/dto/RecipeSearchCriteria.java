package com.team10.recipes.dto;

import com.team10.recipes.model.PreparationType;

import java.util.List;

// every filter is optional; filters that are sent are combined (AND)
public record RecipeSearchCriteria(
        String query,
        List<Long> dishTypeIds,
        List<Long> dietTypeIds,
        List<Long> mealTypeIds,
        List<PreparationType> preparationTypes,
        List<Long> excludedAllergenIds,
        Integer minTime,
        Integer maxTime
) {
}