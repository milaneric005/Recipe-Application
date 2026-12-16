package com.team10.recipes.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record RecipeRequest(
        @NotBlank @Size(max = 200) String title,
        @NotNull Integer dishTypeId,
        @NotNull @Min(1) @Max(100) Short servings,
        String story,
        @Valid List<StepRequest> steps
) {
}