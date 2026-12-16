package com.team10.recipes.repository;

import com.team10.recipes.model.Comment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    List<Comment> findByRecipeIdOrderByCreatedAtAsc(Long recipeId);
}