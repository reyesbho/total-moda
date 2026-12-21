package com.totalmoda.image.service;

import com.totalmoda.image.dto.response.ImageResponse;
import com.totalmoda.image.entity.EntityType;
import com.totalmoda.image.entity.Image;
import com.totalmoda.image.exception.ImageNotFoundException;
import com.totalmoda.image.exception.UnsupportedImageTypeException;
import com.totalmoda.image.repository.ImageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ImageService {

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp",
            "image/x-icon", "image/vnd.microsoft.icon"
    );
    private static final long MAX_SIZE_BYTES = 5L * 1024 * 1024; // 5 MB

    private final ImageRepository imageRepository;
    private final S3StorageService s3StorageService;

    /**
     * Validates, uploads to S3, and persists image metadata.
     *
     * @param file       the uploaded multipart file
     * @param entityType the type of the owning entity
     * @param entityId   the UUID of the owning entity
     * @param uploadedBy the UUID of the requesting user (from X-User-Id header)
     * @return the persisted image metadata
     */
    @Transactional
    public ImageResponse uploadImage(MultipartFile file,
                                     EntityType entityType,
                                     UUID entityId,
                                     UUID uploadedBy) {
        validateFile(file);

        String extension = resolveExtension(file.getContentType());
        String objectKey = buildStoredKey(entityType, entityId, extension);

        String publicUrl;
        try {
            publicUrl = s3StorageService.upload(
                    objectKey,
                    file.getInputStream(),
                    file.getContentType(),
                    file.getSize()
            );
        } catch (IOException ex) {
            throw new RuntimeException("Failed to read uploaded file stream", ex);
        }

        Image image = Image.builder()
                .url(publicUrl)
                .originalFilename(file.getOriginalFilename())
                .storedKey(objectKey)
                .contentType(file.getContentType())
                .sizeBytes(file.getSize())
                .entityType(entityType)
                .entityId(entityId)
                .uploadedBy(uploadedBy)
                .active(true)
                .build();

        // saveAndFlush: @CreationTimestamp only populates the in-memory entity
        // when Hibernate executes the INSERT, which a plain save() defers until
        // commit — without the flush, uploadedAt would be null in this response.
        Image saved = imageRepository.saveAndFlush(image);
        log.info("Image uploaded. id={}, entityType={}, entityId={}, uploadedBy={}",
                saved.getId(), entityType, entityId, uploadedBy);
        return ImageResponse.from(saved);
    }

    /**
     * Returns all active images for the given entity. Intended for public catalog use.
     */
    @Transactional(readOnly = true)
    public List<ImageResponse> listByEntity(EntityType entityType, UUID entityId) {
        return imageRepository.findAllByEntityTypeAndEntityIdAndActiveTrue(entityType, entityId)
                .stream()
                .map(ImageResponse::from)
                .toList();
    }

    /**
     * Returns a single active image by id.
     */
    @Transactional(readOnly = true)
    public ImageResponse findById(UUID id) {
        return imageRepository.findByIdAndActiveTrue(id)
                .map(ImageResponse::from)
                .orElseThrow(() -> new ImageNotFoundException(id));
    }

    /**
     * Soft-deletes an image: sets active=false and records deletedAt.
     * The S3 object is intentionally kept to preserve CDN cache and avoid
     * broken links in any downstream service that cached the URL.
     *
     * @param id          the image UUID
     * @param requesterId unused in authorization logic here — @PreAuthorize on the
     *                    controller enforces ADMIN-only access before this method is reached
     */
    @Transactional
    public void softDelete(UUID id, UUID requesterId) {
        Image image = imageRepository.findById(id)
                .orElseThrow(() -> new ImageNotFoundException(id));

        image.setActive(false);
        image.setDeletedAt(Instant.now());
        imageRepository.save(image);

        log.info("Image soft-deleted. id={}, deletedBy={}", id, requesterId);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private void validateFile(MultipartFile file) {
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            throw new UnsupportedImageTypeException(contentType);
        }
        if (file.getSize() > MAX_SIZE_BYTES) {
            throw new org.springframework.web.multipart.MaxUploadSizeExceededException(MAX_SIZE_BYTES);
        }
    }

    /**
     * Builds the canonical S3 key: {entityType}/{entityId}/{uuid}.{ext}
     * This format groups objects by entity in the bucket, making lifecycle policies trivial.
     */
    private String buildStoredKey(EntityType entityType, UUID entityId, String extension) {
        return String.format("%s/%s/%s.%s",
                entityType.name(),
                entityId,
                UUID.randomUUID(),
                extension);
    }

    private String resolveExtension(String contentType) {
        return switch (contentType) {
            case "image/jpeg" -> "jpg";
            case "image/png"  -> "png";
            case "image/webp" -> "webp";
            case "image/x-icon", "image/vnd.microsoft.icon" -> "ico";
            default -> throw new UnsupportedImageTypeException(contentType);
        };
    }
}
