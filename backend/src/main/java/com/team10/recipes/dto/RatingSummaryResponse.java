package com.team10.recipes.dto;

public record RatingSummaryResponse(
        Double averageRating,
        long ratingCount,
        Integer myScore
) {
}