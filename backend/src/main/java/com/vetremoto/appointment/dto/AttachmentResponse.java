package com.vetremoto.appointment.dto;

import com.vetremoto.shared.domain.FileEntity;
import com.vetremoto.shared.integration.FileStorageService;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AttachmentResponse(
        UUID id,
        String mimeType,
        String url,
        OffsetDateTime uploadedAt
) {

    public static AttachmentResponse from(FileEntity file, FileStorageService fileStorageService) {
        return new AttachmentResponse(
                file.getId(),
                file.getMimeType(),
                fileStorageService.generateSignedUrl(file.getS3Key()),
                file.getCreatedAt()
        );
    }
}
