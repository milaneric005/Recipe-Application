package com.team10.recipes.controller;

import com.team10.recipes.dto.FavoriteStatusResponse;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.service.CurrentUser;
import com.team10.recipes.service.FavoriteService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Favorites are private: every endpoint works only with the logged-in user's list.
@RestController
public class FavoriteController {

    private final FavoriteService favoriteService;
    private final CurrentUser currentUser;

    public FavoriteController(FavoriteService favoriteService, CurrentUser currentUser) {
        this.favoriteService = favoriteService;
        this.currentUser = currentUser;
    }

    @GetMapping("/api/users/me/favorites")
    public List<RecipeResponse> getFavorites(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return favoriteService.getFavorites(currentUser.require(authHeader));
    }

    @GetMapping("/api/recipes/{recipeId}/favorite")
    public FavoriteStatusResponse getStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long recipeId) {
        return favoriteService.getStatus(recipeId, currentUser.require(authHeader));
    }

    @PutMapping("/api/recipes/{recipeId}/favorite")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(@RequestHeader(value = "Authorization", required = false) String authHeader,
                    @PathVariable Long recipeId) {
        favoriteService.add(recipeId, currentUser.require(authHeader));
    }

    @DeleteMapping("/api/recipes/{recipeId}/favorite")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@RequestHeader(value = "Authorization", required = false) String authHeader,
                       @PathVariable Long recipeId) {
        favoriteService.remove(recipeId, currentUser.require(authHeader));
    }
}
