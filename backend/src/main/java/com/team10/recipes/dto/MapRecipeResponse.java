package com.team10.recipes.dto;

import com.team10.recipes.model.MapMode;
import com.team10.recipes.model.Recipe;

public record MapRecipeResponse(
        RecipeResponse recipe,
        String origin,
        String authorRegion,
        double latitude,
        double longitude
) {
    public static MapRecipeResponse from(Recipe recipe, MapMode mode) {
        boolean byOrigin = mode == MapMode.ORIGIN;
        return new MapRecipeResponse(
                RecipeResponse.from(recipe),
                recipe.getOrigin().text(),
                recipe.getAuthorRegionName(),
                byOrigin ? recipe.getOriginLatitude() : recipe.getAuthorRegionLatitude(),
                byOrigin ? recipe.getOriginLongitude() : recipe.getAuthorRegionLongitude()
        );
    }
}
