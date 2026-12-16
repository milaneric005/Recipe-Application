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

    @Column(name = "step_number", nullable = false)
    private Short stepNumber;

    @Column(length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "text")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "preparation_type_id", nullable = false)
    private PreparationMethod preparationMethod;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    public Step() {
    }

    public Step(Recipe recipe, short stepNumber, String title, String description,
                PreparationMethod preparationMethod, Integer durationMinutes) {
        this.recipe = recipe;
        this.stepNumber = stepNumber;
        this.title = title;
        this.description = description;
        this.preparationMethod = preparationMethod;
        this.durationMinutes = durationMinutes;
    }

    public Long getId() { return id; }

    public Short getStepNumber() { return stepNumber; }

    public String getTitle() { return title; }

    public String getDescription() { return description; }

    public PreparationMethod getPreparationMethod() { return preparationMethod; }

    public Integer getDurationMinutes() { return durationMinutes; }
}
