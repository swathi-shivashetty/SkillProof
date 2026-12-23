package com.skillproof.controller;

import com.skillproof.exception.ApiException;
import com.skillproof.model.Notification;
import com.skillproof.model.User;
import com.skillproof.repository.NotificationRepository;
import com.skillproof.service.CurrentUserService;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final CurrentUserService currentUserService;
    private final NotificationRepository notificationRepository;

    public NotificationController(
            CurrentUserService currentUserService,
            NotificationRepository notificationRepository) {
        this.currentUserService = currentUserService;
        this.notificationRepository = notificationRepository;
    }

    @GetMapping
    public List<Map<String, Object>> listMyNotifications() {
        User user = currentUserService.requireUser();
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(n -> Map.<String, Object>of(
                        "id", n.getId(),
                        "title", n.getTitle(),
                        "message", n.getMessage(),
                        "type", n.getType().name(),
                        "read", n.isRead(),
                        "createdAt", n.getCreatedAt()
                )).toList();
    }

    @PutMapping("/{id}/read")
    @Transactional
    public Map<String, Object> markRead(@PathVariable Long id) {
        User user = currentUserService.requireUser();
        Notification n = notificationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found"));
        n.setRead(true);
        notificationRepository.save(n);
        return Map.of("id", n.getId(), "read", true);
    }

    @PutMapping("/read-all")
    @Transactional
    public Map<String, String> markAllRead() {
        User user = currentUserService.requireUser();
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        list.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(list);
        return Map.of("message", "All notifications marked as read");
    }
}
