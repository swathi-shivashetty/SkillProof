package com.skillproof.controller;

import com.skillproof.model.PlatformReport;
import com.skillproof.model.User;
import com.skillproof.repository.PlatformReportRepository;
import com.skillproof.service.CurrentUserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final CurrentUserService currentUserService;
    private final PlatformReportRepository reportRepository;

    public ReportController(CurrentUserService currentUserService, PlatformReportRepository reportRepository) {
        this.currentUserService = currentUserService;
        this.reportRepository = reportRepository;
    }

    public record CreateReportRequest(
            @NotBlank String targetType,
            Long targetId,
            @NotBlank String reason,
            String details
    ) {}

    @PostMapping
    public ResponseEntity<Map<String, Object>> submitReport(@Valid @RequestBody CreateReportRequest req) {
        User reporter = currentUserService.requireUser();
        PlatformReport report = new PlatformReport();
        report.setReporter(reporter);
        report.setTargetType(req.targetType().trim());
        report.setTargetId(req.targetId());
        report.setReason(req.reason().trim());
        report.setDetails(req.details());
        report = reportRepository.save(report);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", report.getId(),
                "status", report.getStatus().name(),
                "message", "Report submitted to administrators"
        ));
    }
}
