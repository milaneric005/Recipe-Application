package com.team10.recipes.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UserIngredientRequest(
        @NotNull Long ingredientId,
        @Size(max = 100) String brand,
        @Positive BigDecimal quantity,
        Integer unitId,
        LocalDate expiryDate
) {
}