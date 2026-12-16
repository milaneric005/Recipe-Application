package com.team10.recipes.dto;

import com.team10.recipes.model.PreparationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record StepRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 5000) String description,
        @NotNull PreparationType preparationType,
        @Positive Integer durationMinutes
) {
}