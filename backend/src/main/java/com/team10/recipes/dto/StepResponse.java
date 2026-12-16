package com.team10.recipes.dto;

import com.team10.recipes.model.PreparationType;
import com.team10.recipes.model.Step;

public record StepResponse(
        Long id,
        Integer order,
        String title,
        String description,
        PreparationType preparationType,
        Integer durationMinutes
) {
    public static StepResponse from(Step step) {
        return new StepResponse(
                step.getId(),
                step.getStepOrder(),
                step.getTitle(),
                step.getDescription(),
                step.getPreparationType(),
                step.getDurationMinutes()
        );
    }
}