package com.skillproof.service;

import com.skillproof.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class LocalStorageService implements StorageService {

    public static final Set<String> IMAGE_TYPES = Set.of("image/png", "image/jpeg", "image/jpg", "image/webp");
    public static final Set<String> DOCUMENT_TYPES = Set.of("application/pdf", "image/png", "image/jpeg", "image/jpg", "image/webp");

    private final Path rootDir;

    public LocalStorageService(@Value("${app.storage.local-dir:./uploads}") String localDir) {
        this.rootDir = Paths.get(localDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize upload directory: " + this.rootDir, ex);
        }
    }

    @Override
    public StoredFile store(MultipartFile file, String subfolder, Set<String> allowedContentTypes, long maxBytes) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a non-empty file to upload");
        }
        if (file.getSize() > maxBytes) {
            long mb = Math.max(1, maxBytes / (1024 * 1024));
            throw new ApiException(HttpStatus.BAD_REQUEST, "File size exceeds maximum allowed limit of " + mb + "MB");
        }

        String contentType = file.getContentType();
        if (contentType == null || !allowedContentTypes.contains(contentType.toLowerCase())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported file type: " + contentType + ". Allowed: " + allowedContentTypes);
        }

        String safeFolder = sanitizeSegment(subfolder);
        String original = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "file");
        String ext = extractExtension(original, contentType);
        String generatedName = UUID.randomUUID() + ext;

        try {
            Path targetDir = rootDir.resolve(safeFolder).normalize();
            if (!targetDir.startsWith(rootDir)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid upload path");
            }
            Files.createDirectories(targetDir);
            Path destination = targetDir.resolve(generatedName).normalize();
            Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);

            String publicUrl = "/api/uploads/" + safeFolder + "/" + generatedName;
            return new StoredFile(publicUrl, contentType, file.getSize(), original);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded file");
        }
    }

    @Override
    public Resource loadAsResource(String subfolder, String filename) {
        String safeFolder = sanitizeSegment(subfolder);
        String safeFilename = sanitizeSegment(filename);
        Path filePath = rootDir.resolve(safeFolder).resolve(safeFilename).normalize();
        if (!filePath.startsWith(rootDir) || !Files.exists(filePath)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "File not found");
        }
        try {
            return new UrlResource(filePath.toUri());
        } catch (MalformedURLException ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Invalid file path");
        }
    }

    @Override
    public void deleteByUrl(String fileUrl) {
        if (fileUrl == null || !fileUrl.startsWith("/api/uploads/")) {
            return;
        }
        String relative = fileUrl.substring("/api/uploads/".length());
        String[] parts = relative.split("/", 2);
        if (parts.length != 2) return;
        try {
            Path target = rootDir.resolve(sanitizeSegment(parts[0])).resolve(sanitizeSegment(parts[1])).normalize();
            if (target.startsWith(rootDir)) {
                Files.deleteIfExists(target);
            }
        } catch (Exception ignored) {
        }
    }

    private String sanitizeSegment(String segment) {
        if (segment == null || segment.contains("..") || segment.contains("/") || segment.contains("\\")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid path segment");
        }
        return segment;
    }

    private String extractExtension(String filename, String contentType) {
        int dot = filename.lastIndexOf('.');
        if (dot >= 0 && dot < filename.length() - 1) {
            String ext = filename.substring(dot).toLowerCase();
            if (ext.matches("\\.[a-z0-9]{1,8}")) {
                return ext;
            }
        }
        return switch (contentType.toLowerCase()) {
            case "application/pdf" -> ".pdf";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }
}
