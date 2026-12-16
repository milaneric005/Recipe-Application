package com.team10.recipes.service;

import com.team10.recipes.model.User;
import com.team10.recipes.repository.UserRepository;
import io.jsonwebtoken.JwtException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Component
public class CurrentUser {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public CurrentUser(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    public User require(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing token");
        }
        try {
            String username = jwtService.extractUsername(authHeader.substring(7));
            return userRepository.findByUsername(username)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unknown user"));
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired token");
        }
    }

    public Optional<User> optional(String authHeader) {
        try {
            return Optional.of(require(authHeader));
        } catch (ResponseStatusException e) {
            return Optional.empty();
        }
    }
}