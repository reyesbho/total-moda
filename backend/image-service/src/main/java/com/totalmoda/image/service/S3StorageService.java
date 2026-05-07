package com.totalmoda.image.service;

import com.totalmoda.image.config.AwsProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.InputStream;

/**
 * Thin wrapper around the AWS S3 SDK v2.
 * Keeps all S3 I/O details isolated from the business layer.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class S3StorageService {

    private final S3Client s3Client;
    private final AwsProperties awsProperties;

    /**
     * Uploads the given byte stream to S3 under {@code key} and returns the public URL.
     *
     * @param key         the S3 object key (pre-computed by the caller)
     * @param inputStream content to upload
     * @param contentType MIME type, e.g. "image/jpeg"
     * @param sizeBytes   exact byte length — required by the SDK for streaming uploads
     * @return the public HTTPS URL of the stored object
     * @throws RuntimeException wrapping any S3 SDK exception
     */
    public String upload(String key, InputStream inputStream, String contentType, long sizeBytes) {
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(awsProperties.bucketName())
                .key(key)
                .contentType(contentType)
                .contentLength(sizeBytes)
                // Objects are public by default for a public catalog; use bucket policy to enforce ACL
                .build();

        try {
            s3Client.putObject(request, RequestBody.fromInputStream(inputStream, sizeBytes));
        } catch (Exception ex) {
            log.error("Failed to upload object to S3. key={}, bucket={}", key, awsProperties.bucketName(), ex);
            throw new RuntimeException("S3 upload failed for key: " + key, ex);
        }

        String url = buildPublicUrl(key);
        log.info("Uploaded image to S3. key={}, url={}", key, url);
        return url;
    }

    /**
     * Deletes the object from S3. Call only when the corresponding DB record can also be hard-deleted.
     * In the current implementation, soft-delete does NOT call this method.
     *
     * @param key the S3 object key to remove
     */
    public void delete(String key) {
        try {
            s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(awsProperties.bucketName())
                    .key(key)
                    .build());
            log.info("Deleted object from S3. key={}", key);
        } catch (Exception ex) {
            log.error("Failed to delete object from S3. key={}", key, ex);
            throw new RuntimeException("S3 delete failed for key: " + key, ex);
        }
    }

    /**
     * Builds the standard S3 virtual-hosted-style public URL.
     * Pattern: https://{bucket}.s3.{region}.amazonaws.com/{key}
     */
    private String buildPublicUrl(String key) {
        return String.format("https://%s.s3.%s.amazonaws.com/%s",
                awsProperties.bucketName(),
                awsProperties.region(),
                key);
    }
}
