package com.totalmoda.image.controller;

import com.totalmoda.image.dto.request.UploadImageRequest;
import com.totalmoda.image.dto.response.ImageResponse;
import com.totalmoda.image.entity.EntityType;
import com.totalmoda.image.service.ImageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/images")
@RequiredArgsConstructor
public class ImageController {

    private final ImageService imageService;

    /**
     * POST /api/v1/images/upload
     * Accepts multipart/form-data with the file plus JSON metadata fields.
     * Requires ADMIN or CAJERO role (injected as X-User-Role by the gateway).
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'CAJERO')")
    public ImageResponse upload(
            @RequestPart("file") MultipartFile file,
            @Valid @ModelAttribute UploadImageRequest request,
            @RequestHeader("X-User-Id") UUID uploadedBy
    ) {
        return imageService.uploadImage(file, request.getEntityType(), request.getEntityId(), uploadedBy);
    }

    /**
     * GET /api/v1/images?entityType=PRODUCT&entityId=<uuid>
     * Public endpoint — no auth required by the gateway or this service.
     */
    @GetMapping
    public List<ImageResponse> listByEntity(
            @RequestParam EntityType entityType,
            @RequestParam UUID entityId
    ) {
        return imageService.listByEntity(entityType, entityId);
    }

    /**
     * GET /api/v1/images/{id}
     * Public endpoint — returns a single active image by its UUID.
     */
    @GetMapping("/{id}")
    public ImageResponse getById(@PathVariable UUID id) {
        return imageService.findById(id);
    }

    /**
     * DELETE /api/v1/images/{id}
     * Soft-deletes the image (sets active=false). ADMIN only.
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(
            @PathVariable UUID id,
            @RequestHeader("X-User-Id") UUID requesterId
    ) {
        imageService.softDelete(id, requesterId);
    }
}
