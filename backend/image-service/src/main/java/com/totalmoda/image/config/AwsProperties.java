package com.totalmoda.image.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "aws")
public record AwsProperties(
        String accessKeyId,
        String secretAccessKey,
        String region,
        String bucketName
) {
}
