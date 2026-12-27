package com.team10.recipes.service;

import com.team10.recipes.dto.GeoLocation;
import com.team10.recipes.dto.PageResponse;
import com.team10.recipes.dto.RecipeDetailsResponse;
import com.team10.recipes.dto.RecipeRequest;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.dto.StepRequest;
import com.team10.recipes.exception.GeocodingUnavailableException;
import com.team10.recipes.model.Ingredient;
import com.team10.recipes.model.PreparationMethod;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.RecipeIngredient;
import com.team10.recipes.model.RecipeOrigin;
import com.team10.recipes.model.Step;
import com.team10.recipes.model.Unit;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.DishTypeRepository;
import com.team10.recipes.repository.IngredientRepository;
import com.team10.recipes.repository.PreparationMethodRepository;
import com.team10.recipes.repository.RecipeRepository;
import com.team10.recipes.repository.UnitRepository;
import com.team10.recipes.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class RecipeService {

    private static final Logger log = LoggerFactory.getLogger(RecipeService.class);
    private static final int MAX_PAGE_SIZE = 50;

    private final RecipeRepository repository;
    private final UserRepository userRepository;
    private final DishTypeRepository dishTypeRepository;
    private final IngredientRepository ingredientRepository;
    private final UnitRepository unitRepository;
    private final PreparationMethodRepository preparationMethodRepository;
    private final EntityManager entityManager;
    private final GeocodingService geocodingService;

    public RecipeService(RecipeRepository repository,
                         UserRepository userRepository,
                         DishTypeRepository dishTypeRepository,
                         IngredientRepository ingredientRepository,
                         UnitRepository unitRepository,
                         PreparationMethodRepository preparationMethodRepository,
                         EntityManager entityManager,
                         GeocodingService geocodingService) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.dishTypeRepository = dishTypeRepository;
        this.ingredientRepository = ingredientRepository;
        this.unitRepository = unitRepository;
        this.preparationMethodRepository = preparationMethodRepository;
        this.entityManager = entityManager;
        this.geocodingService = geocodingService;
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getAll() {
        return repository.findByRemovedFalseOrderByCreatedAtDesc()
                .stream()
                .map(RecipeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getByAuthor(String username) {
        return repository.findByAuthor_UsernameIgnoreCaseAndRemovedFalseOrderByCreatedAtDesc(username)
                .stream()
                .map(RecipeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<RecipeResponse> getNewest(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        Page<Recipe> result = repository.findByRemovedFalse(
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")));

        return new PageResponse<>(
                result.getContent().stream().map(RecipeResponse::from).toList(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<RecipeResponse> getPopular(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        List<Long> ids = repository.findPopularIds(safeSize, safePage * safeSize);

        Map<Long, Recipe> recipesById = new HashMap<>();
        for (Recipe recipe : repository.findAllById(ids)) {
            recipesById.put(recipe.getId(), recipe);
        }

        List<RecipeResponse> content = new ArrayList<>();
        for (Long id : ids) {
            Recipe recipe = recipesById.get(id);
            if (recipe != null) {
                content.add(RecipeResponse.from(recipe));
            }
        }

        long total = repository.countPopular();
        int totalPages = (int) Math.ceil((double) total / safeSize);

        return new PageResponse<>(content, safePage, safeSize, total, totalPages);
    }

    @Transactional(readOnly = true)
    public RecipeDetailsResponse getById(Long id) {
        return RecipeDetailsResponse.from(findActive(id));
    }

    @Transactional
    public RecipeDetailsResponse create(String username, RecipeRequest request) {
        Recipe recipe = new Recipe();
        recipe.setAuthor(findUser(username));
        apply(recipe, request);
        return saveAndReload(recipe);
    }

    @Transactional
    public RecipeDetailsResponse update(String username, Long id, RecipeRequest request) {
        Recipe recipe = findOwned(username, id);
        apply(recipe, request);
        return saveAndReload(recipe);
    }

    @Transactional
    public void delete(String username, Long id) {
        repository.delete(findOwned(username, id));
    }

    private void apply(Recipe recipe, RecipeRequest request) {
        recipe.setTitle(request.title().trim());
        recipe.setDishType(dishTypeRepository.findById(request.dishTypeId())
                .orElseThrow(() -> badRequest("Dish type not found")));
        recipe.setServings(request.servings().shortValue());
        String story = request.story() == null ? "" : request.story().trim();
        recipe.setStory(story.isEmpty() ? null : story);

        if (request.steps() != null) {
            applySteps(recipe, request.steps());
        }

        recipe.getIngredients().clear();
        short position = 0;
        for (RecipeRequest.Line line : request.ingredients()) {
            Ingredient ingredient = ingredientRepository.findById(line.ingredientId())
                    .orElseThrow(() -> badRequest("Ingredient not found"));
            if (line.quantity() != null && line.unitId() == null) {
                throw badRequest("A unit is required when a quantity is given");
            }
            Unit unit = line.unitId() == null ? null : unitRepository.findById(line.unitId())
                    .orElseThrow(() -> badRequest("Unit not found"));
            recipe.getIngredients().add(new RecipeIngredient(recipe, ingredient, line.quantity(), unit, position++));
        }

        applyOrigin(recipe, request);
    }

    private void applyOrigin(Recipe recipe, RecipeRequest request) {
        if (request.originCountry() == null && request.originRegion() == null && request.originCity() == null) {
            return;
        }
        RecipeOrigin origin = new RecipeOrigin(request.originCountry(), request.originRegion(), request.originCity());
        if (origin.equals(recipe.getOrigin()) && recipe.getOriginLatitude() != null) {
            return;
        }
        GeoLocation location = origin.text() == null ? null : findOriginLocation(origin.text());
        recipe.setOrigin(origin);
        recipe.setOriginLatitude(location == null ? null : location.latitude());
        recipe.setOriginLongitude(location == null ? null : location.longitude());
    }

    private GeoLocation findOriginLocation(String place) {
        try {
            return geocodingService.find(place)
                    .orElseThrow(() -> badRequest("Origin location was not found"));
        } catch (GeocodingUnavailableException e) {
            log.warn("Recipe origin is saved without coordinates: {}", e.getMessage());
            return null;
        }
    }

    // total time is recalculated by the trg_recipe_total_time trigger
    private void applySteps(Recipe recipe, List<StepRequest> steps) {
        Map<String, PreparationMethod> methodsByName = new HashMap<>();
        for (PreparationMethod method : preparationMethodRepository.findAll()) {
            methodsByName.put(method.getName(), method);
        }

        recipe.getSteps().clear();
        short stepNumber = 1;
        for (StepRequest step : steps) {
            if (step.preparationType().isDurationRequired() && step.durationMinutes() == null) {
                throw badRequest("Step " + stepNumber + ": duration is required for this preparation type");
            }
            PreparationMethod method = methodsByName.get(step.preparationType().getDatabaseName());
            if (method == null) {
                throw badRequest("Preparation type not found");
            }
            recipe.getSteps().add(new Step(recipe, stepNumber, step.title().trim(), step.description().trim(),
                    method, step.durationMinutes()));
            stepNumber++;
        }
    }

    // refresh picks up DB-generated values (created_at, total time, rating, photo)
    private RecipeDetailsResponse saveAndReload(Recipe recipe) {
        Recipe saved = repository.saveAndFlush(recipe);
        entityManager.refresh(saved);
        return RecipeDetailsResponse.from(saved);
    }

    private Recipe findActive(Long id) {
        return repository.findById(id)
                .filter(recipe -> !recipe.isRemoved())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"));
    }

    private Recipe findOwned(String username, Long id) {
        Recipe recipe = findActive(id);
        if (!recipe.getAuthor().getId().equals(findUser(username).getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the author can change this recipe");
        }
        return recipe;
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}