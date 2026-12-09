package com.team10.recipes.controller;

import com.team10.recipes.dto.CategorySuggestionResponse;
import com.team10.recipes.dto.CreateCategorySuggestionRequest;
import com.team10.recipes.service.CategorySuggestionService;
import com.team10.recipes.service.JwtService;
import io.jsonwebtoken.JwtException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/category-suggestions")
public class CategorySuggestionController {

    private final CategorySuggestionService suggestionService;
    private final JwtService jwtService;

    public CategorySuggestionController(CategorySuggestionService suggestionService, JwtService jwtService) {
        this.suggestionService = suggestionService;
        this.jwtService = jwtService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategorySuggestionResponse create(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody CreateCategorySuggestionRequest request) {
        return suggestionService.create(currentUsername(authHeader), request);
    }

    @GetMapping("/my")
    public List<CategorySuggestionResponse> getMine(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return suggestionService.getMine(currentUsername(authHeader));
    }

    private String currentUsername(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing token");
        }
        try {
            return jwtService.extractUsername(authHeader.substring(7));
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired token");
        }
    }
}
