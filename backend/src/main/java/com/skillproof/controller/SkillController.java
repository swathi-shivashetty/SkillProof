package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.Skill;
import com.skillproof.model.StudentSkill;
import com.skillproof.model.User;
import com.skillproof.model.VerificationRequest;
import com.skillproof.model.enums.EntityType;
import com.skillproof.model.enums.ProficiencyLevel;
import com.skillproof.model.enums.VerificationStatus;
import com.skillproof.repository.SkillRepository;
import com.skillproof.repository.StudentSkillRepository;
import com.skillproof.repository.VerificationRequestRepository;
import com.skillproof.service.CurrentUserService;
import com.skillproof.service.LocalStorageService;
import com.skillproof.service.StorageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/skills")
public class SkillController {

    private static final List<String> CATEGORIES = List.of(
            "Programming Languages",
            "Web Development",
            "Database Management",
            "Cloud Computing",
            "Artificial Intelligence",
            "Data Science",
            "Networking",
            "Communication",
            "Problem Solving"
    );

    private final CurrentUserService currentUserService;
    private final SkillRepository skillRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final VerificationRequestRepository verificationRequestRepository;
    private final StorageService storageService;

    public SkillController(
            CurrentUserService currentUserService,
            SkillRepository skillRepository,
            StudentSkillRepository studentSkillRepository,
            VerificationRequestRepository verificationRequestRepository,
            StorageService storageService) {
        this.currentUserService = currentUserService;
        this.skillRepository = skillRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.verificationRequestRepository = verificationRequestRepository;
        this.storageService = storageService;
    }

    @GetMapping("/catalog")
    public Map<String, Object> getCatalog() {
        List<Map<String, Object>> skills = skillRepository.findAllByOrderByCategoryAscNameAsc().stream()
                .map(s -> Map.<String, Object>of(
                        "id", s.getId(),
                        "name", s.getName(),
                        "category", s.getCategory(),
                        "description", s.getDescription() != null ? s.getDescription() : ""
                )).toList();
        return Map.of("categories", CATEGORIES, "skills", skills);
    }

