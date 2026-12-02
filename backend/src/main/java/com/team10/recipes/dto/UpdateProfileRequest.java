package com.team10.recipes.dto;

import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(max = 500) String profilePicture,
        @Size(max = 100) String region,
        @Size(max = 1000) String bio
) {
}
