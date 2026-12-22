package com.team10.recipes.model;

import jakarta.persistence.*;

@Entity
@Table(name = "photos")
public class Photo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "uploaded_by", nullable = false)
    private Long uploadedBy;

    @Column(nullable = false, columnDefinition = "text")
    private String url;

    @Column(name = "recipe_id")
    private Long recipeId;

    @Column(name = "is_main", nullable = false)
    private boolean main;

    @Column(name = "sort_order", nullable = false)
    private short sortOrder = 0;

    @Column(name = "is_removed", nullable = false)
    private boolean removed = false;

    public Photo() {
    }

    public Photo(Long uploadedBy, Long recipeId, boolean main) {
        this.uploadedBy = uploadedBy;
        this.recipeId = recipeId;
        this.main = main;
    }

    public Long getId() { return id; }

    public Long getUploadedBy() { return uploadedBy; }

    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }

    public Long getRecipeId() { return recipeId; }

    public boolean isMain() { return main; }

    public boolean isRemoved() { return removed; }
    public void setRemoved(boolean removed) { this.removed = removed; }
}