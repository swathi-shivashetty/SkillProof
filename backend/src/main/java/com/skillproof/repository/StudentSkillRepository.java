package com.skillproof.repository;

import com.skillproof.model.StudentSkill;
import com.skillproof.model.enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface StudentSkillRepository extends JpaRepository<StudentSkill, Long> {
    List<StudentSkill> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<StudentSkill> findByStudentIdAndVerificationStatus(Long studentId, VerificationStatus status);
    Optional<StudentSkill> findByIdAndStudentId(Long id, Long studentId);
    boolean existsByStudentIdAndSkillId(Long studentId, Long skillId);
    long countByVerificationStatus(VerificationStatus status);
    List<StudentSkill> findByVerificationStatusOrderByCreatedAtAsc(VerificationStatus status);
    List<StudentSkill> findAllByOrderByCreatedAtDesc();
}
