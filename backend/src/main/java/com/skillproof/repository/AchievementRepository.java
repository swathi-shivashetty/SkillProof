package com.skillproof.repository;

import com.skillproof.model.Achievement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {
    List<Achievement> findByStudentIdOrderByAchievementDateDescCreatedAtDesc(Long studentId);
    Optional<Achievement> findByIdAndStudentId(Long id, Long studentId);
    long countByStudentId(Long studentId);
}
