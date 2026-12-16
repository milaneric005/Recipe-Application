package com.team10.recipes.model;

import jakarta.persistence.*;
import org.hibernate.annotations.Formula;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "recipes")
public class Recipe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(nullable = false, length = 200)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dish_type_id", nullable = false)
    private DishType dishType;

    @Column(nullable = false)
    private Short servings;

    // maintained by the trg_recipe_total_time trigger (sum of step durations)
    @Column(name = "total_time_minutes", nullable = false, insertable = false, updatable = false)
    private Integer totalTimeMinutes;

    @Column(columnDefinition = "text")
    private String story;

    @Column(name = "is_removed", nullable = false)
    private boolean removed;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Formula("(SELECT s.avg_score FROM recipe_rating_stats s WHERE s.recipe_id = id)")
    private Double averageRating;

    @Formula("(SELECT p.url FROM photos p WHERE p.recipe_id = id AND p.is_main AND NOT p.is_removed LIMIT 1)")
    private String mainPhotoUrl;

    @OneToMany(mappedBy = "recipe", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<RecipeIngredient> ingredients = new ArrayList<>();
    
    @OneToMany(mappedBy = "recipe", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("stepOrder ASC")
    private List<Step> steps = new ArrayList<>();

    public Recipe() {
    }

    public Long getId() { return id; }

    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public DishType getDishType() { return dishType; }
    public void setDishType(DishType dishType) { this.dishType = dishType; }

    public Short getServings() { return servings; }
    public void setServings(Short servings) { this.servings = servings; }

    public Integer getTotalTimeMinutes() { return totalTimeMinutes; }

    public String getStory() { return story; }
    public void setStory(String story) { this.story = story; }

    public boolean isRemoved() { return removed; }
    public void setRemoved(boolean removed) { this.removed = removed; }

    public LocalDateTime getCreatedAt() { return createdAt; }

    public Double getAverageRating() { return averageRating; }

    public String getMainPhotoUrl() { return mainPhotoUrl; }

    public List<RecipeIngredient> getIngredients() { return ingredients; }
    
    public List<Step> getSteps() { return steps; }

    public void replaceSteps(List<Step> newSteps) {
        steps.clear();
        for (Step step : newSteps) {
            step.setRecipe(this);
            steps.add(step);
        }
    }
}