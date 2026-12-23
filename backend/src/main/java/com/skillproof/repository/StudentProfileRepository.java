package com.skillproof.repository;

import com.skillproof.model.StudentProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, Long> {
    Optional<StudentProfile> findByUserId(Long userId);
    Optional<StudentProfile> findByUsernameIgnoreCase(String username);
    boolean existsByUsernameIgnoreCase(String username);
}
