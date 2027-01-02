package com.team10.recipes.repository;

import com.team10.recipes.model.UserIngredient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface UserIngredientRepository extends JpaRepository<UserIngredient, Long> {

    @Query("""
            SELECT ui FROM UserIngredient ui
            JOIN FETCH ui.ingredient i
            LEFT JOIN FETCH ui.unit
            WHERE ui.user.id = :userId
            ORDER BY i.name ASC, ui.id ASC
            """)
    List<UserIngredient> findAllForUser(@Param("userId") Long userId);

    @Query("""
            SELECT ui FROM UserIngredient ui
            JOIN FETCH ui.ingredient
            LEFT JOIN FETCH ui.unit
            WHERE ui.id = :id AND ui.user.id = :userId
            """)
    Optional<UserIngredient> findForUser(@Param("id") Long id, @Param("userId") Long userId);

    // Items that expire between today and the limit and did not get a notification yet
    @Query("""
            SELECT ui FROM UserIngredient ui
            JOIN FETCH ui.ingredient
            JOIN FETCH ui.user
            WHERE ui.expiryDate BETWEEN :today AND :limit
              AND ui.expiryNotifiedAt IS NULL
            """)
    List<UserIngredient> findExpiringNotNotified(@Param("today") LocalDate today,
                                                 @Param("limit") LocalDate limit);
}