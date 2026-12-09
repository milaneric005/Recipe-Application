package com.team10.recipes.dto;

import jakarta.validation.constraints.Size;

public record CategorySuggestionDecisionRequest(
        Integer categoryId,
        @Size(max = 1000) String adminNote
) {
}
