package com.totalmoda.image.dto.response;

import com.totalmoda.image.entity.EntityType;
import com.totalmoda.image.entity.Image;

import java.time.Instant;
import java.util.UUID;

public record ImageResponse(
        UUID id,
        String url,
        String originalFilename,
        String storedKey,
        String contentType,
        long sizeBytes,
        EntityType entityType,
        UUID entityId,
        UUID uploadedBy,
        Instant uploadedAt,
        boolean active
) {
    public static ImageResponse from(Image image) {
        return new ImageResponse(
                image.getId(),
                image.getUrl(),
                image.getOriginalFilename(),
                image.getStoredKey(),
                image.getContentType(),
                image.getSizeBytes(),
                image.getEntityType(),
                image.getEntityId(),
                image.getUploadedBy(),
                image.getUploadedAt(),
                image.isActive()
        );
    }
}
