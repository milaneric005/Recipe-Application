package com.team10.recipes.dto;

public record ApiError(int status, String error, String message) {
}
