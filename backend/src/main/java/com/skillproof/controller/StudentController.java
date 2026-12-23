package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.*;
import com.skillproof.model.enums.Role;
import com.skillproof.model.enums.VerificationStatus;
import com.skillproof.repository.*;
import com.skillproof.service.CurrentUserService;
import com.skillproof.service.LocalStorageService;
import com.skillproof.service.StorageService;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.format.TextStyle;
import java.util.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final CurrentUserService currentUserService;
    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final ProjectRepository projectRepository;
    private final CertificateRepository certificateRepository;
    private final AchievementRepository achievementRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final NotificationRepository notificationRepository;
    private final StorageService storageService;

    public StudentController(
            CurrentUserService currentUserService,
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            StudentSkillRepository studentSkillRepository,
            ProjectRepository projectRepository,
            CertificateRepository certificateRepository,
            AchievementRepository achievementRepository,
            AssessmentAttemptRepository attemptRepository,
            NotificationRepository notificationRepository,
            StorageService storageService) {
        this.currentUserService = currentUserService;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.projectRepository = projectRepository;
        this.certificateRepository = certificateRepository;
        this.achievementRepository = achievementRepository;
        this.attemptRepository = attemptRepository;
        this.notificationRepository = notificationRepository;
        this.storageService = storageService;
    }

    public record UpdateProfileRequest(
            String fullName,
            String collegeName,
            String department,
            String yearOfStudy,
            String username,
            Integer graduationYear,
            String bio,
            String technicalSkills,
            String softSkills,
            String githubUrl,
            String linkedinUrl,
            String portfolioUrl
    ) {}

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public Map<String, Object> getMyDashboard() {
        User user = currentUserService.requireUser();
        StudentProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> createDefaultProfile(user));

        List<StudentSkill> skills = studentSkillRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
        List<Project> projects = projectRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
        List<Certificate> certificates = certificateRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
        List<Achievement> achievements = achievementRepository.findByStudentIdOrderByAchievementDateDescCreatedAtDesc(user.getId());
        List<AssessmentAttempt> attempts = attemptRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());

        long verifiedSkillsCount = skills.stream().filter(s -> s.getVerificationStatus() == VerificationStatus.VERIFIED).count();
        long pendingSkillsCount = skills.stream().filter(s -> s.getVerificationStatus() == VerificationStatus.PENDING).count();
        double avgAssessmentScore = attempts.isEmpty() ? 0.0
                : Math.round(attempts.stream().mapToInt(AssessmentAttempt::getScore).average().orElse(0.0) * 10.0) / 10.0;

        int completion = calculateProfileCompletion(user, profile, skills.size(), projects.size(), certificates.size());

        // Skill distribution chart by category
        Map<String, Long> categoryMap = new LinkedHashMap<>();
        for (StudentSkill ss : skills) {
            String cat = ss.getSkill().getCategory();
            categoryMap.put(cat, categoryMap.getOrDefault(cat, 0L) + 1);
        }
        List<Map<String, Object>> skillDistribution = categoryMap.entrySet().stream()
                .map(e -> Map.<String, Object>of("category", e.getKey(), "count", e.getValue()))
                .toList();

        // Assessment performance chart (last 6 attempts chronologically)
        List<AssessmentAttempt> recentAttempts = new ArrayList<>(attempts.stream().limit(6).toList());
        Collections.reverse(recentAttempts);
        List<Map<String, Object>> assessmentPerformance = recentAttempts.stream()
                .map(a -> Map.<String, Object>of(
                        "label", a.getQuestion().getTitle(),
                        "score", a.getScore(),
                        "language", a.getLanguage()
                )).toList();

        // Monthly progress across last 6 months (skills + projects + certificates + attempts)
        List<Map<String, Object>> monthlyProgress = buildMonthlyProgress(skills, projects, certificates, attempts);

        // Recent activities feed
        List<Map<String, Object>> recentActivities = buildRecentActivities(skills, projects, certificates, achievements, attempts);

        Map<String, Object> userDto = new LinkedHashMap<>();
        userDto.put("id", user.getId());
        userDto.put("fullName", user.getFullName());
        userDto.put("email", user.getEmail());
        userDto.put("role", user.getRole().name());
        userDto.put("collegeName", user.getCollegeName());
        userDto.put("department", user.getDepartment());
        userDto.put("yearOfStudy", user.getYearOfStudy());
        userDto.put("studentId", user.getStudentId());

        Map<String, Object> profileDto = new LinkedHashMap<>();
        profileDto.put("username", profile.getUsername());
        profileDto.put("profilePictureUrl", profile.getProfilePictureUrl());
        profileDto.put("graduationYear", profile.getGraduationYear());
        profileDto.put("bio", profile.getBio());
        profileDto.put("technicalSkills", profile.getTechnicalSkills());
        profileDto.put("softSkills", profile.getSoftSkills());
        profileDto.put("githubUrl", profile.getGithubUrl());
        profileDto.put("linkedinUrl", profile.getLinkedinUrl());
        profileDto.put("portfolioUrl", profile.getPortfolioUrl());

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("profileCompletion", completion);
        stats.put("totalSkills", skills.size());
        stats.put("verifiedSkills", verifiedSkillsCount);
        stats.put("pendingSkills", pendingSkillsCount);
        stats.put("uploadedProjects", projects.size());
        stats.put("certificatesCount", certificates.size());
        stats.put("achievementsCount", achievements.size());
        stats.put("assessmentsTaken", attempts.size());
        stats.put("averageAssessmentScore", avgAssessmentScore);
        stats.put("unreadNotifications", notificationRepository.countByUserIdAndReadFalse(user.getId()));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("user", userDto);
        response.put("profile", profileDto);
        response.put("stats", stats);
        response.put("skillDistribution", skillDistribution);
        response.put("assessmentPerformance", assessmentPerformance);
        response.put("monthlyProgress", monthlyProgress);
        response.put("recentActivities", recentActivities);
        return response;
    }

    @PutMapping("/me")
    @Transactional
    public Map<String, Object> updateMyProfile(@RequestBody UpdateProfileRequest req) {
        User user = currentUserService.requireUser();
        StudentProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> createDefaultProfile(user));

        if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
        if (req.collegeName() != null && !req.collegeName().isBlank()) user.setCollegeName(req.collegeName().trim());
        if (req.department() != null && !req.department().isBlank()) user.setDepartment(req.department().trim());
        if (req.yearOfStudy() != null && !req.yearOfStudy().isBlank()) user.setYearOfStudy(req.yearOfStudy().trim());
        userRepository.save(user);

        if (req.username() != null && !req.username().isBlank()) {
            String cleanUsername = req.username().trim().toLowerCase().replaceAll("[^a-z0-9-_]", "");
            if (cleanUsername.length() < 3) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Public username must be at least 3 alphanumeric characters");
            }
            if (!cleanUsername.equalsIgnoreCase(profile.getUsername()) && profileRepository.existsByUsernameIgnoreCase(cleanUsername)) {
                throw new ApiException(HttpStatus.CONFLICT, "This public profile username is already taken");
            }
            profile.setUsername(cleanUsername);
        }

        profile.setGraduationYear(req.graduationYear());
        profile.setBio(req.bio());
        profile.setTechnicalSkills(req.technicalSkills());
        profile.setSoftSkills(req.softSkills());
        profile.setGithubUrl(req.githubUrl());
        profile.setLinkedinUrl(req.linkedinUrl());
        profile.setPortfolioUrl(req.portfolioUrl());
        profileRepository.save(profile);

        return getMyDashboard();
    }

    @PostMapping("/me/avatar")
    @Transactional
    public Map<String, String> uploadAvatar(@RequestParam("file") MultipartFile file) {
        User user = currentUserService.requireUser();
        StudentProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> createDefaultProfile(user));

        StorageService.StoredFile stored = storageService.store(
                file, "avatars", LocalStorageService.IMAGE_TYPES, 3L * 1024 * 1024);

        if (profile.getProfilePictureUrl() != null) {
            storageService.deleteByUrl(profile.getProfilePictureUrl());
        }
        profile.setProfilePictureUrl(stored.url());
        profileRepository.save(profile);

        return Map.of("profilePictureUrl", stored.url());
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> getStudentById(@PathVariable Long id) {
        User requester = currentUserService.requireUser();
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found"));

        boolean privileged = requester.getRole() == Role.ADMIN || requester.getId().equals(target.getId());
        StudentProfile profile = profileRepository.findByUserId(target.getId()).orElse(null);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", target.getId());
        res.put("fullName", target.getFullName());
        res.put("collegeName", target.getCollegeName());
        res.put("department", target.getDepartment());
        res.put("yearOfStudy", target.getYearOfStudy());
        res.put("username", profile != null ? profile.getUsername() : null);
        res.put("profilePictureUrl", profile != null ? profile.getProfilePictureUrl() : null);
        res.put("bio", profile != null ? profile.getBio() : null);
        if (privileged) {
            res.put("email", target.getEmail());
            res.put("studentId", target.getStudentId());
            res.put("active", target.isActive());
        }
        return res;
    }

    private StudentProfile createDefaultProfile(User user) {
        StudentProfile p = new StudentProfile();
        p.setUser(user);
        String slug = user.getFullName().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        if (slug.isBlank()) slug = "student";
        String candidate = slug;
        int i = 1;
        while (profileRepository.existsByUsernameIgnoreCase(candidate)) {
            candidate = slug + "-" + i++;
        }
        p.setUsername(candidate);
        return profileRepository.save(p);
    }

    private int calculateProfileCompletion(User u, StudentProfile p, int skillCount, int projCount, int certCount) {
        int score = 0;
        if (u.getFullName() != null && !u.getFullName().isBlank()) score += 10;
        if (p.getProfilePictureUrl() != null && !p.getProfilePictureUrl().isBlank()) score += 15;
        if (p.getBio() != null && !p.getBio().isBlank()) score += 15;
        if (p.getGraduationYear() != null) score += 10;
        if ((p.getGithubUrl() != null && !p.getGithubUrl().isBlank()) ||
            (p.getLinkedinUrl() != null && !p.getLinkedinUrl().isBlank())) score += 15;
        if (skillCount > 0) score += 15;
        if (projCount > 0) score += 10;
        if (certCount > 0) score += 10;
        return Math.min(100, score);
    }

    private List<Map<String, Object>> buildMonthlyProgress(
            List<StudentSkill> skills, List<Project> projects,
            List<Certificate> certs, List<AssessmentAttempt> attempts) {
        YearMonth current = YearMonth.now(ZoneOffset.UTC);
        List<YearMonth> months = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            months.add(current.minusMonths(i));
        }

        List<Map<String, Object>> list = new ArrayList<>();
        for (YearMonth ym : months) {
            long count = 0;
            count += skills.stream().filter(s -> sameMonth(s.getCreatedAt(), ym)).count();
            count += projects.stream().filter(p -> sameMonth(p.getCreatedAt(), ym)).count();
            count += certs.stream().filter(c -> sameMonth(c.getCreatedAt(), ym)).count();
            count += attempts.stream().filter(a -> sameMonth(a.getCreatedAt(), ym)).count();

            String label = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            list.add(Map.of("month", label, "activities", count));
        }
        return list;
    }

    private boolean sameMonth(Instant instant, YearMonth ym) {
        if (instant == null) return false;
        YearMonth target = YearMonth.from(instant.atZone(ZoneOffset.UTC));
        return target.equals(ym);
    }

    private List<Map<String, Object>> buildRecentActivities(
            List<StudentSkill> skills, List<Project> projects,
            List<Certificate> certs, List<Achievement> achievements,
            List<AssessmentAttempt> attempts) {
        record Item(Instant time, String type, String title, String subtitle) {}
        List<Item> items = new ArrayList<>();

        skills.forEach(s -> items.add(new Item(
                s.getUpdatedAt(), "SKILL",
                "Skill: " + s.getSkill().getName(),
                "Status: " + s.getVerificationStatus().name())));
        projects.forEach(p -> items.add(new Item(
                p.getCreatedAt(), "PROJECT",
                "Project: " + p.getTitle(),
                p.getCategory())));
        certs.forEach(c -> items.add(new Item(
                c.getCreatedAt(), "CERTIFICATE",
                "Certificate: " + c.getCertificateName(),
                c.getIssuingOrganization() + " (" + c.getVerificationStatus().name() + ")")));
        achievements.forEach(a -> items.add(new Item(
                a.getCreatedAt(), "ACHIEVEMENT",
                "Achievement: " + a.getTitle(),
                a.getCategory())));
        attempts.forEach(at -> items.add(new Item(
                at.getCreatedAt(), "ASSESSMENT",
                "Coding Assessment: " + at.getQuestion().getTitle(),
                "Score: " + at.getScore() + "% (" + at.getLanguage() + ")")));

        return items.stream()
                .sorted(Comparator.comparing(Item::time, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(8)
                .map(i -> Map.<String, Object>of(
                        "type", i.type(),
                        "title", i.title(),
                        "subtitle", i.subtitle(),
                        "timestamp", i.time() != null ? i.time().toString() : ""
                )).toList();
    }
}
