package com.team10.recipes.service;

import com.team10.recipes.dto.GeoLocation;
import com.team10.recipes.dto.ProfileResponse;
import com.team10.recipes.dto.UpdateProfileRequest;
import com.team10.recipes.exception.GeocodingUnavailableException;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.RecipeRepository;
import com.team10.recipes.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Objects;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final RecipeRepository recipeRepository;
    private final GeocodingService geocodingService;

    public UserService(UserRepository userRepository, RecipeRepository recipeRepository,
                       GeocodingService geocodingService) {
        this.userRepository = userRepository;
        this.recipeRepository = recipeRepository;
        this.geocodingService = geocodingService;
    }

    public ProfileResponse getProfile(String username) {
        return toResponse(findUser(username));
    }

    @Transactional
    public ProfileResponse updateProfile(String username, UpdateProfileRequest request) {
        User user = findUser(username);
        user.setProfilePicture(request.profilePicture());
        updateRegion(user, request.region());
        user.setBio(request.bio());
        return toResponse(userRepository.save(user));
    }

    private void updateRegion(User user, String region) {
        boolean changed = !Objects.equals(user.getRegion(), region);
        user.setRegion(region);
        if (!changed && user.getRegionLatitude() != null) {
            return;
        }
        GeoLocation location = findRegionLocation(region);
        user.setRegionLatitude(location == null ? null : location.latitude());
        user.setRegionLongitude(location == null ? null : location.longitude());
        if (location != null) {
            recipeRepository.fillAuthorRegionCoordinates(
                    user.getId(), region, location.latitude(), location.longitude());
        }
    }

    private GeoLocation findRegionLocation(String region) {
        try {
            return geocodingService.find(region).orElse(null);
        } catch (GeocodingUnavailableException e) {
            log.warn("Region is saved without coordinates: {}", e.getMessage());
            return null;
        }
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private ProfileResponse toResponse(User user) {
        int recipeCount = (int) recipeRepository.countByAuthor_IdAndRemovedFalse(user.getId());
        return new ProfileResponse(
                user.getUsername(),
                user.getProfilePicture(),
                user.getRegion(),
                user.getBio(),
                recipeCount
        );
    }
}