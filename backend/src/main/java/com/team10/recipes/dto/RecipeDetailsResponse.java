package com.team10.recipes.dto;

import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.RecipeIngredient;
import com.team10.recipes.model.RecipeOrigin;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record RecipeDetailsResponse(
        Long id,
        String title,
        Integer dishTypeId,
        String dishType,
        String author,
        Short servings,
        Integer totalTimeMinutes,
        String story,
        Double averageRating,
        String mainPhotoUrl,
        LocalDateTime createdAt,
        List<IngredientLine> ingredients,
        List<StepResponse> steps,
        String originCountry,
        String originRegion,
        String originCity
) {
    public record IngredientLine(
            Long ingredientId,
            String name,
            BigDecimal quantity,
            Integer unitId,
            String unit
    ) {
        static IngredientLine from(RecipeIngredient line) {
            return new IngredientLine(
                    line.getIngredient().getId(),
                    line.getIngredient().getName(),
                    line.getQuantity(),
                    line.getUnit() == null ? null : line.getUnit().getId(),
                    line.getUnit() == null ? null : line.getUnit().getAbbreviation()
            );
        }
    }

    public static RecipeDetailsResponse from(Recipe recipe) {
        RecipeOrigin origin = recipe.getOrigin();
        return new RecipeDetailsResponse(
                recipe.getId(),
                recipe.getTitle(),
                recipe.getDishType().getId(),
                recipe.getDishType().getName(),
                recipe.getAuthor().getUsername(),
                recipe.getServings(),
                recipe.getTotalTimeMinutes(),
                recipe.getStory(),
                recipe.getAverageRating(),
                recipe.getMainPhotoUrl(),
                recipe.getCreatedAt(),
                recipe.getIngredients().stream().map(IngredientLine::from).toList(),
                recipe.getSteps().stream().map(StepResponse::from).toList(),
                origin.country(),
                origin.region(),
                origin.city()

        );
    }
}
