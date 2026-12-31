package com.team10.recipes.dto;

import com.team10.recipes.model.UserIngredient;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UserIngredientResponse(
        Long id,
        Long ingredientId,
        String ingredientName,
        String brand,
        BigDecimal quantity,
        Integer unitId,
        String unitAbbreviation,
        LocalDate expiryDate
) {
    public static UserIngredientResponse from(UserIngredient item) {
        Integer unitId = null;
        String unitAbbreviation = null;
        if (item.getUnit() != null) {
            unitId = item.getUnit().getId();
            unitAbbreviation = item.getUnit().getAbbreviation();
        }
        return new UserIngredientResponse(
                item.getId(),
                item.getIngredient().getId(),
                item.getIngredient().getName(),
                item.getBrand(),
                item.getQuantity(),
                unitId,
                unitAbbreviation,
                item.getExpiryDate());
    }
}