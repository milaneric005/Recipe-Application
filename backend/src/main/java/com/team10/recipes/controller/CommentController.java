package com.team10.recipes.controller;

import com.team10.recipes.dto.CommentRequest;
import com.team10.recipes.dto.CommentResponse;
import com.team10.recipes.dto.PhotoResponse;
import com.team10.recipes.service.CommentService;
import com.team10.recipes.service.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
public class CommentController {

    private final CommentService commentService;
    private final CurrentUser currentUser;

    public CommentController(CommentService commentService, CurrentUser currentUser) {
        this.commentService = commentService;
        this.currentUser = currentUser;
    }

    @GetMapping("/api/recipes/{recipeId}/comments")
    public List<CommentResponse> getForRecipe(@PathVariable Long recipeId,
                                              @RequestParam(defaultValue = "newest") String sort) {
        return commentService.getForRecipe(recipeId, sort);
    }

    @PostMapping("/api/recipes/{recipeId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse create(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                  @PathVariable Long recipeId,
                                  @Valid @RequestBody CommentRequest request) {
        return commentService.create(recipeId, currentUser.require(authHeader), request);
    }

    @PutMapping("/api/comments/{id}")
    public CommentResponse update(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                  @PathVariable Long id,
                                  @Valid @RequestBody CommentRequest request) {
        return commentService.update(id, currentUser.require(authHeader), request);
    }

    @DeleteMapping("/api/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(value = "Authorization", required = false) String authHeader,
                       @PathVariable Long id) {
        commentService.delete(id, currentUser.require(authHeader));
    }

    @PostMapping(value = "/api/comments/{id}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public List<PhotoResponse> addPhotos(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                         @PathVariable Long id,
                                         @RequestParam("files") List<MultipartFile> files) {
        return commentService.addPhotos(id, currentUser.require(authHeader), files);
    }
}