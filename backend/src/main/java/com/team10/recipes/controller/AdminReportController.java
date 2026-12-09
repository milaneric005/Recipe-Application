package com.team10.recipes.controller;

import com.team10.recipes.dto.RejectReportRequest;
import com.team10.recipes.dto.ReportResponse;
import com.team10.recipes.service.JwtService;
import com.team10.recipes.service.ReportService;
import io.jsonwebtoken.JwtException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/admin/reports")
public class AdminReportController {

    private final ReportService reportService;
    private final JwtService jwtService;

    public AdminReportController(ReportService reportService, JwtService jwtService) {
        this.reportService = reportService;
        this.jwtService = jwtService;
    }

    @GetMapping
    public List<ReportResponse> getAll(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                       @RequestParam(defaultValue = "active") String status) {
        return reportService.getAllForAdmin(currentUsername(authHeader), status);
    }

    @GetMapping("/{id}")
    public ReportResponse getOne(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                 @PathVariable Long id) {
        return reportService.getOneForAdmin(currentUsername(authHeader), id);
    }

    @PutMapping("/{id}/accept")
    public ReportResponse accept(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                 @PathVariable Long id) {
        return reportService.accept(currentUsername(authHeader), id);
    }

    @PutMapping("/{id}/reject")
    public ReportResponse reject(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                 @PathVariable Long id,
                                 @Valid @RequestBody RejectReportRequest request) {
        return reportService.reject(currentUsername(authHeader), id, request);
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