package com.team10.recipes.controller;

import com.team10.recipes.dto.ProfileResponse;
import com.team10.recipes.dto.UpdateProfileRequest;
import com.team10.recipes.service.JwtService;
import com.team10.recipes.service.UserService;
import io.jsonwebtoken.JwtException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:4200")
public class UserController {

    private final UserService userService;
    private final JwtService jwtService;

    public UserController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    @GetMapping("/me")
    public ProfileResponse getMyProfile(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        return userService.getProfile(currentUsername(authHeader));
    }

    @PutMapping("/me")
    public ProfileResponse updateMyProfile(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                           @Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(currentUsername(authHeader), request);
    }

    @GetMapping("/{username}")
    public ProfileResponse getProfile(@PathVariable String username) {
        return userService.getProfile(username);
    }

    private String currentUsername(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing token");
        }
        try {
            return jwtService.extractUsername(authHeader.substring(7));
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired token");
        }
    }
}