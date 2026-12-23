package com.skillproof.repository;

import com.skillproof.model.CodingQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CodingQuestionRepository extends JpaRepository<CodingQuestion, Long> {
    List<CodingQuestion> findByActiveTrueOrderByIdAsc();
    Optional<CodingQuestion> findBySlug(String slug);
    boolean existsBySlug(String slug);
}
