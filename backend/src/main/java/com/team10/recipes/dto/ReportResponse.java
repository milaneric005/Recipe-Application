package com.team10.recipes.dto;

import com.team10.recipes.model.Report;
import com.team10.recipes.model.ReportStatus;
import com.team10.recipes.model.ReportTargetType;

import java.time.OffsetDateTime;

public record ReportResponse(
        Long id,
        ReportTargetType targetType,
        Long targetId,
        String targetTitle,
        String photoUrl,
        String reporter,
        String reason,
        ReportStatus status,
        String rejectionReason,
        String handledBy,
        OffsetDateTime createdAt,
        OffsetDateTime handledAt
) {
    public static ReportResponse from(Report report, String targetTitle, String photoUrl) {
        return new ReportResponse(
                report.getId(),
                report.getTargetType(),
                report.getTargetId(),
                targetTitle,
                PhotoResponse.absoluteUrl(photoUrl),
                report.getReporter().getUsername(),
                report.getReason(),
                report.getStatus(),
                report.getRejectionReason(),
                report.getHandledBy() != null ? report.getHandledBy().getUsername() : null,
                report.getCreatedAt(),
                report.getHandledAt()
        );
    }
}