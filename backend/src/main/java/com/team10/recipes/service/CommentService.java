package com.team10.recipes.service;

import com.team10.recipes.dto.CommentRequest;
import com.team10.recipes.dto.CommentResponse;
import com.team10.recipes.dto.PhotoResponse;
import com.team10.recipes.model.Comment;
import com.team10.recipes.model.Photo;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.CommentRepository;
import com.team10.recipes.repository.PhotoRepository;
import com.team10.recipes.repository.RecipeRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CommentService {

    public static final int MAX_PHOTOS_PER_COMMENT = 3;

    private final CommentRepository commentRepository;
    private final RecipeRepository recipeRepository;
    private final PhotoRepository photoRepository;
    private final PhotoStorageService photoStorage;
    private final EntityManager entityManager;

    public CommentService(CommentRepository commentRepository,
                          RecipeRepository recipeRepository,
                          PhotoRepository photoRepository,
                          PhotoStorageService photoStorage,
                          EntityManager entityManager) {
        this.commentRepository = commentRepository;
        this.recipeRepository = recipeRepository;
        this.photoRepository = photoRepository;
        this.photoStorage = photoStorage;
        this.entityManager = entityManager;
    }

    // comments as a tree; sort applies to top-level comments, replies are always oldest first
    @Transactional(readOnly = true)
    public List<CommentResponse> getForRecipe(Long recipeId, String sort) {
        checkRecipeActive(recipeId);

        List<Comment> comments = commentRepository.findByRecipeIdOrderByCreatedAtAsc(recipeId);

        Map<Long, List<Comment>> byParent = new HashMap<>();
        List<Long> commentIds = new ArrayList<>();
        for (Comment comment : comments) {
            byParent.computeIfAbsent(comment.getParentId(), key -> new ArrayList<>()).add(comment);
            commentIds.add(comment.getId());
        }

        Map<Long, List<PhotoResponse>> photosByComment = photosFor(commentIds);

        List<CommentResponse> roots = build(null, byParent, photosByComment);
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
        return CommentResponse.from(saved, List.of(), List.of());
    }

    @Transactional
    public CommentResponse update(Long commentId, User user, CommentRequest request) {
        Comment comment = findOwnComment(commentId, user);
        comment.setBody(request.body().trim());
        comment.setEdited(true);
        comment.setUpdatedAt(OffsetDateTime.now());
        return CommentResponse.from(comment, photosFor(List.of(commentId)).getOrDefault(commentId, List.of()), List.of());
    }

    // soft delete: replies of a removed comment stay visible
    @Transactional
    public void delete(Long commentId, User user) {
        Comment comment = findOwnComment(commentId, user);
        comment.setRemoved(true);
        comment.setUpdatedAt(OffsetDateTime.now());
    }

    // photos of the prepared dish; only the author of the comment can add them, at most 3 per comment
    @Transactional
    public List<PhotoResponse> addPhotos(Long commentId, User user, List<MultipartFile> files) {
        Comment comment = findOwnComment(commentId, user);

        if (files == null || files.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose at least one photo");
        }
        long existing = photoRepository.countByCommentIdAndRemovedFalse(comment.getId());
        if (existing + files.size() > MAX_PHOTOS_PER_COMMENT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A comment can have at most " + MAX_PHOTOS_PER_COMMENT + " photos");
        }

        // check every file first, so nothing is saved if one of them is wrong
        files.forEach(photoStorage::validate);

        List<PhotoResponse> result = new ArrayList<>();
        short order = (short) existing;
        for (MultipartFile file : files) {
            Photo photo = new Photo();
            photo.setUploadedBy(user);
            photo.setCommentId(comment.getId());
            photo.setUrl(photoStorage.store(file));
            photo.setSortOrder(order++);
            result.add(PhotoResponse.from(photoRepository.save(photo)));
        }
        return result;
    }

    private Map<Long, List<PhotoResponse>> photosFor(List<Long> commentIds) {
        Map<Long, List<PhotoResponse>> result = new HashMap<>();
        if (commentIds.isEmpty()) {
            return result;
        }
        for (Photo photo : photoRepository.findByCommentIdInAndRemovedFalseOrderBySortOrderAscIdAsc(commentIds)) {
            result.computeIfAbsent(photo.getCommentId(), key -> new ArrayList<>()).add(PhotoResponse.from(photo));
        }
        return result;
    }

    private List<CommentResponse> build(Long parentId,
                                        Map<Long, List<Comment>> byParent,
                                        Map<Long, List<PhotoResponse>> photosByComment) {
        List<CommentResponse> result = new ArrayList<>();
        for (Comment comment : byParent.getOrDefault(parentId, List.of())) {
            List<CommentResponse> replies = build(comment.getId(), byParent, photosByComment);
            // a removed comment without replies is not shown at all
            if (comment.isRemoved() && replies.isEmpty()) {
                continue;
            }
            result.add(CommentResponse.from(comment,
                    photosByComment.getOrDefault(comment.getId(), List.of()), replies));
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