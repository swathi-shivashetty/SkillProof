package com.skillproof.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;

public interface StorageService {
    record StoredFile(String url, String fileType, long fileSize, String originalName) {}

    StoredFile store(MultipartFile file, String subfolder, Set<String> allowedContentTypes, long maxBytes);
    Resource loadAsResource(String subfolder, String filename);
    void deleteByUrl(String fileUrl);
}
