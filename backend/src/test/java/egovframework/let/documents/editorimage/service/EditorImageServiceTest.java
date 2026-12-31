package egovframework.let.documents.editorimage.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.server.ResponseStatusException;

import egovframework.let.storage.StorageClient;
import egovframework.let.storage.StorageProperties;

class EditorImageServiceTest {

    private StorageClient storageClient;
    private EditorImageService service;

    @BeforeEach
    void setUp() throws Exception {
        storageClient = mock(StorageClient.class);
        StorageProperties properties = new StorageProperties();
        properties.setBucket("document-attachments");
        service = new EditorImageService(storageClient, properties);

        when(storageClient.presignUpload(any())).thenReturn(
                new StorageClient.PresignedUploadResult("https://minio/put", "PUT", 600));
        when(storageClient.presignDownload(any())).thenReturn(
                new StorageClient.PresignedDownloadResult("https://minio/get", "GET", 600));
    }

    @Test
    void presignUpload_buildsTenantDateUuidKey() throws Exception {
        EditorImageService.PresignedImageUpload result =
                service.presignUpload("acme", "image/png", 1024L, LocalDate.of(2026, 12, 31));

        ArgumentCaptor<StorageClient.PresignedUploadRequest> captor =
                ArgumentCaptor.forClass(StorageClient.PresignedUploadRequest.class);
        verify(storageClient).presignUpload(captor.capture());
        String objectKey = captor.getValue().getObjectKey();

        assertTrue(objectKey.matches("^ACME/editor-images/2026/12/[0-9a-f-]{36}\\.png$"), objectKey);
        assertEquals("document-attachments", captor.getValue().getBucket());
        assertEquals("image/png", captor.getValue().getContentType());
        assertEquals("https://minio/put", result.getUploadUrl());
        assertTrue(result.getImagePath().matches("^ACME/2026/12/[0-9a-f-]{36}\\.png$"), result.getImagePath());
    }

    @Test
    void presignUpload_mapsJpegToJpg() throws Exception {
        EditorImageService.PresignedImageUpload result =
                service.presignUpload("ACME", "image/jpeg", 1024L, LocalDate.of(2026, 1, 5));

        assertTrue(result.getImagePath().matches("^ACME/2026/01/[0-9a-f-]{36}\\.jpg$"), result.getImagePath());
    }

    @Test
    void presignUpload_rejectsSvg() {
        assertThrows(ResponseStatusException.class,
                () -> service.presignUpload("ACME", "image/svg+xml", 1024L, LocalDate.now()));
    }

    @Test
    void presignUpload_rejectsOverFiveMegabytes() {
        assertThrows(ResponseStatusException.class,
                () -> service.presignUpload("ACME", "image/png", 5L * 1024L * 1024L + 1L, LocalDate.now()));
    }

    @Test
    void presignUpload_rejectsEmptyFile() {
        assertThrows(ResponseStatusException.class,
                () -> service.presignUpload("ACME", "image/png", 0L, LocalDate.now()));
    }

    @Test
    void presignUpload_rejectsMissingTenant() {
        assertThrows(ResponseStatusException.class,
                () -> service.presignUpload(null, "image/png", 1024L, LocalDate.now()));
    }

    @Test
    void resolveViewUrl_returnsPresignedGetForValidPath() throws Exception {
        String url = service.resolveViewUrl("ACME", "2026", "12",
                "123e4567-e89b-12d3-a456-426614174000.png");

        ArgumentCaptor<StorageClient.PresignedDownloadRequest> captor =
                ArgumentCaptor.forClass(StorageClient.PresignedDownloadRequest.class);
        verify(storageClient).presignDownload(captor.capture());
        assertEquals("ACME/editor-images/2026/12/123e4567-e89b-12d3-a456-426614174000.png",
                captor.getValue().getObjectKey());
        assertEquals("https://minio/get", url);
    }

    @Test
    void resolveViewUrl_returnsNullForInvalidPath() throws Exception {
        assertNull(service.resolveViewUrl("..", "2026", "12", "123e4567-e89b-12d3-a456-426614174000.png"));
        assertNull(service.resolveViewUrl("ACME", "26", "12", "123e4567-e89b-12d3-a456-426614174000.png"));
        assertNull(service.resolveViewUrl("ACME", "2026", "12", "123e4567-e89b-12d3-a456-426614174000.svg"));
        assertNull(service.resolveViewUrl("ACME", "2026", "12", "not-a-uuid.png"));
    }
}
