package com.totalmoda.image.service;

import com.totalmoda.image.dto.response.ImageResponse;
import com.totalmoda.image.entity.EntityType;
import com.totalmoda.image.entity.Image;
import com.totalmoda.image.exception.ImageNotFoundException;
import com.totalmoda.image.exception.UnsupportedImageTypeException;
import com.totalmoda.image.repository.ImageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ImageServiceTest {

    @Mock
    private ImageRepository imageRepository;

    @Mock
    private S3StorageService s3StorageService;

    @InjectMocks
    private ImageService imageService;

    private UUID entityId;
    private UUID uploadedBy;

    @BeforeEach
    void setUp() {
        entityId = UUID.randomUUID();
        uploadedBy = UUID.randomUUID();
    }

    // -------------------------------------------------------------------------
    // Content-type validation
    // -------------------------------------------------------------------------

    @Test
    void uploadImage_acceptsJpeg() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "photo.jpg", "image/jpeg", new byte[100]);
        Image savedImage = buildImage("image/jpeg", 100);
        when(s3StorageService.upload(anyString(), any(), anyString(), anyLong()))
                .thenReturn("https://bucket.s3.us-east-1.amazonaws.com/PRODUCT/id/x.jpg");
        when(imageRepository.saveAndFlush(any())).thenReturn(savedImage);

        ImageResponse response = imageService.uploadImage(file, EntityType.PRODUCT, entityId, uploadedBy);

        assertThat(response.contentType()).isEqualTo("image/jpeg");
        assertThat(response.active()).isTrue();
    }

    @Test
    void uploadImage_acceptsPng() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "logo.png", "image/png", new byte[200]);
        Image savedImage = buildImage("image/png", 200);
        when(s3StorageService.upload(anyString(), any(), anyString(), anyLong()))
                .thenReturn("https://bucket.s3.us-east-1.amazonaws.com/BRAND/id/x.png");
        when(imageRepository.saveAndFlush(any())).thenReturn(savedImage);

        ImageResponse response = imageService.uploadImage(file, EntityType.BRAND, entityId, uploadedBy);

        assertThat(response.contentType()).isEqualTo("image/png");
    }

    @Test
    void uploadImage_acceptsWebp() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "banner.webp", "image/webp", new byte[300]);
        Image savedImage = buildImage("image/webp", 300);
        when(s3StorageService.upload(anyString(), any(), anyString(), anyLong()))
                .thenReturn("https://bucket.s3.us-east-1.amazonaws.com/VARIANT/id/x.webp");
        when(imageRepository.saveAndFlush(any())).thenReturn(savedImage);

        ImageResponse response = imageService.uploadImage(file, EntityType.VARIANT, entityId, uploadedBy);

        assertThat(response.contentType()).isEqualTo("image/webp");
    }

    @Test
    void uploadImage_rejectsGif_throwsUnsupportedImageTypeException() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "anim.gif", "image/gif", new byte[100]);

        assertThatThrownBy(() -> imageService.uploadImage(file, EntityType.PRODUCT, entityId, uploadedBy))
                .isInstanceOf(UnsupportedImageTypeException.class)
                .hasMessageContaining("image/gif");

        verifyNoInteractions(s3StorageService, imageRepository);
    }

    @Test
    void uploadImage_rejectsNullContentType_throwsUnsupportedImageTypeException() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "data", null, new byte[50]);

        assertThatThrownBy(() -> imageService.uploadImage(file, EntityType.PRODUCT, entityId, uploadedBy))
                .isInstanceOf(UnsupportedImageTypeException.class);
    }

    // -------------------------------------------------------------------------
    // Size validation
    // -------------------------------------------------------------------------

    @Test
    void uploadImage_exceedsMaxSize_throwsMaxUploadSizeExceededException() {
        // 5 MB + 1 byte
        byte[] oversized = new byte[5 * 1024 * 1024 + 1];
        MockMultipartFile file = new MockMultipartFile(
                "file", "huge.jpg", "image/jpeg", oversized);

        assertThatThrownBy(() -> imageService.uploadImage(file, EntityType.PRODUCT, entityId, uploadedBy))
                .isInstanceOf(MaxUploadSizeExceededException.class);

        verifyNoInteractions(s3StorageService, imageRepository);
    }

    @Test
    void uploadImage_exactlyMaxSize_isAccepted() {
        byte[] exactMax = new byte[5 * 1024 * 1024];
        MockMultipartFile file = new MockMultipartFile(
                "file", "max.jpg", "image/jpeg", exactMax);
        Image savedImage = buildImage("image/jpeg", exactMax.length);
        when(s3StorageService.upload(anyString(), any(), anyString(), anyLong()))
                .thenReturn("https://bucket.s3.us-east-1.amazonaws.com/PRODUCT/id/x.jpg");
        when(imageRepository.saveAndFlush(any())).thenReturn(savedImage);

        assertThatCode(() -> imageService.uploadImage(file, EntityType.PRODUCT, entityId, uploadedBy))
                .doesNotThrowAnyException();
    }

    // -------------------------------------------------------------------------
    // Stored key format
    // -------------------------------------------------------------------------

    @Test
    void uploadImage_storedKeyMatchesExpectedFormat() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "photo.jpg", "image/jpeg", new byte[100]);
        Image savedImage = buildImage("image/jpeg", 100);
        when(imageRepository.saveAndFlush(any())).thenReturn(savedImage);
        when(s3StorageService.upload(anyString(), any(), anyString(), anyLong()))
                .thenReturn("https://bucket.s3.us-east-1.amazonaws.com/PRODUCT/id/x.jpg");

        imageService.uploadImage(file, EntityType.PRODUCT, entityId, uploadedBy);

        ArgumentCaptor<String> keyCaptor = ArgumentCaptor.forClass(String.class);
        verify(s3StorageService).upload(keyCaptor.capture(), any(), eq("image/jpeg"), anyLong());

        String capturedKey = keyCaptor.getValue();
        // Expected format: PRODUCT/<entityId>/<uuid>.jpg
        assertThat(capturedKey).startsWith("PRODUCT/" + entityId + "/");
        assertThat(capturedKey).endsWith(".jpg");
    }

    // -------------------------------------------------------------------------
    // findById
    // -------------------------------------------------------------------------

    @Test
    void findById_returnsImageWhenActive() {
        Image image = buildImage("image/jpeg", 100);
        when(imageRepository.findByIdAndActiveTrue(image.getId())).thenReturn(Optional.of(image));

        ImageResponse response = imageService.findById(image.getId());

        assertThat(response.id()).isEqualTo(image.getId());
    }

    @Test
    void findById_throwsImageNotFoundExceptionWhenInactive() {
        UUID id = UUID.randomUUID();
        when(imageRepository.findByIdAndActiveTrue(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> imageService.findById(id))
                .isInstanceOf(ImageNotFoundException.class)
                .hasMessageContaining(id.toString());
    }

    // -------------------------------------------------------------------------
    // listByEntity
    // -------------------------------------------------------------------------

    @Test
    void listByEntity_returnsOnlyActiveImages() {
        Image img1 = buildImage("image/jpeg", 100);
        Image img2 = buildImage("image/png", 200);
        when(imageRepository.findAllByEntityTypeAndEntityIdAndActiveTrue(EntityType.PRODUCT, entityId))
                .thenReturn(List.of(img1, img2));

        List<ImageResponse> result = imageService.listByEntity(EntityType.PRODUCT, entityId);

        assertThat(result).hasSize(2);
    }

    // -------------------------------------------------------------------------
    // softDelete
    // -------------------------------------------------------------------------

    @Test
    void softDelete_setsActiveFalseAndDeletedAt() {
        Image image = buildImage("image/jpeg", 100);
        when(imageRepository.findById(image.getId())).thenReturn(Optional.of(image));
        when(imageRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        imageService.softDelete(image.getId(), uploadedBy);

        assertThat(image.isActive()).isFalse();
        assertThat(image.getDeletedAt()).isNotNull();
        // S3 object must NOT be deleted
        verifyNoInteractions(s3StorageService);
    }

    @Test
    void softDelete_throwsWhenImageNotFound() {
        UUID id = UUID.randomUUID();
        when(imageRepository.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> imageService.softDelete(id, uploadedBy))
                .isInstanceOf(ImageNotFoundException.class);
    }

    // -------------------------------------------------------------------------
    // Helper
    // -------------------------------------------------------------------------

    private Image buildImage(String contentType, long sizeBytes) {
        return Image.builder()
                .id(UUID.randomUUID())
                .url("https://bucket.s3.us-east-1.amazonaws.com/PRODUCT/" + entityId + "/x.jpg")
                .originalFilename("photo.jpg")
                .storedKey("PRODUCT/" + entityId + "/x.jpg")
                .contentType(contentType)
                .sizeBytes(sizeBytes)
                .entityType(EntityType.PRODUCT)
                .entityId(entityId)
                .uploadedBy(uploadedBy)
                .active(true)
                .build();
    }
}