    @GetMapping
    public List<Map<String, Object>> getMySkills() {
        User user = currentUserService.requireUser();
        return studentSkillRepository.findByStudentIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<Map<String, Object>> addSkill(
            @RequestParam("skillName") String skillName,
            @RequestParam("category") String category,
            @RequestParam("proficiencyLevel") ProficiencyLevel proficiencyLevel,
            @RequestParam(value = "yearsOfExperience", defaultValue = "0") BigDecimal yearsOfExperience,
            @RequestParam(value = "evidenceDescription", required = false) String evidenceDescription,
            @RequestParam(value = "evidenceUrl", required = false) String evidenceUrl,
            @RequestParam(value = "evidenceFile", required = false) MultipartFile evidenceFile) {

        User user = currentUserService.requireUser();
        String trimmedName = skillName == null ? "" : skillName.trim();
        if (trimmedName.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Skill name is required");
        }
        String trimmedCat = category == null || category.isBlank() ? "Programming Languages" : category.trim();

        Skill skill = skillRepository.findByNameIgnoreCase(trimmedName)
                .orElseGet(() -> {
                    Skill newSkill = new Skill();
                    newSkill.setName(trimmedName);
                    newSkill.setCategory(trimmedCat);
                    return skillRepository.save(newSkill);
                });

        if (studentSkillRepository.existsByStudentIdAndSkillId(user.getId(), skill.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "You have already added this skill. Edit it instead.");
        }

        StudentSkill ss = new StudentSkill();
        ss.setStudent(user);
        ss.setSkill(skill);
        ss.setProficiencyLevel(proficiencyLevel);
        ss.setYearsOfExperience(yearsOfExperience != null ? yearsOfExperience : BigDecimal.ZERO);
        ss.setEvidenceDescription(evidenceDescription);
        ss.setEvidenceUrl(evidenceUrl);
        // Never automatically mark a skill as verified when added by a student
        ss.setVerificationStatus(VerificationStatus.PENDING);

        if (evidenceFile != null && !evidenceFile.isEmpty()) {
            StorageService.StoredFile stored = storageService.store(
                    evidenceFile, "skill-evidence", LocalStorageService.DOCUMENT_TYPES, 5L * 1024 * 1024);
            ss.setEvidenceFileUrl(stored.url());
        }

        ss = studentSkillRepository.save(ss);
        createVerificationRequest(user, ss.getId());

        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(ss));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public Map<String, Object> updateSkill(
            @PathVariable Long id,
            @RequestParam("proficiencyLevel") ProficiencyLevel proficiencyLevel,
            @RequestParam(value = "yearsOfExperience", defaultValue = "0") BigDecimal yearsOfExperience,
            @RequestParam(value = "evidenceDescription", required = false) String evidenceDescription,
            @RequestParam(value = "evidenceUrl", required = false) String evidenceUrl,
            @RequestParam(value = "resubmitForVerification", defaultValue = "true") boolean resubmitForVerification,
            @RequestParam(value = "evidenceFile", required = false) MultipartFile evidenceFile) {

        User user = currentUserService.requireUser();
        StudentSkill ss = studentSkillRepository.findByIdAndStudentId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Skill record not found"));

        ss.setProficiencyLevel(proficiencyLevel);
        ss.setYearsOfExperience(yearsOfExperience != null ? yearsOfExperience : BigDecimal.ZERO);
        ss.setEvidenceDescription(evidenceDescription);
        ss.setEvidenceUrl(evidenceUrl);

        if (evidenceFile != null && !evidenceFile.isEmpty()) {
            if (ss.getEvidenceFileUrl() != null) {
                storageService.deleteByUrl(ss.getEvidenceFileUrl());
            }
            StorageService.StoredFile stored = storageService.store(
                    evidenceFile, "skill-evidence", LocalStorageService.DOCUMENT_TYPES, 5L * 1024 * 1024);
            ss.setEvidenceFileUrl(stored.url());
        }

        if (resubmitForVerification) {
            ss.setVerificationStatus(VerificationStatus.PENDING);
            ss.setReviewerNotes(null);
            ss.setVerifiedAt(null);
            createVerificationRequest(user, ss.getId());
        }

        ss = studentSkillRepository.save(ss);
        return toDto(ss);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, String> deleteSkill(@PathVariable Long id) {
        User user = currentUserService.requireUser();
        StudentSkill ss = studentSkillRepository.findByIdAndStudentId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Skill record not found"));
        if (ss.getEvidenceFileUrl() != null) {
            storageService.deleteByUrl(ss.getEvidenceFileUrl());
        }
        studentSkillRepository.delete(ss);
        return Map.of("message", "Skill deleted successfully");
    }

    private void createVerificationRequest(User student, Long skillRecordId) {
        VerificationRequest vr = new VerificationRequest();
        vr.setStudent(student);
        vr.setEntityType(EntityType.SKILL);
        vr.setEntityId(skillRecordId);
        vr.setStatus(VerificationStatus.PENDING);
        verificationRequestRepository.save(vr);
    }

    private Map<String, Object> toDto(StudentSkill ss) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", ss.getId());
        m.put("skillId", ss.getSkill().getId());
        m.put("skillName", ss.getSkill().getName());
        m.put("category", ss.getSkill().getCategory());
        m.put("proficiencyLevel", ss.getProficiencyLevel().name());
        m.put("yearsOfExperience", ss.getYearsOfExperience());
        m.put("evidenceDescription", ss.getEvidenceDescription());
        m.put("evidenceUrl", ss.getEvidenceUrl());
        m.put("evidenceFileUrl", ss.getEvidenceFileUrl());
        m.put("verificationStatus", ss.getVerificationStatus().name());
        m.put("reviewerNotes", ss.getReviewerNotes());
        m.put("verifiedAt", ss.getVerifiedAt());
        m.put("createdAt", ss.getCreatedAt());
        m.put("updatedAt", ss.getUpdatedAt());
        return m;
    }
}
