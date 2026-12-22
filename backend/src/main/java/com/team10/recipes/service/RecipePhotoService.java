package com.team10.recipes.service;

import com.team10.recipes.dto.RecipeDetailsResponse;
import com.team10.recipes.model.Photo;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.PhotoRepository;
import com.team10.recipes.repository.RecipeRepository;
import com.team10.recipes.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

@Service
public class RecipePhotoService {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp",
            "image/gif", ".gif");

    private final RecipeRepository recipeRepository;
    private final UserRepository userRepository;
    private final PhotoRepository photoRepository;
    private final EntityManager entityManager;
    private final Path uploadDir;

    public RecipePhotoService(RecipeRepository recipeRepository,
                              UserRepository userRepository,
                              PhotoRepository photoRepository,
                              EntityManager entityManager,
                              @Value("${app.upload-dir:uploads}") String uploadDir) {
        this.recipeRepository = recipeRepository;
        this.userRepository = userRepository;
        this.photoRepository = photoRepository;
        this.entityManager = entityManager;
        this.uploadDir = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    // sets (or replaces) the main photo of a recipe; only the author may do it
    @Transactional
    public RecipeDetailsResponse setMainPhoto(String username, Long recipeId, MultipartFile file) {
        String extension = validate(file);

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        Recipe recipe = recipeRepository.findById(recipeId)
                .filter(r -> !r.isRemoved())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipe not found"));
        if (!recipe.getAuthor().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the author can change this recipe");
        }

        String fileName = UUID.randomUUID() + extension;
        store(file, fileName);
        String url = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/uploads/").path(fileName).toUriString();

        Photo photo = photoRepository.findFirstByRecipeIdAndMainTrue(recipeId)
                .orElseGet(() -> new Photo(user.getId(), recipeId, true));
        String oldUrl = photo.getUrl();
        photo.setUrl(url);
        photo.setRemoved(false);
        photoRepository.saveAndFlush(photo);

        deleteOldFile(oldUrl);

        // the main photo url is read from the photos table, so reload the recipe
        entityManager.refresh(recipe);
        return RecipeDetailsResponse.from(recipe);
    }

    private String validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw badRequest("A photo file is required");
        }
        if (file.getSize() > MAX_BYTES) {
            throw badRequest("The photo must be at most 5 MB");
        }
        String extension = EXTENSIONS.get(file.getContentType());
        if (extension == null) {
            throw badRequest("Only JPEG, PNG, WebP and GIF images are allowed");
        }
        return extension;
    }

    private void store(MultipartFile file, String fileName) {
        try {
            Files.createDirectories(uploadDir);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, uploadDir.resolve(fileName), StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "The photo could not be saved");
        }
    }

    private void deleteOldFile(String oldUrl) {
        if (oldUrl == null) {
            return;
        }
        try {
            Path file = uploadDir.resolve(oldUrl.substring(oldUrl.lastIndexOf('/') + 1)).normalize();
            if (file.startsWith(uploadDir)) {
                Files.deleteIfExists(file);
            }
        } catch (IOException | RuntimeException ignored) {
            // an orphaned file is harmless
        }
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}