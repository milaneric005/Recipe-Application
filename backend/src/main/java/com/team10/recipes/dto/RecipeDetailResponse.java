package com.team10.recipes.dto;

import com.team10.recipes.model.Recipe;

import java.util.List;

public record RecipeDetailResponse(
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
        List<StepResponse> steps
) {
    public static RecipeDetailResponse from(Recipe recipe) {
        return new RecipeDetailResponse(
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
                recipe.getSteps().stream().map(StepResponse::from).toList()
        );
    }
}