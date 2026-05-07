package com.totalmoda.image.repository;

import com.totalmoda.image.entity.EntityType;
import com.totalmoda.image.entity.Image;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ImageRepository extends JpaRepository<Image, UUID> {

    /**
     * Returns all active images for a given entity. Used by the public list endpoint.
     * The partial index on (entity_type, entity_id) WHERE active = TRUE covers this query.
     */
    List<Image> findAllByEntityTypeAndEntityIdAndActiveTrue(EntityType entityType, UUID entityId);

    /**
     * Finds a single active image by id. Used by the public GET /{id} endpoint.
     */
    Optional<Image> findByIdAndActiveTrue(UUID id);
}
