package com.team10.recipes.service;

import com.team10.recipes.dto.FavoriteStatusResponse;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.model.FavoriteRecipeId;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.FavoriteRecipeRepository;
import com.team10.recipes.repository.RecipeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class FavoriteService {

    private final FavoriteRecipeRepository favoriteRepository;
    private final RecipeRepository recipeRepository;

    public FavoriteService(FavoriteRecipeRepository favoriteRepository, RecipeRepository recipeRepository) {
        this.favoriteRepository = favoriteRepository;
        this.recipeRepository = recipeRepository;
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getFavorites(User user) {
        return favoriteRepository.findRecipesByUserId(user.getId())
                .stream()
                .map(RecipeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public FavoriteStatusResponse getStatus(Long recipeId, User user) {
        requireActiveRecipe(recipeId);
        return new FavoriteStatusResponse(
                favoriteRepository.existsById(new FavoriteRecipeId(user.getId(), recipeId)));
    }

    @Transactional
    public void add(Long recipeId, User user) {
        requireActiveRecipe(recipeId);
        favoriteRepository.add(user.getId(), recipeId);
    }

    @Transactional
    public void remove(Long recipeId, User user) {
        favoriteRepository.remove(user.getId(), recipeId);
    }

    private void requireActiveRecipe(Long recipeId) {
        recipeRepository.findById(recipeId)
                .filter(recipe -> !recipe.isRemoved())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"));
    }
}
