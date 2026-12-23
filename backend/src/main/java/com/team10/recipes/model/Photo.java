package com.team10.recipes.model;

import jakarta.persistence.*;

import java.time.OffsetDateTime;

// one table for all photos: recipe (main/additional), step or comment
@Entity
@Table(name = "photos")
public class Photo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // id of the user who uploaded the photo
    @Column(name = "uploaded_by", nullable = false)
    private Long uploadedBy;

    @Column(nullable = false, columnDefinition = "text")
    private String url;

    @Column(name = "recipe_id")
    private Long recipeId;

    @Column(name = "step_id")
    private Long stepId;

    @Column(name = "comment_id")
    private Long commentId;

    @Column(name = "is_main", nullable = false)
    private boolean main;

    @Column(name = "sort_order", nullable = false)
    private short sortOrder = 0;

    @Column(name = "is_removed", nullable = false)
    private boolean removed = false;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    public Photo() {
    }

    // recipe photo (main or additional)
    public Photo(Long uploadedBy, Long recipeId, boolean main) {
        this.uploadedBy = uploadedBy;
        this.recipeId = recipeId;
        this.main = main;
    }

    public Long getId() { return id; }

    public Long getUploadedBy() { return uploadedBy; }
    public void setUploadedBy(Long uploadedBy) { this.uploadedBy = uploadedBy; }
    public void setUploadedBy(User user) { this.uploadedBy = user.getId(); }

    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }

    public Long getRecipeId() { return recipeId; }
    public void setRecipeId(Long recipeId) { this.recipeId = recipeId; }

    public Long getStepId() { return stepId; }
    public void setStepId(Long stepId) { this.stepId = stepId; }

    public Long getCommentId() { return commentId; }
    public void setCommentId(Long commentId) { this.commentId = commentId; }

    public boolean isMain() { return main; }
    public void setMain(boolean main) { this.main = main; }

    public short getSortOrder() { return sortOrder; }
    public void setSortOrder(short sortOrder) { this.sortOrder = sortOrder; }

    public boolean isRemoved() { return removed; }
    public void setRemoved(boolean removed) { this.removed = removed; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
}