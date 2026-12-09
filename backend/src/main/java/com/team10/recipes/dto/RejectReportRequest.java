package com.team10.recipes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectReportRequest(
        @NotBlank @Size(max = 500) String rejectionReason
) {
}