package com.team10.recipes.config;

import com.team10.recipes.service.PhotoStorageService;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final PhotoStorageService photoStorage;

    public WebConfig(PhotoStorageService photoStorage) {
        this.photoStorage = photoStorage;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:4200")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }

    // uploaded photos are served from the uploads folder, for example http://localhost:8080/uploads/name.jpg
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = photoStorage.getUploadDir().toUri().toString();
        if (!location.endsWith("/")) {
            location += "/";
        }
        registry.addResourceHandler(PhotoStorageService.URL_PREFIX + "**")
                .addResourceLocations(location);
    }
}