package com.skillproof.repository;

import com.skillproof.model.VerificationRequest;
import com.skillproof.model.enums.EntityType;
import com.skillproof.model.enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface VerificationRequestRepository extends JpaRepository<VerificationRequest, Long> {
    List<VerificationRequest> findByStatusOrderByCreatedAtAsc(VerificationStatus status);
    List<VerificationRequest> findAllByOrderByCreatedAtDesc();
    Optional<VerificationRequest> findTopByEntityTypeAndEntityIdOrderByCreatedAtDesc(EntityType entityType, Long entityId);
    long countByStatus(VerificationStatus status);
}
