package com.team10.recipes.controller;

import com.team10.recipes.dto.RateRequest;
import com.team10.recipes.dto.RatingSummaryResponse;
import com.team10.recipes.service.CurrentUser;
import com.team10.recipes.service.RatingService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/recipes/{recipeId}/rating")
public class RatingController {

    private final RatingService ratingService;
    private final CurrentUser currentUser;

    public RatingController(RatingService ratingService, CurrentUser currentUser) {
        this.ratingService = ratingService;
        this.currentUser = currentUser;
    }

    // public: a guest sees the average and the count, a logged-in user also sees their own score
    @GetMapping
    public RatingSummaryResponse get(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                     @PathVariable Long recipeId) {
        return ratingService.getSummary(recipeId, currentUser.optional(authHeader).orElse(null));
    }

    @PutMapping
    public RatingSummaryResponse rate(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                      @PathVariable Long recipeId,
                                      @Valid @RequestBody RateRequest request) {
        return ratingService.rate(recipeId, currentUser.require(authHeader), request.score());
    }
}