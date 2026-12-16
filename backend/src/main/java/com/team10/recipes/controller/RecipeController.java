package com.team10.recipes.controller;

import com.team10.recipes.dto.RecipeDetailResponse;
import com.team10.recipes.dto.RecipeRequest;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.service.CurrentUser;
import com.team10.recipes.service.RecipeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {

    private static final String AUTH = "Authorization";

    private final RecipeService service;
    private final CurrentUser currentUser;

    public RecipeController(RecipeService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<RecipeResponse> getAll() {
        return service.getAll();
    }

    @GetMapping("/newest")
    public List<RecipeResponse> getNewest() {
        return service.getNewest();
    }

    @GetMapping("/popular")
    public List<RecipeResponse> getPopular() {
        return service.getPopular();
    }

    @GetMapping("/{id}")
    public RecipeDetailResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RecipeDetailResponse create(@RequestHeader(value = AUTH, required = false) String auth,
                                       @Valid @RequestBody RecipeRequest request) {
        return service.create(currentUser.require(auth), request);
    }

    @PutMapping("/{id}")
    public RecipeDetailResponse update(@PathVariable Long id,
                                       @RequestHeader(value = AUTH, required = false) String auth,
                                       @Valid @RequestBody RecipeRequest request) {
        return service.update(id, currentUser.require(auth), request);
    }
}