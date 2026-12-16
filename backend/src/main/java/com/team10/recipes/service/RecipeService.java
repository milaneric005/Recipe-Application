package com.team10.recipes.service;

import com.team10.recipes.dto.RecipeDetailResponse;
import com.team10.recipes.dto.RecipeRequest;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.dto.StepRequest;
import com.team10.recipes.model.DishType;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.Step;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.DishTypeRepository;
import com.team10.recipes.repository.RecipeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class RecipeService {

    private final RecipeRepository repository;
    private final DishTypeRepository dishTypeRepository;

    public RecipeService(RecipeRepository repository,
                         DishTypeRepository dishTypeRepository) {
        this.repository = repository;
        this.dishTypeRepository = dishTypeRepository;
    }

    // ---------- reading ----------

    @Transactional(readOnly = true)
    public List<RecipeResponse> getAll() {
        return repository.findByRemovedFalseOrderByCreatedAtDesc()
                .stream().map(RecipeResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getNewest() {
        return repository.findTop12ByRemovedFalseOrderByCreatedAtDesc()
                .stream().map(RecipeResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getPopular() {
        List<Long> ids = repository.findPopularIds();
        Map<Long, Recipe> recipesById = repository.findAllById(ids)
                .stream()
                .collect(Collectors.toMap(Recipe::getId, recipe -> recipe));

        return ids.stream()
                .map(recipesById::get)
                .filter(Objects::nonNull)
                .map(RecipeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public RecipeDetailResponse getById(Long id) {
        return RecipeDetailResponse.from(findActive(id));
    }

    // ---------- create / update (with steps) ----------

    @Transactional
    public RecipeDetailResponse create(User author, RecipeRequest request) {
        Recipe recipe = new Recipe();
        recipe.setAuthor(author);
        apply(recipe, request);
        return RecipeDetailResponse.from(repository.save(recipe));
    }

    @Transactional
    public RecipeDetailResponse update(Long id, User user, RecipeRequest request) {
        Recipe recipe = findActive(id);
        if (!recipe.getAuthor().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can edit only your own recipes");
        }
        apply(recipe, request);
        return RecipeDetailResponse.from(repository.save(recipe));
    }

    private void apply(Recipe recipe, RecipeRequest request) {
        DishType dishType = dishTypeRepository.findById(request.dishTypeId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown dish type"));

        List<StepRequest> stepRequests = request.steps() == null ? List.of() : request.steps();
        List<Step> steps = new ArrayList<>();
        int totalMinutes = 0;

        for (int i = 0; i < stepRequests.size(); i++) {
            StepRequest sr = stepRequests.get(i);
            Integer duration = sr.durationMinutes();

            // conditional validation: duration required for every type except NO_HEAT / OTHER
            if (sr.preparationType().isDurationRequired() && duration == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "steps[" + i + "].durationMinutes: duration is required for this preparation type");
            }

            Step step = new Step();
            step.setStepOrder(i + 1); // order = position in the submitted list
            step.setTitle(sr.title().trim());
            step.setDescription(blankToNull(sr.description()));
            step.setPreparationType(sr.preparationType());
            step.setDurationMinutes(duration);
            steps.add(step);

            totalMinutes += duration == null ? 0 : duration;
        }

        recipe.setTitle(request.title().trim());
        recipe.setDishType(dishType);
        recipe.setServings(request.servings());
        recipe.setStory(blankToNull(request.story()));
        recipe.replaceSteps(steps);
        recipe.setTotalTimeMinutes(totalMinutes); // total time is computed from steps
    }

    // ---------- helpers ----------

    private Recipe findActive(Long id) {
        return repository.findById(id)
                .filter(recipe -> !recipe.isRemoved())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}