package com.skillproof.repository;

import com.skillproof.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<Project> findByStudentIdAndIsPublicTrueOrderByCreatedAtDesc(Long studentId);
    Optional<Project> findByIdAndStudentId(Long id, Long studentId);
    long countByStudentId(Long studentId);
    List<Project> findAllByOrderByCreatedAtDesc();
}
