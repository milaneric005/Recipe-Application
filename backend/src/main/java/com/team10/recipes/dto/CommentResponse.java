package com.team10.recipes.dto;

import com.team10.recipes.model.Comment;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

public record CommentResponse(
        Long id,
        Long parentId,
        String author,
        String body,
        boolean edited,
        boolean removed,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        List<PhotoResponse> photos,
        List<CommentResponse> replies
) {
    // a removed comment keeps its place (so its replies stay visible), but without author, text and photos
    public static CommentResponse from(Comment comment, List<PhotoResponse> photos, List<CommentResponse> replies) {
        return new CommentResponse(
                comment.getId(),
                comment.getParentId(),
                comment.isRemoved() ? null : comment.getAuthor().getUsername(),
                comment.isRemoved() ? null : comment.getBody(),
                comment.isEdited(),
                comment.isRemoved(),
                comment.getCreatedAt(),
                comment.getUpdatedAt(),
                comment.isRemoved() ? List.of() : new ArrayList<>(photos),
                new ArrayList<>(replies)
        );
    }
}