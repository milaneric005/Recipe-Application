package com.team10.recipes.model;

import jakarta.persistence.*;

// Read-only mapping of the preparation_types lookup table.
@Entity
@Table(name = "preparation_types")
public class PreparationMethod {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    public Integer getId() { return id; }

    public String getName() { return name; }
}
