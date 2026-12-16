package com.team10.recipes.repository;

import com.team10.recipes.model.Rating;
import com.team10.recipes.model.RatingId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface RatingRepository extends JpaRepository<Rating, RatingId> {

    interface Stats {
        Double getAverage();
        Long getCount();
    }

    @Query(value = """
            SELECT avg_score::float8 AS average, rating_count AS count
            FROM recipe_rating_stats
            WHERE recipe_id = :recipeId
            """, nativeQuery = true)
    Optional<Stats> findStats(@Param("recipeId") Long recipeId);
}