package com.skillproof.repository;

import com.skillproof.model.PlatformReport;
import com.skillproof.model.enums.ReportStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PlatformReportRepository extends JpaRepository<PlatformReport, Long> {
    List<PlatformReport> findAllByOrderByCreatedAtDesc();
    long countByStatus(ReportStatus status);
}
