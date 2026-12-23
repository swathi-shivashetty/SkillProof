package com.skillproof.repository;

import com.skillproof.model.User;
import com.skillproof.model.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByStudentId(String studentId);
    long countByRole(Role role);
    List<User> findByRoleOrderByCreatedAtDesc(Role role);

    @Query("SELECT u FROM User u WHERE u.role = 'STUDENT' AND (" +
           "LOWER(u.fullName) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(u.collegeName) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(u.department) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(COALESCE(u.studentId, '')) LIKE LOWER(CONCAT('%', :q, '%'))) " +
           "ORDER BY u.createdAt DESC")
    List<User> searchStudents(@Param("q") String query);
}
