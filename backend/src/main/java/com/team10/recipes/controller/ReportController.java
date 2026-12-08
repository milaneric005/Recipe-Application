package com.team10.recipes.controller;

import com.team10.recipes.dto.CreateReportRequest;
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
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;
    private final JwtService jwtService;

    public ReportController(ReportService reportService, JwtService jwtService) {
        this.reportService = reportService;
        this.jwtService = jwtService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse create(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                 @Valid @RequestBody CreateReportRequest request) {
        return reportService.create(currentUsername(authHeader), request);
    }

    @GetMapping("/my")
    public List<ReportResponse> getMyReports(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return reportService.getMyReports(currentUsername(authHeader));
    }

    @PutMapping("/{id}/withdraw")
    public ReportResponse withdraw(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                   @PathVariable Long id) {
        return reportService.withdraw(currentUsername(authHeader), id);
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