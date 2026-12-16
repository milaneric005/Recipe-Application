package com.team10.recipes.service;

import com.team10.recipes.dto.RatingSummaryResponse;
import com.team10.recipes.model.Rating;
import com.team10.recipes.model.RatingId;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.RatingRepository;
import com.team10.recipes.repository.RecipeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;

@Service
public class RatingService {

    private final RatingRepository ratingRepository;
    private final RecipeRepository recipeRepository;

    public RatingService(RatingRepository ratingRepository, RecipeRepository recipeRepository) {
        this.ratingRepository = ratingRepository;
        this.recipeRepository = recipeRepository;
    }

    // user can be null (not logged in), then myScore is null
    @Transactional(readOnly = true)
    public RatingSummaryResponse getSummary(Long recipeId, User user) {
        findActiveRecipe(recipeId);
        return summary(recipeId, user);
    }

    // first rating creates a row, every next one only changes the score (one rating per user and recipe)
    @Transactional
    public RatingSummaryResponse rate(Long recipeId, User user, int score) {
        Recipe recipe = findActiveRecipe(recipeId);
        if (recipe.getAuthor().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot rate your own recipe");
        }

        Rating rating = ratingRepository.findById(new RatingId(recipeId, user.getId()))
                .orElseGet(() -> new Rating(recipeId, user.getId(), (short) score));
        rating.setScore((short) score);
        rating.setUpdatedAt(OffsetDateTime.now());
        ratingRepository.saveAndFlush(rating);

        return summary(recipeId, user);
    }

    private RatingSummaryResponse summary(Long recipeId, User user) {
        RatingRepository.Stats stats = ratingRepository.findStats(recipeId).orElse(null);
        Integer myScore = user == null ? null : ratingRepository.findById(new RatingId(recipeId, user.getId()))
                .map(r -> r.getScore().intValue())
                .orElse(null);
        return new RatingSummaryResponse(
                stats == null ? null : stats.getAverage(),
                stats == null ? 0 : stats.getCount(),
                myScore
        );
    }

    private Recipe findActiveRecipe(Long recipeId) {
        return recipeRepository.findById(recipeId)
                .filter(recipe -> !recipe.isRemoved())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"));
    }
}