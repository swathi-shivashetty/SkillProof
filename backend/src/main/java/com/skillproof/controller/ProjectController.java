package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.Project;
import com.skillproof.model.User;
import com.skillproof.repository.ProjectRepository;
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
@RequestMapping("/api/projects")
public class ProjectController {

    private final CurrentUserService currentUserService;
    private final ProjectRepository projectRepository;
    private final StorageService storageService;

    public ProjectController(
            CurrentUserService currentUserService,
            ProjectRepository projectRepository,
            StorageService storageService) {
        this.currentUserService = currentUserService;
        this.projectRepository = projectRepository;
        this.storageService = storageService;
    }

    @GetMapping
    public List<Map<String, Object>> getMyProjects() {
        User user = currentUserService.requireUser();
        return projectRepository.findByStudentIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<Map<String, Object>> createProject(
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("category") String category,
            @RequestParam("technologies") String technologies,
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "completionDate", required = false) String completionDate,
            @RequestParam(value = "githubUrl", required = false) String githubUrl,
            @RequestParam(value = "liveDemoUrl", required = false) String liveDemoUrl,
            @RequestParam(value = "isPublic", defaultValue = "true") boolean isPublic,
            @RequestParam(value = "image", required = false) MultipartFile image,
            @RequestParam(value = "document", required = false) MultipartFile document) {

        User user = currentUserService.requireUser();
        if (title == null || title.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Project title is required");
        }

        Project p = new Project();
        p.setStudent(user);
        applyFields(p, title, description, category, technologies, startDate, completionDate, githubUrl, liveDemoUrl, isPublic);

        if (image != null && !image.isEmpty()) {
            StorageService.StoredFile storedImg = storageService.store(
                    image, "projects", LocalStorageService.IMAGE_TYPES, 5L * 1024 * 1024);
            p.setImageUrl(storedImg.url());
        }
        if (document != null && !document.isEmpty()) {
            StorageService.StoredFile storedDoc = storageService.store(
                    document, "project-docs", LocalStorageService.DOCUMENT_TYPES, 5L * 1024 * 1024);
            p.setDocumentUrl(storedDoc.url());
        }

        p = projectRepository.save(p);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(p));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public Map<String, Object> updateProject(
            @PathVariable Long id,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("category") String category,
            @RequestParam("technologies") String technologies,
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "completionDate", required = false) String completionDate,
            @RequestParam(value = "githubUrl", required = false) String githubUrl,
            @RequestParam(value = "liveDemoUrl", required = false) String liveDemoUrl,
            @RequestParam(value = "isPublic", defaultValue = "true") boolean isPublic,
            @RequestParam(value = "image", required = false) MultipartFile image,
            @RequestParam(value = "document", required = false) MultipartFile document) {

        User user = currentUserService.requireUser();
        Project p = projectRepository.findByIdAndStudentId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));

        applyFields(p, title, description, category, technologies, startDate, completionDate, githubUrl, liveDemoUrl, isPublic);

        if (image != null && !image.isEmpty()) {
            if (p.getImageUrl() != null) storageService.deleteByUrl(p.getImageUrl());
            StorageService.StoredFile storedImg = storageService.store(
                    image, "projects", LocalStorageService.IMAGE_TYPES, 5L * 1024 * 1024);
            p.setImageUrl(storedImg.url());
        }
        if (document != null && !document.isEmpty()) {
            if (p.getDocumentUrl() != null) storageService.deleteByUrl(p.getDocumentUrl());
            StorageService.StoredFile storedDoc = storageService.store(
                    document, "project-docs", LocalStorageService.DOCUMENT_TYPES, 5L * 1024 * 1024);
            p.setDocumentUrl(storedDoc.url());
        }

        p = projectRepository.save(p);
        return toDto(p);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, String> deleteProject(@PathVariable Long id) {
        User user = currentUserService.requireUser();
        Project p = projectRepository.findByIdAndStudentId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));

        if (p.getImageUrl() != null) storageService.deleteByUrl(p.getImageUrl());
        if (p.getDocumentUrl() != null) storageService.deleteByUrl(p.getDocumentUrl());
        projectRepository.delete(p);
        return Map.of("message", "Project deleted successfully");
    }

    private void applyFields(
            Project p, String title, String description, String category, String technologies,
            String startDate, String completionDate, String githubUrl, String liveDemoUrl, boolean isPublic) {
        p.setTitle(title.trim());
        p.setDescription(description != null ? description.trim() : "");
        p.setCategory(category != null && !category.isBlank() ? category.trim() : "Web Development");
        p.setTechnologies(technologies != null ? technologies.trim() : "");
        p.setStartDate(startDate != null && !startDate.isBlank() ? LocalDate.parse(startDate) : null);
        p.setCompletionDate(completionDate != null && !completionDate.isBlank() ? LocalDate.parse(completionDate) : null);
        p.setGithubUrl(githubUrl != null && !githubUrl.isBlank() ? githubUrl.trim() : null);
        p.setLiveDemoUrl(liveDemoUrl != null && !liveDemoUrl.isBlank() ? liveDemoUrl.trim() : null);
        p.setPublic(isPublic);
    }

    private Map<String, Object> toDto(Project p) {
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
        m.put("documentUrl", p.getDocumentUrl());
        m.put("isPublic", p.isPublic());
        m.put("createdAt", p.getCreatedAt());
        return m;
    }
}
