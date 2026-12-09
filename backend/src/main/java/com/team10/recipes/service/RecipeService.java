package com.team10.recipes.service;

import com.team10.recipes.dto.PageResponse;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.repository.RecipeRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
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

    private static final int MAX_PAGE_SIZE = 50;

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
    public List<RecipeResponse> getByAuthor(String username) {
        return repository.findByAuthor_UsernameIgnoreCaseAndRemovedFalseOrderByCreatedAtDesc(username)
                .stream()
                .map(RecipeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<RecipeResponse> getNewest(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        Page<Recipe> result = repository.findByRemovedFalse(
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")));

        return new PageResponse<>(
                result.getContent().stream().map(RecipeResponse::from).toList(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<RecipeResponse> getPopular(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        List<Long> ids = repository.findPopularIds(safeSize, safePage * safeSize);
        Map<Long, Recipe> recipesById = repository.findAllById(ids)
                .stream()
                .collect(Collectors.toMap(Recipe::getId, recipe -> recipe));

        List<RecipeResponse> content = ids.stream()
                .map(recipesById::get)
                .filter(Objects::nonNull)
                .map(RecipeResponse::from)
                .toList();

        long total = repository.countPopular();
        int totalPages = (int) Math.ceil((double) total / safeSize);

        return new PageResponse<>(content, safePage, safeSize, total, totalPages);
    }

    @Transactional(readOnly = true)
    public RecipeResponse getById(Long id) {
        return repository.findById(id)
                .filter(recipe -> !recipe.isRemoved())
                .map(RecipeResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"));
    }
}