package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.*;
import com.skillproof.model.enums.Role;
import com.skillproof.model.enums.VerificationStatus;
import com.skillproof.repository.*;
import com.skillproof.service.StorageService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Files;
import java.util.*;

@RestController
public class PublicController {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final ProjectRepository projectRepository;
    private final CertificateRepository certificateRepository;
    private final AchievementRepository achievementRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final StorageService storageService;

    public PublicController(
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            StudentSkillRepository studentSkillRepository,
            ProjectRepository projectRepository,
            CertificateRepository certificateRepository,
            AchievementRepository achievementRepository,
            AssessmentAttemptRepository attemptRepository,
            StorageService storageService) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.projectRepository = projectRepository;
        this.certificateRepository = certificateRepository;
        this.achievementRepository = achievementRepository;
        this.attemptRepository = attemptRepository;
        this.storageService = storageService;
    }

    @GetMapping("/api/public/stats")
    public Map<String, Long> getLandingStats() {
        return Map.of(
                "registeredStudents", userRepository.countByRole(Role.STUDENT),
                "verifiedSkills", studentSkillRepository.countByVerificationStatus(VerificationStatus.VERIFIED),
                "projectsUploaded", projectRepository.count(),
                "certificatesEarned", certificateRepository.countByVerificationStatus(VerificationStatus.VERIFIED)
        );
    }

    @GetMapping("/api/public/students/{username}")
    @Transactional(readOnly = true)
    public Map<String, Object> getPublicProfile(@PathVariable String username) {
        StudentProfile profile = profileRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student portfolio not found"));

        User user = profile.getUser();
        if (!user.isActive() || user.getRole() != Role.STUDENT) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Student portfolio not available");
        }

        // Public view intentionally omits passwordHash, internal email, and studentId
        Map<String, Object> studentInfo = new LinkedHashMap<>();
        studentInfo.put("fullName", user.getFullName());
        studentInfo.put("collegeName", user.getCollegeName());
        studentInfo.put("department", user.getDepartment());
        studentInfo.put("yearOfStudy", user.getYearOfStudy());
        studentInfo.put("username", profile.getUsername());
        studentInfo.put("profilePictureUrl", profile.getProfilePictureUrl());
        studentInfo.put("graduationYear", profile.getGraduationYear());
        studentInfo.put("bio", profile.getBio());
        studentInfo.put("technicalSkills", profile.getTechnicalSkills());
        studentInfo.put("softSkills", profile.getSoftSkills());
        studentInfo.put("githubUrl", profile.getGithubUrl());
        studentInfo.put("linkedinUrl", profile.getLinkedinUrl());
        studentInfo.put("portfolioUrl", profile.getPortfolioUrl());

        List<Map<String, Object>> skills = studentSkillRepository.findByStudentIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(ss -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", ss.getId());
                    m.put("name", ss.getSkill().getName());
                    m.put("category", ss.getSkill().getCategory());
                    m.put("proficiencyLevel", ss.getProficiencyLevel());
                    m.put("yearsOfExperience", ss.getYearsOfExperience());
                    m.put("verificationStatus", ss.getVerificationStatus());
                    m.put("verifiedAt", ss.getVerifiedAt());
                    m.put("evidenceUrl", ss.getEvidenceUrl());
                    return m;
                }).toList();

        List<Map<String, Object>> projects = projectRepository.findByStudentIdAndIsPublicTrueOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(p -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", p.getId());
                    m.put("title", p.getTitle());
                    m.put("description", p.getDescription());
                    m.put("category", p.getCategory());
                    m.put("technologies", p.getTechnologies());
                    m.put("startDate", p.getStartDate());
                    m.put("completionDate", p.getCompletionDate());
                    m.put("githubUrl", p.getGithubUrl());
                    m.put("liveDemoUrl", p.getLiveDemoUrl());
                    m.put("imageUrl", p.getImageUrl());
                    return m;
                }).toList();

        List<Map<String, Object>> certificates = certificateRepository
                .findByStudentIdAndVerificationStatusOrderByCreatedAtDesc(user.getId(), VerificationStatus.VERIFIED)
                .stream()
                .map(c -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", c.getId());
                    m.put("certificateName", c.getCertificateName());
                    m.put("issuingOrganization", c.getIssuingOrganization());
                    m.put("issueDate", c.getIssueDate());
                    m.put("expiryDate", c.getExpiryDate());
                    m.put("credentialId", c.getCredentialId());
                    m.put("verificationUrl", c.getVerificationUrl());
                    m.put("fileUrl", c.getFileUrl());
                    m.put("verificationStatus", c.getVerificationStatus());
                    return m;
                }).toList();

        List<Map<String, Object>> achievements = achievementRepository
                .findByStudentIdOrderByAchievementDateDescCreatedAtDesc(user.getId())
                .stream()
                .map(a -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", a.getId());
                    m.put("title", a.getTitle());
                    m.put("category", a.getCategory());
                    m.put("description", a.getDescription());
                    m.put("achievementDate", a.getAchievementDate());
                    m.put("issuerOrEvent", a.getIssuerOrEvent());
                    m.put("evidenceUrl", a.getEvidenceUrl());
                    return m;
                }).toList();

        List<AssessmentAttempt> attempts = attemptRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
        long passedAssessments = attempts.stream().filter(a -> a.getScore() >= 60).map(a -> a.getQuestion().getId()).distinct().count();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("student", studentInfo);
        response.put("skills", skills);
        response.put("projects", projects);
        response.put("certificates", certificates);
        response.put("achievements", achievements);
        response.put("passedAssessmentsCount", passedAssessments);
        return response;
    }

    @GetMapping("/api/uploads/{folder}/{filename}")
    public ResponseEntity<Resource> serveFile(@PathVariable String folder, @PathVariable String filename) {
        Resource resource = storageService.loadAsResource(folder, filename);
        String contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
        try {
            String probed = Files.probeContentType(resource.getFile().toPath());
            if (probed != null) contentType = probed;
        } catch (Exception ignored) {}

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }
}
