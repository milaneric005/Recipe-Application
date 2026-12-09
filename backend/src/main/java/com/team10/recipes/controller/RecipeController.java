package com.team10.recipes.controller;

import com.team10.recipes.dto.PageResponse;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.service.RecipeService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {

    private final RecipeService service;

    public RecipeController(RecipeService service) {
        this.service = service;
    }

    @GetMapping
    public List<RecipeResponse> getAll() {
        return service.getAll();
    }

    @GetMapping("/author/{username}")
    public List<RecipeResponse> getByAuthor(@PathVariable String username) {
        return service.getByAuthor(username);
    }

    @GetMapping("/newest")
    public PageResponse<RecipeResponse> getNewest(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {
        return service.getNewest(page, size);
    }

    @GetMapping("/popular")
    public PageResponse<RecipeResponse> getPopular(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {
        return service.getPopular(page, size);
    }

    @GetMapping("/{id}")
    public RecipeResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }
}