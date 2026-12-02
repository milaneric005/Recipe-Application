package com.team10.recipes.service;

import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.repository.RecipeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class RecipeService {

    private final RecipeRepository repository;

    public RecipeService(RecipeRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getAll() {
        return repository.findByRemovedFalseOrderByCreatedAtDesc()
                .stream()
                .map(RecipeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getNewest() {
        return repository.findTop12ByRemovedFalseOrderByCreatedAtDesc()
                .stream()
                .map(RecipeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getPopular() {
        List<Long> ids = repository.findPopularIds();
        Map<Long, Recipe> recipesById = repository.findAllById(ids)
                .stream()
                .collect(Collectors.toMap(Recipe::getId, recipe -> recipe));

        return ids.stream()
                .map(recipesById::get)
                .filter(Objects::nonNull)
                .map(RecipeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public RecipeResponse getById(Long id) {
        return repository.findById(id)
                .filter(recipe -> !recipe.isRemoved())
                .map(RecipeResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"));
    }
}