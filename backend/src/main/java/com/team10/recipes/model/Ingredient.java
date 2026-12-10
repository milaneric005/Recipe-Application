package com.team10.recipes.model;

import jakarta.persistence.*;

// Read-only mapping: only the columns recipe management needs.
@Entity
@Table(name = "ingredients")
public class Ingredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    public Long getId() { return id; }

    public String getName() { return name; }
}
