---
name: image-service implementation
description: Details of the image-service microservice added to Total Moda — port, schema, S3 integration, and routing decisions
type: project
---

image-service was added as the 8th microservice at port 8086, schema `images`, package root `com.totalmoda.image`.

**Why:** The product catalog needed a dedicated storage service for S3-backed images with soft-delete, entity-agnostic design (PRODUCT, VARIANT, BRAND, USER_AVATAR), and public read access without JWT.

**How to apply:**
- S3 credentials come from `AwsProperties` record (`@ConfigurationProperties(prefix = "aws")`).
- S3Client uses `UrlConnectionHttpClient` (compatible with virtual threads; avoids Netty dependency bloat).
- Stored key format: `{entityType}/{entityId}/{uuid}.{extension}` — groups objects by entity for lifecycle policies.
- Soft-delete only: S3 object is never deleted to preserve CDN cache.
- GET endpoints are public in both the gateway (`image-service-public` route without JWT filter) and SecurityConfig (`permitAll` on GET /api/v1/images/**`).
- POST/DELETE go through the JWT filter in the gateway, then `GatewayHeaderAuthFilter` populates SecurityContextHolder.
- Validation: allowed MIME types are image/jpeg, image/png, image/webp; max 5 MB enforced in ImageService AND via `spring.servlet.multipart.max-file-size: 5MB` (Spring throws MaxUploadSizeExceededException before the controller for requests exceeding multipart limit).
- `FeignConfig` is present and ready for future callers (e.g., report-service) even though no Feign clients are defined yet.
- `@EnableFeignClients` is on the main application class regardless.
