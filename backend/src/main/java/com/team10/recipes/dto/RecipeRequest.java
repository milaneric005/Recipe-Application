package com.team10.recipes.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record RecipeRequest(
        @NotBlank @Size(max = 200) String title,
        @NotNull Integer dishTypeId,
        @NotNull @Min(1) @Max(100) Integer servings,
        @Size(max = 5000) String story,
        @NotEmpty @Valid List<Line> ingredients,
        // order of the list = order of the steps; null leaves the existing steps unchanged
        @Size(max = 100) @Valid List<StepRequest> steps,
        @Size(max = 100) String originCountry,
        @Size(max = 100) String originRegion,
        @Size(max = 100) String originCity
) {
    // quantity == null means "to taste"; a quantity needs a unit (DB check).
    public record Line(
            @NotNull Long ingredientId,
            @Positive BigDecimal quantity,
            Integer unitId
    ) {
    }
}
