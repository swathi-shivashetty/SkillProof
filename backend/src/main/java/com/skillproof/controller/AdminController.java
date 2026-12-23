package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.*;
import com.skillproof.model.enums.*;
import com.skillproof.repository.*;
import com.skillproof.service.CurrentUserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final CurrentUserService currentUserService;
    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final ProjectRepository projectRepository;
    private final CertificateRepository certificateRepository;
    private final AchievementRepository achievementRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final CodingQuestionRepository questionRepository;
    private final VerificationRequestRepository verificationRequestRepository;
    private final NotificationRepository notificationRepository;
    private final PlatformReportRepository reportRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminController(
            CurrentUserService currentUserService,
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            StudentSkillRepository studentSkillRepository,
            ProjectRepository projectRepository,
            CertificateRepository certificateRepository,
            AchievementRepository achievementRepository,
            AssessmentAttemptRepository attemptRepository,
            CodingQuestionRepository questionRepository,
            VerificationRequestRepository verificationRequestRepository,
            NotificationRepository notificationRepository,
            PlatformReportRepository reportRepository,
            PasswordEncoder passwordEncoder) {
        this.currentUserService = currentUserService;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.projectRepository = projectRepository;
        this.certificateRepository = certificateRepository;
        this.achievementRepository = achievementRepository;
        this.attemptRepository = attemptRepository;
        this.questionRepository = questionRepository;
        this.verificationRequestRepository = verificationRequestRepository;
        this.notificationRepository = notificationRepository;
        this.reportRepository = reportRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public record ReviewDecisionRequest(@NotNull VerificationStatus status, String comment) {}
    public record StatusToggleRequest(boolean active) {}
    public record CreateAdminRequest(
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email format") String email,
            @NotBlank(message = "Password is required") @Size(min = 8, message = "Password must be at least 8 characters") String password,
            @NotBlank(message = "College/Organization is required") String collegeName,
            @NotBlank(message = "Department is required") String department,
            String adminId
    ) {}
    public record QuestionPayload(
            @NotBlank String title,
            @NotBlank String slug,
            @NotNull Difficulty difficulty,
            @NotBlank String topic,
            @NotBlank String description,
            @NotBlank String inputFormat,
            @NotBlank String outputFormat,
            String constraintsText,
            @NotBlank String sampleInput,
            @NotBlank String sampleOutput,
            @NotBlank String testCasesJson,
            String starterCodeJson,
            boolean active
    ) {}
    public record UpdateReportRequest(@NotNull ReportStatus status, String adminNotes) {}

    @GetMapping("/dashboard")
    public Map<String, Object> getAdminDashboard() {
        long totalStudents = userRepository.countByRole(Role.STUDENT);
        long totalProjects = projectRepository.count();
        long totalSkillsSubmitted = studentSkillRepository.count();
        long verifiedSkills = studentSkillRepository.countByVerificationStatus(VerificationStatus.VERIFIED);
        long pendingSkills = studentSkillRepository.countByVerificationStatus(VerificationStatus.PENDING);
        long certificatesUploaded = certificateRepository.count();
        long pendingCertificates = certificateRepository.countByVerificationStatus(VerificationStatus.PENDING);
        long totalAssessments = attemptRepository.count();
        long openReports = reportRepository.countByStatus(ReportStatus.OPEN);
        long totalAdmins = userRepository.countByRole(Role.ADMIN);

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalStudents", totalStudents);
        stats.put("totalAdmins", totalAdmins);
        stats.put("totalProjects", totalProjects);
        stats.put("totalSkillsSubmitted", totalSkillsSubmitted);
        stats.put("verifiedSkills", verifiedSkills);
        stats.put("pendingVerificationRequests", pendingSkills + pendingCertificates);
        stats.put("pendingSkills", pendingSkills);
        stats.put("pendingCertificates", pendingCertificates);
        stats.put("certificatesUploaded", certificatesUploaded);
        stats.put("totalAssessments", totalAssessments);
        stats.put("openReports", openReports);

        return Map.of("stats", stats);
    }

    @GetMapping("/performance")
    @Transactional(readOnly = true)
    public Map<String, Object> getUsersPerformance(@RequestParam(value = "department", required = false) String deptFilter) {
        List<User> allStudents = userRepository.findByRoleOrderByCreatedAtDesc(Role.STUDENT);
        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, List<Map<String, Object>>> deptGroups = new LinkedHashMap<>();

        long totalAttempts = 0;
        long totalPassedAttempts = 0;
        double sumPlatformScores = 0.0;

        for (User u : allStudents) {
            StudentProfile profile = profileRepository.findByUserId(u.getId()).orElse(null);
            List<StudentSkill> skills = studentSkillRepository.findByStudentIdOrderByCreatedAtDesc(u.getId());
            List<Certificate> certs = certificateRepository.findByStudentIdOrderByCreatedAtDesc(u.getId());
            List<AssessmentAttempt> attempts = attemptRepository.findByStudentIdOrderByCreatedAtDesc(u.getId());

            long verifiedSkills = skills.stream().filter(s -> s.getVerificationStatus() == VerificationStatus.VERIFIED).count();
            long pendingSkills = skills.stream().filter(s -> s.getVerificationStatus() == VerificationStatus.PENDING).count();
            long rejectedSkills = skills.stream().filter(s -> s.getVerificationStatus() == VerificationStatus.REJECTED).count();
            long projectsCount = projectRepository.countByStudentId(u.getId());
            long verifiedCerts = certs.stream().filter(c -> c.getVerificationStatus() == VerificationStatus.VERIFIED).count();
            long achievementsCount = achievementRepository.countByStudentId(u.getId());

            long passedAttempts = attempts.stream().filter(a -> a.getScore() >= 60).count();
            double avgAssessment = attempts.isEmpty() ? 0.0
                    : Math.round(attempts.stream().mapToInt(AssessmentAttempt::getScore).average().orElse(0.0) * 10.0) / 10.0;
            int bestAssessment = attempts.stream().mapToInt(AssessmentAttempt::getScore).max().orElse(0);

            totalAttempts += attempts.size();
            totalPassedAttempts += passedAttempts;

            // Weighted composite performance score (0 - 100)
            double skillScore = Math.min(30.0, verifiedSkills * 10.0);
            double projectScore = Math.min(20.0, projectsCount * 10.0);
            double certScore = Math.min(15.0, verifiedCerts * 7.5);
            double achievementScore = Math.min(10.0, achievementsCount * 5.0);
            double assessmentScore = Math.min(25.0, (avgAssessment / 100.0) * 25.0);
            double compositeScore = Math.round((skillScore + projectScore + certScore + achievementScore + assessmentScore) * 10.0) / 10.0;

            sumPlatformScores += compositeScore;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", u.getId());
            row.put("fullName", u.getFullName());
            row.put("email", u.getEmail());
            row.put("studentId", u.getStudentId());
            row.put("collegeName", u.getCollegeName());
            row.put("department", u.getDepartment());
            row.put("yearOfStudy", u.getYearOfStudy());
            row.put("active", u.isActive());
            row.put("username", profile != null ? profile.getUsername() : null);
            row.put("totalSkills", skills.size());
            row.put("verifiedSkills", verifiedSkills);
            row.put("pendingSkills", pendingSkills);
            row.put("rejectedSkills", rejectedSkills);
            row.put("projectsCount", projectsCount);
            row.put("certificatesCount", certs.size());
            row.put("verifiedCertificatesCount", verifiedCerts);
            row.put("achievementsCount", achievementsCount);
            row.put("assessmentsAttempted", attempts.size());
            row.put("assessmentsPassed", passedAttempts);
            row.put("avgAssessmentScore", avgAssessment);
            row.put("bestAssessmentScore", bestAssessment);
            row.put("performanceScore", compositeScore);
            row.put("createdAt", u.getCreatedAt());

            String dept = (u.getDepartment() == null || u.getDepartment().isBlank()) ? "Unassigned" : u.getDepartment();
            deptGroups.computeIfAbsent(dept, k -> new ArrayList<>()).add(row);

            if (deptFilter == null || deptFilter.isBlank() || dept.equalsIgnoreCase(deptFilter.trim())) {
                rows.add(row);
            }
        }

        rows.sort((a, b) -> Double.compare((Double) b.get("performanceScore"), (Double) a.get("performanceScore")));

        // Build department summary breakdown
        List<Map<String, Object>> departmentBreakdown = new ArrayList<>();
        for (Map.Entry<String, List<Map<String, Object>>> entry : deptGroups.entrySet()) {
            List<Map<String, Object>> list = entry.getValue();
            double avgDeptScore = Math.round(list.stream()
                    .mapToDouble(m -> (Double) m.get("performanceScore")).average().orElse(0.0) * 10.0) / 10.0;
            long deptVerifiedSkills = list.stream().mapToLong(m -> (Long) m.get("verifiedSkills")).sum();
            long deptProjects = list.stream().mapToLong(m -> (Long) m.get("projectsCount")).sum();

            Map<String, Object> d = new LinkedHashMap<>();
            d.put("department", entry.getKey());
            d.put("studentCount", list.size());
            d.put("avgScore", avgDeptScore);
            d.put("verifiedSkills", deptVerifiedSkills);
            d.put("projectsCount", deptProjects);
            departmentBreakdown.add(d);
        }
        departmentBreakdown.sort((a, b) -> Double.compare((Double) b.get("avgScore"), (Double) a.get("avgScore")));

        Map<String, Object> topStudent = allStudents.isEmpty() ? null :
                rows.isEmpty() ? null : rows.get(0);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalStudents", allStudents.size());
        summary.put("activeStudents", allStudents.stream().filter(User::isActive).count());
        summary.put("avgPlatformScore", allStudents.isEmpty() ? 0.0 : Math.round((sumPlatformScores / allStudents.size()) * 10.0) / 10.0);
        summary.put("totalAttempts", totalAttempts);
        summary.put("passRate", totalAttempts == 0 ? 0.0 : Math.round((totalPassedAttempts * 100.0 / totalAttempts) * 10.0) / 10.0);
        summary.put("topPerformerName", topStudent != null ? topStudent.get("fullName") : "—");
        summary.put("topPerformerScore", topStudent != null ? topStudent.get("performanceScore") : 0.0);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("summary", summary);
        res.put("students", rows);
        res.put("departmentBreakdown", departmentBreakdown);
        res.put("departments", new ArrayList<>(deptGroups.keySet()));
        return res;
    }

    @GetMapping("/students/{id}/details")
    @Transactional(readOnly = true)
    public Map<String, Object> getStudentFullDetails(@PathVariable Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found"));
        if (u.getRole() != Role.STUDENT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Requested user is not a student");
        }
        StudentProfile profile = profileRepository.findByUserId(u.getId()).orElse(null);

        Map<String, Object> userInfo = new LinkedHashMap<>();
        userInfo.put("id", u.getId());
        userInfo.put("fullName", u.getFullName());
        userInfo.put("email", u.getEmail());
        userInfo.put("studentId", u.getStudentId());
        userInfo.put("collegeName", u.getCollegeName());
        userInfo.put("department", u.getDepartment());
        userInfo.put("yearOfStudy", u.getYearOfStudy());
        userInfo.put("active", u.isActive());
        userInfo.put("createdAt", u.getCreatedAt());
        userInfo.put("username", profile != null ? profile.getUsername() : null);
        userInfo.put("graduationYear", profile != null ? profile.getGraduationYear() : null);
        userInfo.put("bio", profile != null ? profile.getBio() : null);
        userInfo.put("technicalSkills", profile != null ? profile.getTechnicalSkills() : null);
        userInfo.put("softSkills", profile != null ? profile.getSoftSkills() : null);
        userInfo.put("githubUrl", profile != null ? profile.getGithubUrl() : null);
        userInfo.put("linkedinUrl", profile != null ? profile.getLinkedinUrl() : null);
        userInfo.put("portfolioUrl", profile != null ? profile.getPortfolioUrl() : null);

        List<Map<String, Object>> skills = studentSkillRepository.findByStudentIdOrderByCreatedAtDesc(u.getId()).stream()
                .map(ss -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", ss.getId());
                    m.put("name", ss.getSkill().getName());
                    m.put("category", ss.getSkill().getCategory());
                    m.put("proficiencyLevel", ss.getProficiencyLevel().name());
                    m.put("yearsOfExperience", ss.getYearsOfExperience());
                    m.put("verificationStatus", ss.getVerificationStatus().name());
                    m.put("evidenceUrl", ss.getEvidenceUrl());
                    m.put("reviewerNotes", ss.getReviewerNotes());
                    return m;
                }).toList();

        List<Map<String, Object>> projects = projectRepository.findByStudentIdOrderByCreatedAtDesc(u.getId()).stream()
                .map(p -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", p.getId());
                    m.put("title", p.getTitle());
                    m.put("category", p.getCategory());
                    m.put("technologies", p.getTechnologies());
                    m.put("githubUrl", p.getGithubUrl());
                    m.put("liveDemoUrl", p.getLiveDemoUrl());
                    m.put("isPublic", p.isPublic());
                    return m;
                }).toList();

        List<Map<String, Object>> certificates = certificateRepository.findByStudentIdOrderByCreatedAtDesc(u.getId()).stream()
                .map(c -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", c.getId());
                    m.put("certificateName", c.getCertificateName());
                    m.put("issuingOrganization", c.getIssuingOrganization());
                    m.put("issueDate", c.getIssueDate());
                    m.put("verificationStatus", c.getVerificationStatus().name());
                    m.put("fileUrl", c.getFileUrl());
                    return m;
                }).toList();

        List<Map<String, Object>> achievements = achievementRepository
                .findByStudentIdOrderByAchievementDateDescCreatedAtDesc(u.getId()).stream()
                .map(a -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", a.getId());
                    m.put("title", a.getTitle());
                    m.put("category", a.getCategory());
                    m.put("issuerOrEvent", a.getIssuerOrEvent());
                    m.put("achievementDate", a.getAchievementDate());
                    return m;
                }).toList();

        List<Map<String, Object>> attempts = attemptRepository.findByStudentIdOrderByCreatedAtDesc(u.getId()).stream()
                .map(at -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", at.getId());
                    m.put("questionTitle", at.getQuestion().getTitle());
                    m.put("difficulty", at.getQuestion().getDifficulty().name());
                    m.put("language", at.getLanguage());
                    m.put("score", at.getScore());
                    m.put("passedTestCases", at.getPassedTestCases());
                    m.put("totalTestCases", at.getTotalTestCases());
                    m.put("executionStatus", at.getExecutionStatus());
                    m.put("createdAt", at.getCreatedAt());
                    return m;
                }).toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("student", userInfo);
        res.put("skills", skills);
        res.put("projects", projects);
        res.put("certificates", certificates);
        res.put("achievements", achievements);
        res.put("attempts", attempts);
        return res;
    }

    @GetMapping("/admins")
    public List<Map<String, Object>> listAdmins() {
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.ADMIN).stream().map(a -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getId());
            m.put("fullName", a.getFullName());
            m.put("email", a.getEmail());
            m.put("collegeName", a.getCollegeName());
            m.put("department", a.getDepartment());
            m.put("adminId", a.getStudentId());
            m.put("active", a.isActive());
            m.put("createdAt", a.getCreatedAt());
            return m;
        }).toList();
    }

    @PostMapping("/admins")
    @Transactional
    public ResponseEntity<Map<String, Object>> createAdmin(@Valid @RequestBody CreateAdminRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        String adminId = (req.adminId() != null && !req.adminId().isBlank()) ? req.adminId().trim() : null;
        if (adminId != null && userRepository.existsByStudentId(adminId)) {
            throw new ApiException(HttpStatus.CONFLICT, "This Admin ID is already in use");
        }

        User admin = new User();
        admin.setFullName(req.fullName().trim());
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(req.password()));
        admin.setRole(Role.ADMIN);
        admin.setCollegeName(req.collegeName().trim());
        admin.setDepartment(req.department().trim());
        admin.setYearOfStudy("Staff");
        admin.setStudentId(adminId);
        admin.setActive(true);
        admin = userRepository.save(admin);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", admin.getId());
        res.put("fullName", admin.getFullName());
        res.put("email", admin.getEmail());
        res.put("role", admin.getRole().name());
        res.put("active", admin.isActive());
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @PatchMapping("/admins/{id}/status")
    @Transactional
    public Map<String, Object> updateAdminStatus(@PathVariable Long id, @RequestBody StatusToggleRequest req) {
        User currentAdmin = currentUserService.requireUser();
        if (currentAdmin.getId().equals(id) && !req.active()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot deactivate your own admin account");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Admin account not found"));
        if (target.getRole() != Role.ADMIN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Target account is not an administrator");
        }
        target.setActive(req.active());
        userRepository.save(target);
        return Map.of("id", target.getId(), "active", target.isActive());
    }

    @GetMapping("/export/students")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> exportStudentsCsv() {
        Map<String, Object> perf = getUsersPerformance(null);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> students = (List<Map<String, Object>>) perf.get("students");

        StringBuilder csv = new StringBuilder();
        csv.append("Student ID,Full Name,Email,College,Department,Year,Status,Total Skills,Verified Skills,Projects,Certificates,Verified Certificates,Achievements,Assessments Attempted,Avg Assessment Score %,Performance Score / 100\n");
        for (Map<String, Object> s : students) {
            csv.append(csvEscape(s.get("studentId"))).append(',')
               .append(csvEscape(s.get("fullName"))).append(',')
               .append(csvEscape(s.get("email"))).append(',')
               .append(csvEscape(s.get("collegeName"))).append(',')
               .append(csvEscape(s.get("department"))).append(',')
               .append(csvEscape(s.get("yearOfStudy"))).append(',')
               .append(Boolean.TRUE.equals(s.get("active")) ? "Active" : "Suspended").append(',')
               .append(s.get("totalSkills")).append(',')
               .append(s.get("verifiedSkills")).append(',')
               .append(s.get("projectsCount")).append(',')
               .append(s.get("certificatesCount")).append(',')
               .append(s.get("verifiedCertificatesCount")).append(',')
               .append(s.get("achievementsCount")).append(',')
               .append(s.get("assessmentsAttempted")).append(',')
               .append(s.get("avgAssessmentScore")).append(',')
               .append(s.get("performanceScore")).append('\n');
        }

        byte[] bytes = csv.toString().getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"skillproof-students-performance.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(bytes);
    }

    private String csvEscape(Object val) {
        if (val == null) return "";
        String str = String.valueOf(val).replace("\"", "\"\"");
        if (str.contains(",") || str.contains("\"") || str.contains("\n")) {
            return "\"" + str + "\"";
        }
        return str;
    }

    @GetMapping("/students")
    public List<Map<String, Object>> listStudents(@RequestParam(value = "q", required = false) String query) {
        List<User> students = (query == null || query.isBlank())
                ? userRepository.findByRoleOrderByCreatedAtDesc(Role.STUDENT)
                : userRepository.searchStudents(query.trim());

        return students.stream().map(u -> {
            StudentProfile profile = profileRepository.findByUserId(u.getId()).orElse(null);
            List<StudentSkill> skills = studentSkillRepository.findByStudentIdOrderByCreatedAtDesc(u.getId());
            long verifiedCount = skills.stream().filter(s -> s.getVerificationStatus() == VerificationStatus.VERIFIED).count();

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("fullName", u.getFullName());
            m.put("email", u.getEmail());
            m.put("collegeName", u.getCollegeName());
            m.put("department", u.getDepartment());
            m.put("yearOfStudy", u.getYearOfStudy());
            m.put("studentId", u.getStudentId());
            m.put("active", u.isActive());
            m.put("username", profile != null ? profile.getUsername() : null);
            m.put("skillsCount", skills.size());
            m.put("verifiedSkillsCount", verifiedCount);
            m.put("projectsCount", projectRepository.countByStudentId(u.getId()));
            m.put("certificatesCount", certificateRepository.countByStudentId(u.getId()));
            m.put("createdAt", u.getCreatedAt());
            return m;
        }).toList();
    }

    @PatchMapping("/students/{id}/status")
    @Transactional
    public Map<String, Object> updateStudentStatus(@PathVariable Long id, @RequestBody StatusToggleRequest req) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found"));
        if (target.getRole() != Role.STUDENT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot modify non-student accounts here");
        }
        target.setActive(req.active());
        userRepository.save(target);
        return Map.of("id", target.getId(), "active", target.isActive());
    }

    @DeleteMapping("/students/{id}")
    @Transactional
    public Map<String, String> deleteStudent(@PathVariable Long id) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found"));
        if (target.getRole() != Role.STUDENT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot delete non-student accounts");
        }
        userRepository.delete(target);
        return Map.of("message", "Student account deleted successfully");
    }

    @GetMapping("/verifications")
    @Transactional(readOnly = true)
    public Map<String, Object> getVerifications() {
        List<Map<String, Object>> skills = studentSkillRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ss -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", ss.getId());
                    m.put("studentId", ss.getStudent().getId());
                    m.put("studentName", ss.getStudent().getFullName());
                    m.put("studentEmail", ss.getStudent().getEmail());
                    m.put("collegeName", ss.getStudent().getCollegeName());
                    m.put("skillName", ss.getSkill().getName());
                    m.put("category", ss.getSkill().getCategory());
                    m.put("proficiencyLevel", ss.getProficiencyLevel().name());
                    m.put("yearsOfExperience", ss.getYearsOfExperience());
                    m.put("evidenceDescription", ss.getEvidenceDescription());
                    m.put("evidenceUrl", ss.getEvidenceUrl());
                    m.put("evidenceFileUrl", ss.getEvidenceFileUrl());
                    m.put("verificationStatus", ss.getVerificationStatus().name());
                    m.put("reviewerNotes", ss.getReviewerNotes());
                    m.put("createdAt", ss.getCreatedAt());
                    return m;
                }).toList();

        List<Map<String, Object>> certificates = certificateRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(c -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", c.getId());
                    m.put("studentId", c.getStudent().getId());
                    m.put("studentName", c.getStudent().getFullName());
                    m.put("studentEmail", c.getStudent().getEmail());
                    m.put("certificateName", c.getCertificateName());
                    m.put("issuingOrganization", c.getIssuingOrganization());
                    m.put("issueDate", c.getIssueDate());
                    m.put("expiryDate", c.getExpiryDate());
                    m.put("credentialId", c.getCredentialId());
                    m.put("verificationUrl", c.getVerificationUrl());
                    m.put("fileUrl", c.getFileUrl());
                    m.put("fileType", c.getFileType());
                    m.put("verificationStatus", c.getVerificationStatus().name());
                    m.put("reviewerNotes", c.getReviewerNotes());
                    m.put("createdAt", c.getCreatedAt());
                    return m;
                }).toList();

        return Map.of("skills", skills, "certificates", certificates);
    }

    @PutMapping("/verifications/skills/{id}")
    @Transactional
    public Map<String, Object> reviewSkill(@PathVariable Long id, @Valid @RequestBody ReviewDecisionRequest req) {
        if (req.status() == VerificationStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Decision must be VERIFIED or REJECTED");
        }
        User admin = currentUserService.requireUser();
        StudentSkill ss = studentSkillRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Skill submission not found"));

        ss.setVerificationStatus(req.status());
        ss.setReviewerNotes(req.comment());
        ss.setVerifiedAt(req.status() == VerificationStatus.VERIFIED ? Instant.now() : null);
        studentSkillRepository.save(ss);

        verificationRequestRepository.findTopByEntityTypeAndEntityIdOrderByCreatedAtDesc(EntityType.SKILL, ss.getId())
                .ifPresent(vr -> {
                    vr.setStatus(req.status());
                    vr.setAdmin(admin);
                    vr.setAdminComment(req.comment());
                    vr.setReviewedAt(Instant.now());
                    verificationRequestRepository.save(vr);
                });

        Notification n = new Notification();
        n.setUser(ss.getStudent());
        n.setTitle("Skill Verification Update: " + ss.getSkill().getName());
        n.setMessage("Your skill '" + ss.getSkill().getName() + "' was marked as " + req.status().name()
                + (req.comment() != null && !req.comment().isBlank() ? " (" + req.comment() + ")" : "."));
        n.setType(req.status() == VerificationStatus.VERIFIED ? NotificationType.SUCCESS : NotificationType.WARNING);
        notificationRepository.save(n);

        return Map.of("id", ss.getId(), "verificationStatus", ss.getVerificationStatus().name());
    }

    @PutMapping("/verifications/certificates/{id}")
    @Transactional
    public Map<String, Object> reviewCertificate(@PathVariable Long id, @Valid @RequestBody ReviewDecisionRequest req) {
        if (req.status() == VerificationStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Decision must be VERIFIED or REJECTED");
        }
        User admin = currentUserService.requireUser();
        Certificate cert = certificateRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Certificate not found"));

        cert.setVerificationStatus(req.status());
        cert.setReviewerNotes(req.comment());
        certificateRepository.save(cert);

        verificationRequestRepository.findTopByEntityTypeAndEntityIdOrderByCreatedAtDesc(EntityType.CERTIFICATE, cert.getId())
                .ifPresent(vr -> {
                    vr.setStatus(req.status());
                    vr.setAdmin(admin);
                    vr.setAdminComment(req.comment());
                    vr.setReviewedAt(Instant.now());
                    verificationRequestRepository.save(vr);
                });

        Notification n = new Notification();
        n.setUser(cert.getStudent());
        n.setTitle("Certificate Verification Update: " + cert.getCertificateName());
        n.setMessage("Your certificate '" + cert.getCertificateName() + "' was marked as " + req.status().name()
                + (req.comment() != null && !req.comment().isBlank() ? " (" + req.comment() + ")" : "."));
        n.setType(req.status() == VerificationStatus.VERIFIED ? NotificationType.SUCCESS : NotificationType.WARNING);
        notificationRepository.save(n);

        return Map.of("id", cert.getId(), "verificationStatus", cert.getVerificationStatus().name());
    }

    @GetMapping("/projects")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listAllProjects() {
        return projectRepository.findAllByOrderByCreatedAtDesc().stream().map(p -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", p.getId());
            m.put("title", p.getTitle());
            m.put("category", p.getCategory());
            m.put("technologies", p.getTechnologies());
            m.put("description", p.getDescription());
            m.put("githubUrl", p.getGithubUrl());
            m.put("liveDemoUrl", p.getLiveDemoUrl());
            m.put("imageUrl", p.getImageUrl());
            m.put("isPublic", p.isPublic());
            m.put("studentName", p.getStudent().getFullName());
            m.put("studentCollege", p.getStudent().getCollegeName());
            m.put("createdAt", p.getCreatedAt());
            return m;
        }).toList();
    }

    @GetMapping("/questions")
    public List<CodingQuestion> listQuestions() {
        return questionRepository.findAll();
    }

    @PostMapping("/questions")
    public ResponseEntity<CodingQuestion> createQuestion(@Valid @RequestBody QuestionPayload payload) {
        if (questionRepository.existsBySlug(payload.slug().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "Question slug already exists");
        }
        CodingQuestion q = new CodingQuestion();
        applyQuestionPayload(q, payload);
        return ResponseEntity.status(HttpStatus.CREATED).body(questionRepository.save(q));
    }

    @PutMapping("/questions/{id}")
    public CodingQuestion updateQuestion(@PathVariable Long id, @Valid @RequestBody QuestionPayload payload) {
        CodingQuestion q = questionRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Coding question not found"));
        applyQuestionPayload(q, payload);
        return questionRepository.save(q);
    }

    @DeleteMapping("/questions/{id}")
    public Map<String, String> deleteQuestion(@PathVariable Long id) {
        CodingQuestion q = questionRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Coding question not found"));
        questionRepository.delete(q);
        return Map.of("message", "Coding question deleted");
    }

    @GetMapping("/reports")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc().stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("targetType", r.getTargetType());
            m.put("targetId", r.getTargetId());
            m.put("reason", r.getReason());
            m.put("details", r.getDetails());
            m.put("status", r.getStatus().name());
            m.put("adminNotes", r.getAdminNotes());
            m.put("reporterName", r.getReporter() != null ? r.getReporter().getFullName() : "System");
            m.put("createdAt", r.getCreatedAt());
            return m;
        }).toList();
    }

    @PutMapping("/reports/{id}")
    public Map<String, Object> resolveReport(@PathVariable Long id, @Valid @RequestBody UpdateReportRequest req) {
        PlatformReport r = reportRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Report not found"));
        r.setStatus(req.status());
        r.setAdminNotes(req.adminNotes());
        reportRepository.save(r);
        return Map.of("id", r.getId(), "status", r.getStatus().name());
    }

    private void applyQuestionPayload(CodingQuestion q, QuestionPayload p) {
        q.setTitle(p.title().trim());
        q.setSlug(p.slug().trim());
        q.setDifficulty(p.difficulty());
        q.setTopic(p.topic().trim());
        q.setDescription(p.description().trim());
        q.setInputFormat(p.inputFormat().trim());
        q.setOutputFormat(p.outputFormat().trim());
        q.setConstraintsText(p.constraintsText());
        q.setSampleInput(p.sampleInput());
        q.setSampleOutput(p.sampleOutput());
        q.setTestCasesJson(p.testCasesJson());
        q.setStarterCodeJson(p.starterCodeJson());
        q.setActive(p.active());
    }
}
