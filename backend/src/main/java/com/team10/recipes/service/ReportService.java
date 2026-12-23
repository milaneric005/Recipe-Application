package com.team10.recipes.service;

import com.team10.recipes.dto.CreateReportRequest;
import com.team10.recipes.dto.RejectReportRequest;
import com.team10.recipes.dto.ReportResponse;
import com.team10.recipes.model.NotificationTargetType;
import com.team10.recipes.model.NotificationType;
import com.team10.recipes.model.Recipe;
import com.team10.recipes.model.Report;
import com.team10.recipes.model.ReportStatus;
import com.team10.recipes.model.ReportTargetType;
import com.team10.recipes.model.Role;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.RecipeRepository;
import com.team10.recipes.repository.ReportRepository;
import com.team10.recipes.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class ReportService {

    private static final String DELETED_RECIPE = "Deleted recipe";
    private static final List<ReportStatus> HANDLED = List.of(ReportStatus.ACCEPTED, ReportStatus.REJECTED);

    private final ReportRepository reportRepository;
    private final RecipeRepository recipeRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public ReportService(ReportRepository reportRepository,
                         RecipeRepository recipeRepository,
                         UserRepository userRepository,
                         NotificationService notificationService) {
        this.reportRepository = reportRepository;
        this.recipeRepository = recipeRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    // ---------- user (9) ----------

    @Transactional
    public ReportResponse create(String username, CreateReportRequest request) {
        User reporter = findUser(username);
        checkTargetExists(request.targetType(), request.targetId());

        if (reportRepository.existsActive(reporter.getId(), request.targetType(),
                request.targetId(), ReportStatus.NEW)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already reported this content");
        }

        Report report = new Report();
        report.setReporter(reporter);
        report.setTarget(request.targetType(), request.targetId());
        report.setReason(request.reason().trim());

        Report saved = reportRepository.saveAndFlush(report);
        Report created = reportRepository.findById(saved.getId()).orElseThrow();
        notifyAdmins(created, reporter);
        return toResponse(created);
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> getMyReports(String username) {
        User reporter = findUser(username);
        return reportRepository.findByReporter_IdOrderByCreatedAtDesc(reporter.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ReportResponse withdraw(String username, Long reportId) {
        User reporter = findUser(username);
        Report report = reportRepository.findById(reportId)
                .filter(r -> r.getReporter().getId().equals(reporter.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));

        if (report.getStatus() != ReportStatus.NEW) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only new reports can be withdrawn");
        }

        report.setStatus(ReportStatus.WITHDRAWN);
        return toResponse(report);
    }

    // ---------- admin (9.1) ----------

    @Transactional(readOnly = true)
    public List<ReportResponse> getAllForAdmin(String username, String status) {
        requireAdmin(username);
        List<Report> reports = "handled".equalsIgnoreCase(status)
                ? reportRepository.findByStatusInOrderByHandledAtDesc(HANDLED)
                : reportRepository.findByStatusOrderByCreatedAtAsc(ReportStatus.NEW);
        return reports.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ReportResponse getOneForAdmin(String username, Long reportId) {
        requireAdmin(username);
        return toResponse(findReport(reportId));
    }

    @Transactional
    public ReportResponse accept(String username, Long reportId) {
        User admin = requireAdmin(username);
        Report report = findNewReport(reportId);
        String title = targetTitle(report);

        removeTarget(report);

        List<Report> toClose = new ArrayList<>(
                reportRepository.findByTarget(report.getTargetType(), report.getTargetId(), ReportStatus.NEW));
        if (!toClose.contains(report)) {
            toClose.add(report);
        }

        OffsetDateTime now = OffsetDateTime.now();
        for (Report r : toClose) {
            r.setStatus(ReportStatus.ACCEPTED);
            r.setHandledBy(admin);
            r.setHandledAt(now);
            notificationService.notify(r.getReporter(), NotificationType.REPORT_STATUS,
                    "Your report for \"" + title + "\" was accepted. The content has been removed.",
                    NotificationTargetType.REPORT, r.getId());
        }
        return toResponse(report);
    }

    @Transactional
    public ReportResponse reject(String username, Long reportId, RejectReportRequest request) {
        User admin = requireAdmin(username);
        Report report = findNewReport(reportId);
        String reason = request.rejectionReason().trim();

        report.setStatus(ReportStatus.REJECTED);
        report.setRejectionReason(reason);
        report.setHandledBy(admin);
        report.setHandledAt(OffsetDateTime.now());

        notificationService.notify(report.getReporter(), NotificationType.REPORT_STATUS,
                "Your report for \"" + targetTitle(report) + "\" was rejected. Reason: " + reason,
                NotificationTargetType.REPORT, report.getId());
        return toResponse(report);
    }

    // ---------- helpers ----------

    private void checkTargetExists(ReportTargetType type, Long targetId) {
        boolean exists = switch (type) {
            case RECIPE -> recipeRepository.findById(targetId).filter(r -> !r.isRemoved()).isPresent();
            case COMMENT -> reportRepository.commentExists(targetId);
            case PHOTO -> reportRepository.photoExists(targetId);
        };
        if (!exists) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Reported content not found");
        }
    }

    private void removeTarget(Report report) {
        Long targetId = report.getTargetId();
        if (targetId == null) {
            return;
        }
        switch (report.getTargetType()) {
            case RECIPE -> recipeRepository.findById(targetId).ifPresent(recipe -> recipe.setRemoved(true));
            case COMMENT -> reportRepository.removeComment(targetId);
            case PHOTO -> reportRepository.removePhoto(targetId);
        }
    }

    private Report findReport(Long reportId) {
        return reportRepository.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
    }

    private Report findNewReport(Long reportId) {
        Report report = findReport(reportId);
        if (report.getStatus() != ReportStatus.NEW) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This report has already been handled");
        }
        return report;
    }

    private String targetTitle(Report report) {
        return switch (report.getTargetType()) {
            case RECIPE -> recipeTitle(report.getTargetRecipeId());
            case COMMENT -> "Comment #" + report.getTargetCommentId();
            case PHOTO -> "Photo #" + report.getTargetPhotoId();
        };
    }

    private String recipeTitle(Long recipeId) {
        if (recipeId == null) {
            return DELETED_RECIPE;
        }
        Recipe recipe = recipeRepository.findById(recipeId).orElse(null);
        if (recipe == null) {
            return DELETED_RECIPE;
        }
        return recipe.getTitle();
    }

    private void notifyAdmins(Report report, User reporter) {
        String message = "New report for \"" + targetTitle(report) + "\" from "
                + reporter.getUsername() + ". Reason: " + report.getReason();
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            notificationService.notify(admin, NotificationType.REPORT_NEW, message,
                    NotificationTargetType.REPORT, report.getId());
        }
    }

    private ReportResponse toResponse(Report report) {
        String photoUrl = report.getTargetType() == ReportTargetType.PHOTO && report.getTargetPhotoId() != null
                ? reportRepository.findPhotoUrl(report.getTargetPhotoId())
                : null;
        return ReportResponse.from(report, targetTitle(report), photoUrl);
    }

    private User requireAdmin(String username) {
        User user = findUser(username);
        if (user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only administrators can manage reports");
        }
        return user;
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}