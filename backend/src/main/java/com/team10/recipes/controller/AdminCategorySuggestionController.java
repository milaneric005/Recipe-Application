package com.team10.recipes.controller;

import com.team10.recipes.dto.CategorySuggestionDecisionRequest;
import com.team10.recipes.dto.CategorySuggestionResponse;
import com.team10.recipes.service.CategorySuggestionService;
import com.team10.recipes.service.JwtService;
import io.jsonwebtoken.JwtException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/admin/category-suggestions")
public class AdminCategorySuggestionController {

    private final CategorySuggestionService suggestionService;
    private final JwtService jwtService;

    public AdminCategorySuggestionController(CategorySuggestionService suggestionService, JwtService jwtService) {
        this.suggestionService = suggestionService;
        this.jwtService = jwtService;
    }

    @GetMapping
    public List<CategorySuggestionResponse> getAll(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(defaultValue = "pending") String status) {
        return suggestionService.getAllForAdmin(currentUsername(authHeader), status);
    }

    @GetMapping("/{id}")
    public CategorySuggestionResponse getOne(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id) {
        return suggestionService.getOneForAdmin(currentUsername(authHeader), id);
    }

    @PutMapping("/{id}/accept")
    public CategorySuggestionResponse accept(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @Valid @RequestBody(required = false) CategorySuggestionDecisionRequest request) {
        return suggestionService.accept(currentUsername(authHeader), id, request);
    }

    @PutMapping("/{id}/reject")
    public CategorySuggestionResponse reject(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @Valid @RequestBody(required = false) CategorySuggestionDecisionRequest request) {
        return suggestionService.reject(currentUsername(authHeader), id, request);
    }

    @PutMapping("/{id}/alternative")
    public CategorySuggestionResponse alternative(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @Valid @RequestBody(required = false) CategorySuggestionDecisionRequest request) {
        return suggestionService.suggestAlternative(currentUsername(authHeader), id, request);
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
