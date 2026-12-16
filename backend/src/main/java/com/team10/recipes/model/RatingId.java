package com.team10.recipes.model;

import java.io.Serializable;
import java.util.Objects;

public class RatingId implements Serializable {

    private Long recipeId;
    private Long userId;

    public RatingId() {
    }

    public RatingId(Long recipeId, Long userId) {
        this.recipeId = recipeId;
        this.userId = userId;
    }

    public Long getRecipeId() { return recipeId; }
    public Long getUserId() { return userId; }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof RatingId other)) {
            return false;
        }
        return Objects.equals(recipeId, other.recipeId) && Objects.equals(userId, other.userId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(recipeId, userId);
    }
}