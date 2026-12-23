package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.Certificate;
import com.skillproof.model.User;
import com.skillproof.model.VerificationRequest;
import com.skillproof.model.enums.EntityType;
import com.skillproof.model.enums.VerificationStatus;
import com.skillproof.repository.CertificateRepository;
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

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/certificates")
public class CertificateController {

    private static final long MAX_CERT_BYTES = 5L * 1024 * 1024; // 5MB validation

    private final CurrentUserService currentUserService;
    private final CertificateRepository certificateRepository;
    private final VerificationRequestRepository verificationRequestRepository;
    private final StorageService storageService;

    public CertificateController(
            CurrentUserService currentUserService,
            CertificateRepository certificateRepository,
            VerificationRequestRepository verificationRequestRepository,
            StorageService storageService) {
        this.currentUserService = currentUserService;
        this.certificateRepository = certificateRepository;
        this.verificationRequestRepository = verificationRequestRepository;
        this.storageService = storageService;
    }

    @GetMapping
    public List<Map<String, Object>> getMyCertificates() {
        User user = currentUserService.requireUser();
        return certificateRepository.findByStudentIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<Map<String, Object>> uploadCertificate(
            @RequestParam("certificateName") String certificateName,
            @RequestParam("issuingOrganization") String issuingOrganization,
            @RequestParam("issueDate") String issueDate,
            @RequestParam(value = "expiryDate", required = false) String expiryDate,
            @RequestParam(value = "credentialId", required = false) String credentialId,
            @RequestParam(value = "verificationUrl", required = false) String verificationUrl,
            @RequestParam("file") MultipartFile file) {

        User user = currentUserService.requireUser();
        if (certificateName == null || certificateName.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Certificate name is required");
        }
        if (issuingOrganization == null || issuingOrganization.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Issuing organization is required");
        }
        if (issueDate == null || issueDate.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Issue date is required");
        }

        StorageService.StoredFile stored = storageService.store(
                file, "certificates", LocalStorageService.DOCUMENT_TYPES, MAX_CERT_BYTES);

        Certificate cert = new Certificate();
        cert.setStudent(user);
        cert.setCertificateName(certificateName.trim());
        cert.setIssuingOrganization(issuingOrganization.trim());
        cert.setIssueDate(LocalDate.parse(issueDate));
        cert.setExpiryDate(expiryDate != null && !expiryDate.isBlank() ? LocalDate.parse(expiryDate) : null);
        cert.setCredentialId(credentialId != null && !credentialId.isBlank() ? credentialId.trim() : null);
        cert.setVerificationUrl(verificationUrl != null && !verificationUrl.isBlank() ? verificationUrl.trim() : null);
        cert.setFileUrl(stored.url());
        cert.setFileType(stored.fileType());
        cert.setFileSize(stored.fileSize());
        cert.setVerificationStatus(VerificationStatus.PENDING);

        cert = certificateRepository.save(cert);

        VerificationRequest vr = new VerificationRequest();
        vr.setStudent(user);
        vr.setEntityType(EntityType.CERTIFICATE);
        vr.setEntityId(cert.getId());
        vr.setStatus(VerificationStatus.PENDING);
        verificationRequestRepository.save(vr);

        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(cert));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, String> deleteCertificate(@PathVariable Long id) {
        User user = currentUserService.requireUser();
        Certificate cert = certificateRepository.findByIdAndStudentId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Certificate not found"));

        storageService.deleteByUrl(cert.getFileUrl());
        certificateRepository.delete(cert);
        return Map.of("message", "Certificate deleted successfully");
    }

    private Map<String, Object> toDto(Certificate c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("certificateName", c.getCertificateName());
        m.put("issuingOrganization", c.getIssuingOrganization());
        m.put("issueDate", c.getIssueDate());
        m.put("expiryDate", c.getExpiryDate());
        m.put("credentialId", c.getCredentialId());
        m.put("verificationUrl", c.getVerificationUrl());
        m.put("fileUrl", c.getFileUrl());
        m.put("fileType", c.getFileType());
        m.put("fileSize", c.getFileSize());
        m.put("verificationStatus", c.getVerificationStatus().name());
        m.put("reviewerNotes", c.getReviewerNotes());
        m.put("createdAt", c.getCreatedAt());
        return m;
    }
}
