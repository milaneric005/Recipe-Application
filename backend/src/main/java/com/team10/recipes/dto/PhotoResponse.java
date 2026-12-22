package com.team10.recipes.dto;

import com.team10.recipes.model.Photo;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

public record PhotoResponse(
        Long id,
        String url
) {
    public static PhotoResponse from(Photo photo) {
        return new PhotoResponse(photo.getId(), absoluteUrl(photo.getUrl()));
    }

    // the database keeps "/uploads/name.jpg", the frontend gets "http://localhost:8080/uploads/name.jpg"
    public static String absoluteUrl(String url) {
        if (url == null || url.startsWith("http://") || url.startsWith("https://")) {
            return url;
        }
        return ServletUriComponentsBuilder.fromCurrentContextPath().path(url).toUriString();
    }
}