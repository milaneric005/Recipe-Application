package com.team10.recipes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateCategorySuggestionRequest(
        @NotBlank @Size(max = 150) String itemName,
        @NotBlank @Size(max = 100) String suggestedName,
        @Size(max = 1000) String explanation
) {
}
