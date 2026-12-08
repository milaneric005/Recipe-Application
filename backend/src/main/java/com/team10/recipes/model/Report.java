package com.team10.recipes.model;

import jakarta.persistence.*;

import java.time.OffsetDateTime;

@Entity
@Table(name = "reports")
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_id", nullable = false)
    private User reporter;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_type", nullable = false)
    private ReportTargetType targetType;

    @Column(name = "target_recipe_id")
    private Long targetRecipeId;

    @Column(name = "target_comment_id")
    private Long targetCommentId;

    @Column(name = "target_photo_id")
    private Long targetPhotoId;

    @Column(nullable = false, columnDefinition = "text")
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReportStatus status = ReportStatus.NEW;

    @Column(name = "rejection_reason", columnDefinition = "text")
    private String rejectionReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "handled_by")
    private User handledBy;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "handled_at")
    private OffsetDateTime handledAt;

    public Report() {
    }

    public Long getTargetId() {
        return switch (targetType) {
            case RECIPE -> targetRecipeId;
            case COMMENT -> targetCommentId;
            case PHOTO -> targetPhotoId;
        };
    }

    public void setTarget(ReportTargetType type, Long targetId) {
        this.targetType = type;
        this.targetRecipeId = type == ReportTargetType.RECIPE ? targetId : null;
        this.targetCommentId = type == ReportTargetType.COMMENT ? targetId : null;
        this.targetPhotoId = type == ReportTargetType.PHOTO ? targetId : null;
    }

    public Long getId() { return id; }

    public User getReporter() { return reporter; }
    public void setReporter(User reporter) { this.reporter = reporter; }

    public ReportTargetType getTargetType() { return targetType; }

    public Long getTargetRecipeId() { return targetRecipeId; }
    public Long getTargetCommentId() { return targetCommentId; }
    public Long getTargetPhotoId() { return targetPhotoId; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public ReportStatus getStatus() { return status; }
    public void setStatus(ReportStatus status) { this.status = status; }

    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }

    public User getHandledBy() { return handledBy; }
    public void setHandledBy(User handledBy) { this.handledBy = handledBy; }

    public OffsetDateTime getCreatedAt() { return createdAt; }

    public OffsetDateTime getHandledAt() { return handledAt; }
    public void setHandledAt(OffsetDateTime handledAt) { this.handledAt = handledAt; }
}