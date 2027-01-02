package com.team10.recipes.dto;

import com.team10.recipes.model.MapMode;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.RecipeOrigin;

public record MapArea(String country, String region) {

    public static MapArea from(Recipe recipe, MapMode mode) {
        if (mode == MapMode.AUTHOR) {
            return new MapArea(null, RecipeOrigin.trimToNull(recipe.getAuthorRegionName()));
        }
        RecipeOrigin origin = recipe.getOrigin();
        return new MapArea(origin.country(), origin.region());
    }
}
