package com.team10.recipes.controller;

import com.team10.recipes.dto.PageResponse;
import com.team10.recipes.dto.RecipeDetailsResponse;
import com.team10.recipes.dto.RecipeRequest;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.service.JwtService;
import com.team10.recipes.service.RecipePhotoService;
import com.team10.recipes.service.RecipeService;
import io.jsonwebtoken.JwtException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {

    private final RecipeService service;
    private final JwtService jwtService;
    private final RecipePhotoService photoService;

    public RecipeController(RecipeService service, JwtService jwtService, RecipePhotoService photoService) {
        this.service = service;
        this.jwtService = jwtService;
        this.photoService = photoService;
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
    public RecipeDetailsResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RecipeDetailsResponse create(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                        @Valid @RequestBody RecipeRequest request) {
        return service.create(currentUsername(authHeader), request);
    }

    @PutMapping("/{id}")
    public RecipeDetailsResponse update(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                        @PathVariable Long id,
                                        @Valid @RequestBody RecipeRequest request) {
        return service.update(currentUsername(authHeader), id, request);
    }

    @PostMapping(value = "/{id}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public RecipeDetailsResponse uploadPhoto(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                             @PathVariable Long id,
                                             @RequestParam("file") MultipartFile file) {
        return photoService.setMainPhoto(currentUsername(authHeader), id, file);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(value = "Authorization", required = false) String authHeader,
                       @PathVariable Long id) {
        service.delete(currentUsername(authHeader), id);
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