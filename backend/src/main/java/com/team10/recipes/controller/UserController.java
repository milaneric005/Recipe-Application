package com.team10.recipes.controller;

import com.team10.recipes.dto.ProfileResponse;
import com.team10.recipes.dto.UpdateProfileRequest;
import com.team10.recipes.service.UserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:4200")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/{username}")
    public ProfileResponse getProfile(@PathVariable String username) {
        return userService.getProfile(username);
    }

    @PutMapping("/{username}")
    public ProfileResponse updateProfile(@PathVariable String username,
                                         @Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(username, request);
    }
}