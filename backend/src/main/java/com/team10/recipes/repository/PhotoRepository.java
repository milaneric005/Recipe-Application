package com.team10.recipes.repository;

import com.team10.recipes.model.Photo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PhotoRepository extends JpaRepository<Photo, Long> {

    Optional<Photo> findFirstByRecipeIdAndMainTrue(Long recipeId);
}