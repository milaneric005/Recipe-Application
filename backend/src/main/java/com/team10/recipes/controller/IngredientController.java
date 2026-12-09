package com.team10.recipes.controller;

import com.team10.recipes.model.Ingredient;
import com.team10.recipes.model.Unit;
import com.team10.recipes.repository.IngredientRepository;
import com.team10.recipes.repository.UnitRepository;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Read-only lists for the recipe form.
@RestController
@RequestMapping("/api")
public class IngredientController {

    private final IngredientRepository ingredientRepository;
    private final UnitRepository unitRepository;

    public IngredientController(IngredientRepository ingredientRepository, UnitRepository unitRepository) {
        this.ingredientRepository = ingredientRepository;
        this.unitRepository = unitRepository;
    }

    @GetMapping("/ingredients")
    public List<Ingredient> getIngredients() {
        return ingredientRepository.findAllByOrderByNameAsc();
    }

    @GetMapping("/units")
    public List<Unit> getUnits() {
        return unitRepository.findAll(Sort.by("id"));
    }
}
