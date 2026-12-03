package com.team10.recipes.service;

import com.team10.recipes.dto.ProfileResponse;
import com.team10.recipes.dto.UpdateProfileRequest;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.RecipeRepository;
import com.team10.recipes.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RecipeRepository recipeRepository;

    public UserService(UserRepository userRepository, RecipeRepository recipeRepository) {
        this.userRepository = userRepository;
        this.recipeRepository = recipeRepository;
    }

    public ProfileResponse getProfile(String username) {
        return toResponse(findUser(username));
    }

    public ProfileResponse updateProfile(String username, UpdateProfileRequest request) {
        User user = findUser(username);
        user.setProfilePicture(request.profilePicture());
        user.setRegion(request.region());
        user.setBio(request.bio());
        return toResponse(userRepository.save(user));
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