package com.totalmoda.image.dto.request;

import com.totalmoda.image.entity.EntityType;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

/**
 * Carries the metadata sent alongside the multipart file.
 * The file itself is bound separately as a {@code MultipartFile} parameter in the controller.
 */
public class UploadImageRequest {

    @NotNull(message = "entityType is required")
    private EntityType entityType;

    @NotNull(message = "entityId is required")
    private UUID entityId;

    public EntityType getEntityType() {
        return entityType;
    }

    public void setEntityType(EntityType entityType) {
        this.entityType = entityType;
    }

    public UUID getEntityId() {
        return entityId;
    }

    public void setEntityId(UUID entityId) {
        this.entityId = entityId;
    }
}
