package com.vetremoto.notification.controller;

import com.vetremoto.notification.dto.NotificationResponse;
import com.vetremoto.notification.service.NotificationService;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.shared.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/** Notificacoes do usuario autenticado — roadmap 4E. Acessivel a qualquer papel autenticado. */
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Notificacoes do usuario autenticado")
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    @Operation(summary = "Listar minhas notificacoes")
    public ResponseEntity<PageResponse<NotificationResponse>> list(
            @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        var page = notificationService.listMine(pageable).map(NotificationResponse::from);
        return ResponseEntity.ok(PageResponse.from(page));
    }

    @PatchMapping("/{id}/read")
    @Operation(summary = "Marcar notificacao como lida")
    public ResponseEntity<ApiResponse<NotificationResponse>> markRead(@PathVariable UUID id) {
        var notification = notificationService.markRead(id);
        return ResponseEntity.ok(ApiResponse.ok(NotificationResponse.from(notification)));
    }
}
