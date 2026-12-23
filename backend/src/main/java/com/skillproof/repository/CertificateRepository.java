package com.skillproof.repository;

import com.skillproof.model.Certificate;
import com.skillproof.model.enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CertificateRepository extends JpaRepository<Certificate, Long> {
    List<Certificate> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<Certificate> findByStudentIdAndVerificationStatusOrderByCreatedAtDesc(Long studentId, VerificationStatus status);
    Optional<Certificate> findByIdAndStudentId(Long id, Long studentId);
    long countByStudentId(Long studentId);
    long countByVerificationStatus(VerificationStatus status);
    List<Certificate> findByVerificationStatusOrderByCreatedAtAsc(VerificationStatus status);
    List<Certificate> findAllByOrderByCreatedAtDesc();
}
