package com.team10.recipes.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

// saves uploaded photos to the uploads folder; used for comment photos and can be used for recipe photos too
@Service
public class PhotoStorageService {

    public static final long MAX_SIZE_BYTES = 5L * 1024 * 1024;
    public static final String URL_PREFIX = "/uploads/";

    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp");

    private final Path uploadDir;

    public PhotoStorageService(@Value("${app.upload-dir:uploads}") String uploadDir) {
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public Path getUploadDir() {
        return uploadDir;
    }

    // checks size, type and the real file content, so a renamed .exe is not accepted as a photo
    public void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw badRequest("The photo is empty");
        }
        if (file.getSize() > MAX_SIZE_BYTES) {
            throw badRequest("A photo can be at most 5 MB");
        }
        String extension = EXTENSIONS.get(file.getContentType());
        if (extension == null || !hasImageSignature(file, extension)) {
            throw badRequest("Only JPG, PNG and WEBP photos are allowed");
        }
    }

    // returns the url that is saved in the database, for example /uploads/3f2a....jpg
    public String store(MultipartFile file) {
        validate(file);
        String name = UUID.randomUUID() + "." + EXTENSIONS.get(file.getContentType());
        try (InputStream in = file.getInputStream()) {
            Files.createDirectories(uploadDir);
            Files.copy(in, uploadDir.resolve(name), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "The photo could not be saved");
        }
        return URL_PREFIX + name;
    }

    private boolean hasImageSignature(MultipartFile file, String extension) {
        byte[] head = new byte[12];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            return false;
        }
        return switch (extension) {
            case "jpg" -> read >= 3
                    && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF;
            case "png" -> read >= 4
                    && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G';
            case "webp" -> read >= 12
                    && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                    && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P';
            default -> false;
        };
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}