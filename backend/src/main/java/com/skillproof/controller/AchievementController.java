package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.Achievement;
import com.skillproof.model.User;
import com.skillproof.repository.AchievementRepository;
import com.skillproof.service.CurrentUserService;
import com.skillproof.service.LocalStorageService;
import com.skillproof.service.StorageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/achievements")
public class AchievementController {

    private final CurrentUserService currentUserService;
    private final AchievementRepository achievementRepository;
    private final StorageService storageService;

    public AchievementController(
            CurrentUserService currentUserService,
            AchievementRepository achievementRepository,
            StorageService storageService) {
        this.currentUserService = currentUserService;
        this.achievementRepository = achievementRepository;
        this.storageService = storageService;
    }

    @GetMapping
    public List<Map<String, Object>> getMyAchievements() {
        User user = currentUserService.requireUser();
        return achievementRepository.findByStudentIdOrderByAchievementDateDescCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<Map<String, Object>> createAchievement(
            @RequestParam("title") String title,
            @RequestParam("category") String category,
            @RequestParam("description") String description,
            @RequestParam(value = "achievementDate", required = false) String achievementDate,
            @RequestParam(value = "issuerOrEvent", required = false) String issuerOrEvent,
            @RequestParam(value = "evidenceUrl", required = false) String evidenceUrl,
            @RequestParam(value = "evidenceFile", required = false) MultipartFile evidenceFile) {

        User user = currentUserService.requireUser();
        if (title == null || title.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Achievement title is required");
        }

        Achievement ach = new Achievement();
        ach.setStudent(user);
        ach.setTitle(title.trim());
        ach.setCategory(category != null && !category.isBlank() ? category.trim() : "Hackathon");
        ach.setDescription(description != null ? description.trim() : "");
        ach.setAchievementDate(achievementDate != null && !achievementDate.isBlank() ? LocalDate.parse(achievementDate) : null);
        ach.setIssuerOrEvent(issuerOrEvent != null && !issuerOrEvent.isBlank() ? issuerOrEvent.trim() : null);
        ach.setEvidenceUrl(evidenceUrl != null && !evidenceUrl.isBlank() ? evidenceUrl.trim() : null);

        if (evidenceFile != null && !evidenceFile.isEmpty()) {
            StorageService.StoredFile stored = storageService.store(
                    evidenceFile, "achievements", LocalStorageService.DOCUMENT_TYPES, 5L * 1024 * 1024);
            ach.setEvidenceFileUrl(stored.url());
        }

        ach = achievementRepository.save(ach);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(ach));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, String> deleteAchievement(@PathVariable Long id) {
        User user = currentUserService.requireUser();
        Achievement ach = achievementRepository.findByIdAndStudentId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Achievement not found"));
        if (ach.getEvidenceFileUrl() != null) {
            storageService.deleteByUrl(ach.getEvidenceFileUrl());
        }
        achievementRepository.delete(ach);
        return Map.of("message", "Achievement deleted successfully");
    }

    private Map<String, Object> toDto(Achievement a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("title", a.getTitle());
        m.put("category", a.getCategory());
        m.put("description", a.getDescription());
        m.put("achievementDate", a.getAchievementDate());
        m.put("issuerOrEvent", a.getIssuerOrEvent());
        m.put("evidenceUrl", a.getEvidenceUrl());
        m.put("evidenceFileUrl", a.getEvidenceFileUrl());
        m.put("createdAt", a.getCreatedAt());
        return m;
    }
}
