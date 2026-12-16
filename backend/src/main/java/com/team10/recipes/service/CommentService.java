package com.team10.recipes.service;

import com.team10.recipes.dto.CommentRequest;
import com.team10.recipes.dto.CommentResponse;
import com.team10.recipes.model.Comment;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.CommentRepository;
import com.team10.recipes.repository.RecipeRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final RecipeRepository recipeRepository;
    private final EntityManager entityManager;

    public CommentService(CommentRepository commentRepository,
                          RecipeRepository recipeRepository,
                          EntityManager entityManager) {
        this.commentRepository = commentRepository;
        this.recipeRepository = recipeRepository;
        this.entityManager = entityManager;
    }

    // comments as a tree; sort applies to top-level comments, replies are always oldest first
    @Transactional(readOnly = true)
    public List<CommentResponse> getForRecipe(Long recipeId, String sort) {
        checkRecipeActive(recipeId);

        Map<Long, List<Comment>> byParent = new HashMap<>();
        for (Comment comment : commentRepository.findByRecipeIdOrderByCreatedAtAsc(recipeId)) {
            byParent.computeIfAbsent(comment.getParentId(), key -> new ArrayList<>()).add(comment);
        }

        List<CommentResponse> roots = build(null, byParent);
        if ("newest".equalsIgnoreCase(sort)) {
            Collections.reverse(roots);
        }
        return roots;
    }

    @Transactional
    public CommentResponse create(Long recipeId, User author, CommentRequest request) {
        checkRecipeActive(recipeId);

        if (request.parentId() != null) {
            commentRepository.findById(request.parentId())
                    .filter(parent -> parent.getRecipeId().equals(recipeId) && !parent.isRemoved())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment to reply to not found"));
        }

        Comment comment = new Comment();
        comment.setRecipeId(recipeId);
        comment.setAuthor(author);
        comment.setParentId(request.parentId());
        comment.setBody(request.body().trim());

        Comment saved = commentRepository.saveAndFlush(comment);
        entityManager.refresh(saved); // created_at and updated_at come from the database
        return CommentResponse.from(saved, List.of());
    }

    @Transactional
    public CommentResponse update(Long commentId, User user, CommentRequest request) {
        Comment comment = findOwnComment(commentId, user);
        comment.setBody(request.body().trim());
        comment.setEdited(true);
        comment.setUpdatedAt(OffsetDateTime.now());
        return CommentResponse.from(comment, List.of());
    }

    // soft delete: replies of a removed comment stay visible
    @Transactional
    public void delete(Long commentId, User user) {
        Comment comment = findOwnComment(commentId, user);
        comment.setRemoved(true);
        comment.setUpdatedAt(OffsetDateTime.now());
    }

    private List<CommentResponse> build(Long parentId, Map<Long, List<Comment>> byParent) {
        List<CommentResponse> result = new ArrayList<>();
        for (Comment comment : byParent.getOrDefault(parentId, List.of())) {
            List<CommentResponse> replies = build(comment.getId(), byParent);
            // a removed comment without replies is not shown at all
            if (comment.isRemoved() && replies.isEmpty()) {
                continue;
            }
            result.add(CommentResponse.from(comment, replies));
        }
        return result;
    }

    private Comment findOwnComment(Long commentId, User user) {
        Comment comment = commentRepository.findById(commentId)
                .filter(c -> !c.isRemoved())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found"));
        checkRecipeActive(comment.getRecipeId());
        if (!comment.getAuthor().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only change your own comments");
        }
        return comment;
    }

    private void checkRecipeActive(Long recipeId) {
        recipeRepository.findById(recipeId)
                .filter(recipe -> !recipe.isRemoved())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"));
    }
}