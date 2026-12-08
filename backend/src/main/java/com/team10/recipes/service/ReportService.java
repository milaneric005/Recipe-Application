package com.team10.recipes.service;

import com.team10.recipes.dto.CreateReportRequest;
import com.team10.recipes.dto.ReportResponse;
import com.team10.recipes.model.Report;
import com.team10.recipes.model.ReportStatus;
import com.team10.recipes.model.ReportTargetType;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.RecipeRepository;
import com.team10.recipes.repository.ReportRepository;
import com.team10.recipes.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ReportService {

    private final ReportRepository reportRepository;
    private final RecipeRepository recipeRepository;
    private final UserRepository userRepository;

    public ReportService(ReportRepository reportRepository,
                         RecipeRepository recipeRepository,
                         UserRepository userRepository) {
        this.reportRepository = reportRepository;
        this.recipeRepository = recipeRepository;
        this.userRepository = userRepository;
    }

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

        Report saved = reportRepository.saveAndFlush(reportRepository.save(report));
        return toResponse(reportRepository.findById(saved.getId()).orElseThrow());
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

    private String targetTitle(Report report) {
        return switch (report.getTargetType()) {
            case RECIPE -> recipeRepository.findById(report.getTargetRecipeId())
                    .map(r -> r.getTitle())
                    .orElse("Deleted recipe");
            case COMMENT -> "Comment #" + report.getTargetCommentId();
            case PHOTO -> "Photo #" + report.getTargetPhotoId();
        };
    }

    private ReportResponse toResponse(Report report) {
        return ReportResponse.from(report, targetTitle(report));
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}