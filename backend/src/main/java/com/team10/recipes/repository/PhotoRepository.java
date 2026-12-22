package com.team10.recipes.repository;

import com.team10.recipes.model.Photo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PhotoRepository extends JpaRepository<Photo, Long> {

    // main photo of a recipe
    Optional<Photo> findFirstByRecipeIdAndMainTrue(Long recipeId);

    // photos of comments in the discussion
    List<Photo> findByCommentIdInAndRemovedFalseOrderBySortOrderAscIdAsc(Collection<Long> commentIds);

    long countByCommentIdAndRemovedFalse(Long commentId);
}