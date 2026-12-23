package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.Notification;
import com.skillproof.model.StudentProfile;
import com.skillproof.model.User;
import com.skillproof.model.enums.NotificationType;
import com.skillproof.model.enums.Role;
import com.skillproof.repository.NotificationRepository;
import com.skillproof.repository.StudentProfileRepository;
import com.skillproof.repository.UserRepository;
import com.skillproof.security.CustomUserDetails;
import com.skillproof.security.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthController(
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            NotificationRepository notificationRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    public record RegisterRequest(
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email format") String email,
            @NotBlank(message = "Password is required") @Size(min = 8, message = "Password must be at least 8 characters") String password,
            @NotBlank(message = "Confirm password is required") String confirmPassword,
            @NotBlank(message = "College name is required") String collegeName,
            @NotBlank(message = "Department is required") String department,
            @NotBlank(message = "Year of study is required") String yearOfStudy,
            @NotBlank(message = "Student ID is required") String studentId
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required") @Email(message = "Invalid email format") String email,
            @NotBlank(message = "Password is required") String password,
            boolean rememberMe,
            String expectedRole
    ) {}

    @PostMapping("/register")
    @Transactional
    public ResponseEntity<Map<String, Object>> register(@Valid @RequestBody RegisterRequest req) {
        if (!req.password().equals(req.confirmPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password and confirm password do not match");
        }
        if (userRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        String trimmedStudentId = req.studentId().trim();
        if (userRepository.existsByStudentId(trimmedStudentId)) {
            throw new ApiException(HttpStatus.CONFLICT, "This Student ID is already registered");
        }

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(Role.STUDENT);
        user.setCollegeName(req.collegeName().trim());
        user.setDepartment(req.department().trim());
        user.setYearOfStudy(req.yearOfStudy().trim());
        user.setStudentId(trimmedStudentId);
        user.setActive(true);
        user = userRepository.save(user);

        StudentProfile profile = new StudentProfile();
        profile.setUser(user);
        profile.setUsername(generateUniqueUsername(user.getFullName()));
        profile.setBio(user.getDepartment() + " student at " + user.getCollegeName() + ".");
        profile = profileRepository.save(profile);

        Notification welcome = new Notification();
        welcome.setUser(user);
        welcome.setTitle("Welcome to SkillProof!");
        welcome.setMessage("Complete your profile, add skills with evidence, and take coding challenges to build a verified portfolio.");
        welcome.setType(NotificationType.SUCCESS);
        notificationRepository.save(welcome);

        CustomUserDetails details = new CustomUserDetails(user);
        String token = jwtService.generateToken(details, false);
        return ResponseEntity.status(HttpStatus.CREATED).body(buildAuthResponse(token, user, profile));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@Valid @RequestBody LoginRequest req) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().trim().toLowerCase(), req.password())
        );
        CustomUserDetails details = (CustomUserDetails) auth.getPrincipal();
        User user = userRepository.findById(details.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User not found"));

        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your account is deactivated. Contact an administrator.");
        }

        if (req.expectedRole() != null && !req.expectedRole().isBlank()) {
            String required = req.expectedRole().trim().toUpperCase();
            if ("ADMIN".equals(required) && user.getRole() != Role.ADMIN) {
                throw new ApiException(HttpStatus.FORBIDDEN,
                        "Access denied. Only Administrator accounts can sign in through Admin Login.");
            }
            if ("STUDENT".equals(required) && user.getRole() != Role.STUDENT) {
                throw new ApiException(HttpStatus.FORBIDDEN,
                        "This is an Administrator account. Please switch to the Admin Login tab to sign in.");
            }
        }

        StudentProfile profile = profileRepository.findByUserId(user.getId()).orElse(null);
        String token = jwtService.generateToken(details, req.rememberMe());
        return ResponseEntity.ok(buildAuthResponse(token, user, profile));
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getCurrentUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof CustomUserDetails details)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        User user = userRepository.findById(details.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User account no longer exists"));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your account has been deactivated");
        }
        StudentProfile profile = profileRepository.findByUserId(user.getId()).orElse(null);
        return ResponseEntity.ok(Map.of("user", buildUserMap(user, profile)));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout() {
        SecurityContextHolder.clearContext();
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    private String generateUniqueUsername(String fullName) {
        String base = fullName.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        if (base.isBlank()) base = "student";
        String candidate = base;
        int suffix = 1;
        while (profileRepository.existsByUsernameIgnoreCase(candidate)) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    private Map<String, Object> buildUserMap(User user, StudentProfile profile) {
        Map<String, Object> userMap = new LinkedHashMap<>();
        userMap.put("id", user.getId());
        userMap.put("fullName", user.getFullName());
        userMap.put("email", user.getEmail());
        userMap.put("role", user.getRole().name());
        userMap.put("collegeName", user.getCollegeName());
        userMap.put("department", user.getDepartment());
        userMap.put("yearOfStudy", user.getYearOfStudy());
        userMap.put("studentId", user.getStudentId());
        userMap.put("active", user.isActive());
        userMap.put("username", profile != null ? profile.getUsername() : null);
        userMap.put("profilePictureUrl", profile != null ? profile.getProfilePictureUrl() : null);
        return userMap;
    }

    private Map<String, Object> buildAuthResponse(String token, User user, StudentProfile profile) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("token", token);
        res.put("user", buildUserMap(user, profile));
        return res;
    }
}
