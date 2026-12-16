package com.team10.recipes.model;

import jakarta.persistence.*;

import java.time.OffsetDateTime;

@Entity
@Table(name = "favorite_recipes")
@IdClass(FavoriteRecipeId.class)
public class FavoriteRecipe {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Id
    @Column(name = "recipe_id")
    private Long recipeId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    public FavoriteRecipe() {
    }

    public Long getUserId() { return userId; }

    public Long getRecipeId() { return recipeId; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
}
