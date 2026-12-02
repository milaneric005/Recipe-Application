package com.team10.recipes.repository;

import com.team10.recipes.model.Recipe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {

    List<Recipe> findByRemovedFalseOrderByCreatedAtDesc();

    List<Recipe> findTop12ByRemovedFalseOrderByCreatedAtDesc();

    @Query(value = """
            SELECT p.recipe_id
            FROM popular_recipes_30d p
            JOIN recipes r ON r.id = p.recipe_id
            WHERE r.is_removed = false
            ORDER BY p.avg_score DESC, p.rating_count DESC
            LIMIT 12
            """, nativeQuery = true)
    List<Long> findPopularIds();
}