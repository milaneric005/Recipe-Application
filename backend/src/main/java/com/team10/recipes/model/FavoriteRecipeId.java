package com.team10.recipes.model;

import java.io.Serializable;
import java.util.Objects;

public class FavoriteRecipeId implements Serializable {

    private Long userId;
    private Long recipeId;

    public FavoriteRecipeId() {
    }

    public FavoriteRecipeId(Long userId, Long recipeId) {
        this.userId = userId;
        this.recipeId = recipeId;
    }

    public Long getUserId() { return userId; }
    public Long getRecipeId() { return recipeId; }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof FavoriteRecipeId other)) {
            return false;
        }
        return Objects.equals(userId, other.userId) && Objects.equals(recipeId, other.recipeId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, recipeId);
    }
}
