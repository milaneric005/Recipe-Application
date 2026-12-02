package com.team10.recipes.dto;

public record ProfileResponse(
        String username,
        String profilePicture,
        String region,
        String bio,
        int recipeCount
) {
}