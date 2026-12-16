package com.team10.recipes.repository;

import com.team10.recipes.model.FavoriteRecipe;
import com.team10.recipes.model.FavoriteRecipeId;
import com.team10.recipes.model.Recipe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FavoriteRecipeRepository extends JpaRepository<FavoriteRecipe, FavoriteRecipeId> {

    // newest favorites first, recipes removed by an administrator are skipped
    @Query("""
            SELECT r
            FROM FavoriteRecipe f
            JOIN Recipe r ON r.id = f.recipeId
            WHERE f.userId = :userId AND r.removed = false
            ORDER BY f.createdAt DESC
            """)
    List<Recipe> findRecipesByUserId(@Param("userId") Long userId);

    // adding the same recipe twice (e.g. a double click) is not an error
    @Modifying
    @Query(value = """
            INSERT INTO favorite_recipes (user_id, recipe_id)
            VALUES (:userId, :recipeId)
            ON CONFLICT DO NOTHING
            """, nativeQuery = true)
    void add(@Param("userId") Long userId, @Param("recipeId") Long recipeId);

    @Modifying
    @Query("DELETE FROM FavoriteRecipe f WHERE f.userId = :userId AND f.recipeId = :recipeId")
    void remove(@Param("userId") Long userId, @Param("recipeId") Long recipeId);
}
