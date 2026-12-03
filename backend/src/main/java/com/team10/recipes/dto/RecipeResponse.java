package com.team10.recipes.dto;

import com.team10.recipes.model.Recipe;

import java.time.LocalDateTime;

public record RecipeResponse(
        Long id,
        String title,
        String dishType,
        String author,
        Short servings,
        Integer totalTimeMinutes,
        String story,
        Double averageRating,
        String mainPhotoUrl,
        LocalDateTime createdAt
) {
    public static RecipeResponse from(Recipe recipe) {
        return new RecipeResponse(
                recipe.getId(),
                recipe.getTitle(),
                recipe.getDishType().getName(),
                recipe.getAuthor().getUsername(),
                recipe.getServings(),
                recipe.getTotalTimeMinutes(),
                recipe.getStory(),
                recipe.getAverageRating(),
                recipe.getMainPhotoUrl(),
                recipe.getCreatedAt()
        );
    }
}