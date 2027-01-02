package com.team10.recipes.service;

import com.team10.recipes.dto.PageResponse;
import com.team10.recipes.dto.RecipeResponse;
import com.team10.recipes.dto.RecipeSearchCriteria;
import com.team10.recipes.model.PreparationType;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.repository.RecipeSearchRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.hibernate.query.NativeQuery;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

// basic (by name) and advanced (filters) recipe search - 6
@Service
public class RecipeSearchService {

    private static final int MAX_PAGE_SIZE = 50;
    private static final int MAX_QUERY_LENGTH = 100;

    private final RecipeSearchRepository repository;
    private final EntityManager entityManager;

    public RecipeSearchService(RecipeSearchRepository repository, EntityManager entityManager) {
        this.repository = repository;
        this.entityManager = entityManager;
    }

    // sort: "popular" (best rated in the last 30 days first), "newest" or "name"
    @Transactional(readOnly = true)
    public PageResponse<RecipeResponse> search(RecipeSearchCriteria criteria, String sort, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        validateTime(criteria.minTime(), criteria.maxTime());

        Map<String, Object> params = new HashMap<>();
        String where = buildWhere(criteria, params);

        Query countQuery = entityManager.createNativeQuery("SELECT COUNT(*) FROM recipes r" + where);
        bind(countQuery, params);
        long total = ((Number) countQuery.getSingleResult()).longValue();

        Query idQuery = entityManager.createNativeQuery(idSelect(sort) + where
                + orderBy(sort) + " LIMIT :limit OFFSET :offset");
        bind(idQuery, params);
        idQuery.setParameter("limit", safeSize);
        idQuery.setParameter("offset", (long) safePage * safeSize);

        List<Long> ids = new ArrayList<>();
        for (Object id : idQuery.getResultList()) {
            ids.add(((Number) id).longValue());
        }

        // load the recipes and keep the order from the search query
        Map<Long, Recipe> byId = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Recipe recipe : repository.findByIdIn(ids)) {
                byId.put(recipe.getId(), recipe);
            }
        }
        List<RecipeResponse> content = new ArrayList<>();
        for (Long id : ids) {
            Recipe recipe = byId.get(id);
            if (recipe != null) {
                content.add(RecipeResponse.from(recipe));
            }
        }

        int totalPages = (int) Math.ceil((double) total / safeSize);
        return new PageResponse<>(content, safePage, safeSize, total, totalPages);
    }

    @Transactional(readOnly = true)
    public Set<Long> findIds(RecipeSearchCriteria criteria) {
        validateTime(criteria.minTime(), criteria.maxTime());

        Map<String, Object> params = new HashMap<>();
        Query query = entityManager.createNativeQuery("SELECT r.id FROM recipes r" + buildWhere(criteria, params));
        bind(query, params);

        Set<Long> ids = new HashSet<>();
        for (Object id : query.getResultList()) {
            ids.add(((Number) id).longValue());
        }
        return ids;
    }

    private String idSelect(String sort) {
        return "popular".equalsIgnoreCase(sort)
                ? "SELECT r.id FROM recipes r LEFT JOIN popular_recipes_30d p ON p.recipe_id = r.id"
                : "SELECT r.id FROM recipes r";
    }

    // recipes without ratings in the last 30 days come after the rated ones
    private String orderBy(String sort) {
        if ("popular".equalsIgnoreCase(sort)) {
            return " ORDER BY p.avg_score DESC NULLS LAST, p.rating_count DESC NULLS LAST, r.created_at DESC, r.id DESC";
        }
        if ("newest".equalsIgnoreCase(sort)) {
            return " ORDER BY r.created_at DESC, r.id DESC";
        }
        return " ORDER BY r.title ASC, r.created_at DESC, r.id ASC";
    }

    private String buildWhere(RecipeSearchCriteria c, Map<String, Object> params) {
        StringBuilder sql = new StringBuilder(" WHERE r.is_removed = false");

        String term = c.query() == null ? "" : c.query().trim();
        if (!term.isEmpty()) {
            if (term.length() > MAX_QUERY_LENGTH) {
                term = term.substring(0, MAX_QUERY_LENGTH);
            }
            sql.append(" AND r.title ILIKE :title ESCAPE '\\'");
            params.put("title", "%" + escapeLike(term) + "%");
        }

        // dish type: the recipe is one of the chosen types
        if (hasValues(c.dishTypeIds())) {
            sql.append(" AND r.dish_type_id IN (:dishTypeIds)");
            params.put("dishTypeIds", c.dishTypeIds());
        }

        // diet type: the recipe has ALL chosen diet types (e.g. vegan and gluten free)
        if (hasValues(c.dietTypeIds())) {
            sql.append(" AND (SELECT COUNT(DISTINCT dt.diet_type_id) FROM recipe_diet_types dt")
               .append(" WHERE dt.recipe_id = r.id AND dt.diet_type_id IN (:dietTypeIds)) = :dietTypeCount");
            params.put("dietTypeIds", c.dietTypeIds());
            params.put("dietTypeCount", (long) new HashSet<>(c.dietTypeIds()).size());
        }

        // meal type: the recipe is for at least one of the chosen meals
        if (hasValues(c.mealTypeIds())) {
            sql.append(" AND EXISTS (SELECT 1 FROM recipe_meal_types mt")
               .append(" WHERE mt.recipe_id = r.id AND mt.meal_type_id IN (:mealTypeIds))");
            params.put("mealTypeIds", c.mealTypeIds());
        }

        // preparation type: at least one step uses one of the chosen types
        if (hasValues(c.preparationTypes())) {
            List<String> names = new ArrayList<>();
            for (PreparationType type : c.preparationTypes()) {
                names.add(type.getDatabaseName());
            }
            sql.append(" AND EXISTS (SELECT 1 FROM recipe_steps s JOIN preparation_types pt ON pt.id = s.preparation_type_id")
               .append(" WHERE s.recipe_id = r.id AND pt.name IN (:preparationNames))");
            params.put("preparationNames", names);
        }

        // allergens: only recipes that do NOT contain any of the chosen allergens
        if (hasValues(c.excludedAllergenIds())) {
            sql.append(" AND NOT EXISTS (SELECT 1 FROM recipe_allergens ra")
               .append(" WHERE ra.recipe_id = r.id AND ra.allergen_id IN (:allergenIds))");
            params.put("allergenIds", c.excludedAllergenIds());
        }

        if (c.minTime() != null) {
            sql.append(" AND r.total_time_minutes >= :minTime");
            params.put("minTime", c.minTime());
        }
        if (c.maxTime() != null) {
            sql.append(" AND r.total_time_minutes <= :maxTime");
            params.put("maxTime", c.maxTime());
        }
        return sql.toString();
    }

    private void validateTime(Integer minTime, Integer maxTime) {
        if ((minTime != null && minTime < 0) || (maxTime != null && maxTime < 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Preparation time cannot be negative");
        }
        if (minTime != null && maxTime != null && minTime > maxTime) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Minimum preparation time cannot be greater than the maximum");
        }
    }

    // lists are bound as parameter lists so "IN (:ids)" gets one placeholder per value
    private void bind(Query query, Map<String, Object> params) {
        params.forEach((name, value) -> {
            if (value instanceof Collection<?> values) {
                query.unwrap(NativeQuery.class).setParameterList(name, values);
            } else {
                query.setParameter(name, value);
            }
        });
    }

    private boolean hasValues(Collection<?> values) {
        return values != null && !values.isEmpty();
    }

    // % and _ typed by the user are searched as normal characters
    private String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}