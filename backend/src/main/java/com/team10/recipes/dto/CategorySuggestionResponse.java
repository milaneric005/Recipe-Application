package com.team10.recipes.dto;

import com.team10.recipes.model.CategorySuggestion;
import com.team10.recipes.model.CategorySuggestionStatus;
import com.team10.recipes.model.IngredientCategory;

import java.time.OffsetDateTime;

public record CategorySuggestionResponse(
        Long id,
        String itemName,
        String suggestedName,
        String explanation,
        CategorySuggestionStatus status,
        String author,
        Integer assignedCategoryId,
        String assignedCategoryName,
        String adminNote,
        String handledBy,
        OffsetDateTime createdAt,
        OffsetDateTime handledAt
) {
    public static CategorySuggestionResponse from(CategorySuggestion suggestion) {
        IngredientCategory category = suggestion.getAssignedCategory();
        return new CategorySuggestionResponse(
                suggestion.getId(),
                suggestion.getItemName(),
                suggestion.getSuggestedName(),
                suggestion.getExplanation(),
                suggestion.getStatus(),
                suggestion.getUser().getUsername(),
                category != null ? category.getId() : null,
                category != null ? category.getName() : null,
                suggestion.getAdminNote(),
                suggestion.getHandledBy() != null ? suggestion.getHandledBy().getUsername() : null,
                suggestion.getCreatedAt(),
                suggestion.getHandledAt()
        );
    }
}
