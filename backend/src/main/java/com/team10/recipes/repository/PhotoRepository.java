package com.team10.recipes.repository;

import com.team10.recipes.model.Photo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface PhotoRepository extends JpaRepository<Photo, Long> {

    List<Photo> findByCommentIdInAndRemovedFalseOrderBySortOrderAscIdAsc(Collection<Long> commentIds);

    long countByCommentIdAndRemovedFalse(Long commentId);
}