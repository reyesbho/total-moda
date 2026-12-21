package com.totalmoda.auth.repository;

import com.totalmoda.auth.entity.Session;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SessionRepository extends JpaRepository<Session, UUID> {

    Optional<Session> findByJti(UUID jti);

    boolean existsByJtiAndRevokedFalseAndExpiresAtAfter(UUID jti, Instant now);

    /** Revoca todas las sesiones activas del usuario (p. ej. tras un cambio de contraseña). */
    @Modifying
    @Query("UPDATE Session s SET s.revoked = true, s.revokedAt = :now WHERE s.userId = :userId AND s.revoked = false")
    int revokeAllActiveByUserId(@Param("userId") UUID userId, @Param("now") Instant now);
}
