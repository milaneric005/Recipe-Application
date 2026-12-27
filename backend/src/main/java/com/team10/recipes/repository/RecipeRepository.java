package com.team10.recipes.repository;

import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.RecipeOrigin;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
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

    List<Recipe> findByAuthor_UsernameIgnoreCaseAndRemovedFalseOrderByCreatedAtDesc(String username);

    @EntityGraph(attributePaths = {"author", "dishType"})
    List<Recipe> findByRemovedFalseAndOriginLatitudeNotNullAndOriginLongitudeNotNullOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"author", "dishType"})
    List<Recipe> findByRemovedFalseAndAuthorRegionLatitudeNotNullAndAuthorRegionLongitudeNotNullOrderByCreatedAtDesc();

    @Query("""
            SELECT DISTINCT new com.team10.recipes.model.RecipeOrigin(r.originCountry, r.originRegion, r.originCity)
            FROM Recipe r
            WHERE r.removed = false
            """)
    List<RecipeOrigin> findOrigins();

    @Query("SELECT DISTINCT r.authorRegionName FROM Recipe r WHERE r.removed = false AND r.authorRegionName IS NOT NULL")
    List<String> findAuthorRegionNames();

    @Modifying(flushAutomatically = true)
    @Query(value = """
            UPDATE recipes
            SET author_region_lat = :latitude, author_region_lng = :longitude
            WHERE author_id = :authorId AND author_region_name = :region AND author_region_lat IS NULL
            """, nativeQuery = true)
    void fillAuthorRegionCoordinates(@Param("authorId") Long authorId,
                                     @Param("region") String region,
                                     @Param("latitude") double latitude,
                                     @Param("longitude") double longitude);
}