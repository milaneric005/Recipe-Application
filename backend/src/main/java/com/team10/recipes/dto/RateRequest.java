package com.team10.recipes.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record RateRequest(
        @NotNull @Min(1) @Max(5) Integer score
) {
}