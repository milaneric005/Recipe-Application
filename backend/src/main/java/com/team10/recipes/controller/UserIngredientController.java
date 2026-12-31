package com.team10.recipes.controller;

import com.team10.recipes.dto.UserIngredientRequest;
import com.team10.recipes.dto.UserIngredientResponse;
import com.team10.recipes.service.CurrentUser;
import com.team10.recipes.service.UserIngredientService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// The user's own ingredients: every endpoint works only with the logged-in user's list
@RestController
@RequestMapping("/api/users/me/ingredients")
public class UserIngredientController {

    private final UserIngredientService service;
    private final CurrentUser currentUser;

    public UserIngredientController(UserIngredientService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<UserIngredientResponse> getAll(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return service.getAll(currentUser.require(authHeader));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserIngredientResponse create(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody UserIngredientRequest request) {
        return service.create(currentUser.require(authHeader), request);
    }

    @PutMapping("/{id}")
    public UserIngredientResponse update(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @Valid @RequestBody UserIngredientRequest request) {
        return service.update(currentUser.require(authHeader), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(value = "Authorization", required = false) String authHeader,
                       @PathVariable Long id) {
        service.delete(currentUser.require(authHeader), id);
    }
}