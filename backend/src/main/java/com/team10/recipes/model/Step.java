package com.team10.recipes.model;

import jakarta.persistence.*;

@Entity
@Table(name = "recipe_steps")
public class Step {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "recipe_id", nullable = false)
    private Recipe recipe;

    // step_number in the database starts at 1
    @Column(name = "step_number", nullable = false)
    private Short stepOrder;

    @Column(length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "text")
    private String description;

    @Convert(converter = PreparationTypeConverter.class)
    @Column(name = "preparation_type_id", nullable = false)
    private PreparationType preparationType;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    public Step() {
    }

    public Long getId() { return id; }

    public Recipe getRecipe() { return recipe; }
    public void setRecipe(Recipe recipe) { this.recipe = recipe; }

    public Integer getStepOrder() { return stepOrder == null ? null : stepOrder.intValue(); }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder == null ? null : stepOrder.shortValue(); }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public PreparationType getPreparationType() { return preparationType; }
    public void setPreparationType(PreparationType preparationType) { this.preparationType = preparationType; }

    public Integer getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }
}