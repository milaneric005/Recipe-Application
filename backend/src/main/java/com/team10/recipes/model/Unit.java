package com.team10.recipes.model;

import jakarta.persistence.*;

@Entity
@Table(name = "units")
public class Unit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 50)
    private String name;

    @Column(nullable = false, unique = true, length = 15)
    private String abbreviation;

    public Integer getId() { return id; }

    public String getName() { return name; }

    public String getAbbreviation() { return abbreviation; }
}
