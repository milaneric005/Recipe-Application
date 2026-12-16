package com.team10.recipes.model;

import jakarta.persistence.*;

import java.time.OffsetDateTime;

@Entity
@Table(name = "ratings")
@IdClass(RatingId.class)
public class Rating {

    @Id
    @Column(name = "recipe_id")
    private Long recipeId;

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false)
    private Short score;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false)
    private OffsetDateTime updatedAt;

    public Rating() {
    }

    public Rating(Long recipeId, Long userId, Short score) {
        this.recipeId = recipeId;
        this.userId = userId;
        this.score = score;
    }

    public Long getRecipeId() { return recipeId; }
    public Long getUserId() { return userId; }

    public Short getScore() { return score; }
    public void setScore(Short score) { this.score = score; }

    public OffsetDateTime getCreatedAt() { return createdAt; }

    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}