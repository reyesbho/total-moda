package com.totalmoda.auth.repository;

import com.totalmoda.auth.entity.Session;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SessionRepository extends JpaRepository<Session, UUID> {

    Optional<Session> findByJti(UUID jti);

    boolean existsByJtiAndRevokedFalseAndExpiresAtAfter(UUID jti, Instant now);
}
