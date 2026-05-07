package com.totalmoda.image.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(schema = "images", name = "images")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Image {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 1000)
    private String url;

    @Column(name = "original_filename", nullable = false, length = 500)
    private String originalFilename;

    /**
     * S3 object key. Format: {entityType}/{entityId}/{uuid}.{extension}
     * Unique — prevents collision and enables idempotent retrieval.
     */
    @Column(name = "stored_key", nullable = false, unique = true, length = 1000)
    private String storedKey;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Enumerated(EnumType.STRING)
    @Column(name = "entity_type", nullable = false, length = 50)
    private EntityType entityType;

    /**
     * Logical reference to the entity owning this image.
     * No physical FK — cross-service integrity is enforced in application code.
     */
    @Column(name = "entity_id", nullable = false)
    private UUID entityId;

    @Column(name = "uploaded_by", nullable = false)
    private UUID uploadedBy;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    @CreationTimestamp
    private Instant uploadedAt;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    /**
     * Set on soft delete. The S3 object is NOT removed to preserve CDN cache.
     */
    @Column(name = "deleted_at")
    private Instant deletedAt;
}
