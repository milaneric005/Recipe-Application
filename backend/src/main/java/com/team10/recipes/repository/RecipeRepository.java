package com.team10.recipes.repository;

import com.team10.recipes.model.Recipe;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {

    List<Recipe> findByRemovedFalseOrderByCreatedAtDesc();

    Page<Recipe> findByRemovedFalse(Pageable pageable);

    @Query(value = """
            SELECT p.recipe_id
            FROM popular_recipes_30d p
            JOIN recipes r ON r.id = p.recipe_id
            WHERE r.is_removed = false
            ORDER BY p.avg_score DESC, p.rating_count DESC
            LIMIT :size OFFSET :offset
            """, nativeQuery = true)
    List<Long> findPopularIds(@Param("size") int size, @Param("offset") int offset);

    @Query(value = """
            SELECT COUNT(*)
            FROM popular_recipes_30d p
            JOIN recipes r ON r.id = p.recipe_id
            WHERE r.is_removed = false
            """, nativeQuery = true)
    long countPopular();
    long countByAuthor_IdAndRemovedFalse(Long authorId);
    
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

    List<Recipe> findByAuthor_UsernameIgnoreCaseAndRemovedFalseOrderByCreatedAtDesc(String username);
}