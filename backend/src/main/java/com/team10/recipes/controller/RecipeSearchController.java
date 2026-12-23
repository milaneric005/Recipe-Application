package com.team10.recipes.controller;

import com.team10.recipes.dto.PageResponse;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.dto.RecipeSearchCriteria;
import com.team10.recipes.model.PreparationType;
import com.team10.recipes.service.RecipeSearchService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/recipes/search")
public class RecipeSearchController {

    private final RecipeSearchService service;

    public RecipeSearchController(RecipeSearchService service) {
        this.service = service;
    }

    // GET /api/recipes/search?q=pasta&dishTypeIds=1,2&dietTypeIds=3&mealTypeIds=1
    //     &preparationTypes=BAKING&excludedAllergenIds=3&minTime=10&maxTime=120&sort=popular&page=0&size=12
    // time is in minutes; sort is popular, newest or name; every parameter is optional
    @GetMapping
    public PageResponse<RecipeResponse> search(@RequestParam(defaultValue = "") String q,
                                               @RequestParam(required = false) List<Long> dishTypeIds,
                                               @RequestParam(required = false) List<Long> dietTypeIds,
                                               @RequestParam(required = false) List<Long> mealTypeIds,
                                               @RequestParam(required = false) List<PreparationType> preparationTypes,
                                               @RequestParam(required = false) List<Long> excludedAllergenIds,
                                               @RequestParam(required = false) Integer minTime,
                                               @RequestParam(required = false) Integer maxTime,
                                               @RequestParam(defaultValue = "name") String sort,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "12") int size) {
        RecipeSearchCriteria criteria = new RecipeSearchCriteria(q, dishTypeIds, dietTypeIds, mealTypeIds,
                preparationTypes, excludedAllergenIds, minTime, maxTime);
        return service.search(criteria, sort, page, size);
    }
}