package egovframework.let.documents.editorimage.service;

import java.time.Duration;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import egovframework.let.storage.StorageClient;
import egovframework.let.storage.StorageProperties;
import lombok.RequiredArgsConstructor;

/**
 * 에디터 본문 이미지를 MinIO 에 저장하기 위한 presign 발급과 고정 URL 해석을 담당한다
 */
@Service
@RequiredArgsConstructor
public class EditorImageService {

    static final long MAX_SIZE_BYTES = 5L * 1024L * 1024L;
    private static final Duration UPLOAD_EXPIRY = Duration.ofMinutes(10);
    private static final Duration VIEW_EXPIRY = Duration.ofMinutes(10);
    private static final String DEFAULT_BUCKET = "document-attachments";

    private static final Pattern TENANT_PATTERN = Pattern.compile("^[A-Za-z0-9_-]{1,50}$");
    private static final Pattern YEAR_PATTERN = Pattern.compile("^\\d{4}$");
    private static final Pattern MONTH_PATTERN = Pattern.compile("^\\d{2}$");
    private static final Pattern FILE_NAME_PATTERN =
            Pattern.compile("^[0-9a-f-]{36}\\.(png|jpg|gif|webp|bmp)$");

    // 용도: 허용 이미지 content-type 과 저장 확장자 대응표 (svg 는 스크립트 위험으로 제외)
    private static final Map<String, String> EXTENSION_BY_CONTENT_TYPE = new HashMap<String, String>();

    static {
        EXTENSION_BY_CONTENT_TYPE.put("image/png", "png");
        EXTENSION_BY_CONTENT_TYPE.put("image/jpeg", "jpg");
        EXTENSION_BY_CONTENT_TYPE.put("image/gif", "gif");
        EXTENSION_BY_CONTENT_TYPE.put("image/webp", "webp");
        EXTENSION_BY_CONTENT_TYPE.put("image/bmp", "bmp");
    }

    private final StorageClient storageClient;
    private final StorageProperties storageProperties;

    // 업로드할 이미지를 검사하고 MinIO presign PUT URL 과 고정 URL 용 경로를 발급한다
    public PresignedImageUpload presignUpload(String tenantCode, String contentType, Long size, LocalDate today)
            throws Exception {
        String tenant = tenantCode == null ? "" : tenantCode.trim().toUpperCase(Locale.ROOT);
        if (!TENANT_PATTERN.matcher(tenant).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "테넌트 정보를 확인할 수 없습니다.");
        }

        String normalizedType = contentType == null ? "" : contentType.trim().toLowerCase(Locale.ROOT);
        String extension = EXTENSION_BY_CONTENT_TYPE.get(normalizedType);
        if (extension == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "png, jpg, gif, webp, bmp 이미지만 넣을 수 있습니다.");
        }

        if (size == null || size <= 0L || size > MAX_SIZE_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "이미지는 5MB 이하 파일만 넣을 수 있습니다.");
        }

        String year = String.format("%04d", today.getYear());
        String month = String.format("%02d", today.getMonthValue());
        String fileName = UUID.randomUUID().toString() + "." + extension;

        StorageClient.PresignedUploadResult presigned = storageClient.presignUpload(
                new StorageClient.PresignedUploadRequest(
                        resolveBucket(),
                        buildObjectKey(tenant, year, month, fileName),
                        normalizedType,
                        UPLOAD_EXPIRY));

        return new PresignedImageUpload(presigned.getUrl(), tenant + "/" + year + "/" + month + "/" + fileName);
    }

    // 고정 URL 경로가 형식에 맞으면 이미지 조회용 presign GET URL 을 만든다. 형식이 틀리면 null
    public String resolveViewUrl(String tenantCode, String year, String month, String fileName) throws Exception {
        if (!matches(TENANT_PATTERN, tenantCode)
                || !matches(YEAR_PATTERN, year)
                || !matches(MONTH_PATTERN, month)
                || !matches(FILE_NAME_PATTERN, fileName)) {
            return null;
        }

        return storageClient.presignDownload(
                new StorageClient.PresignedDownloadRequest(
                        resolveBucket(),
                        buildObjectKey(tenantCode, year, month, fileName),
                        VIEW_EXPIRY))
                .getUrl();
    }

    // 값이 null 이 아니고 패턴에 맞는지 확인한다
    private static boolean matches(Pattern pattern, String value) {
        return value != null && pattern.matcher(value).matches();
    }

    // MinIO 객체 키를 만든다 ({tenant}/editor-images/{yyyy}/{MM}/{fileName})
    private static String buildObjectKey(String tenant, String year, String month, String fileName) {
        return tenant + "/editor-images/" + year + "/" + month + "/" + fileName;
    }

    // 설정된 버킷을 쓰고, 없으면 기본 버킷을 쓴다
    private String resolveBucket() {
        if (storageProperties != null && StringUtils.hasText(storageProperties.getBucket())) {
            return storageProperties.getBucket().trim();
        }
        return DEFAULT_BUCKET;
    }

    /**
     * presign 발급 결과. imagePath 는 고정 URL 의 /api/v1/editor-images/ 뒤에 붙는 경로다
     */
    public static final class PresignedImageUpload {
        private final String uploadUrl;
        private final String imagePath;

        public PresignedImageUpload(String uploadUrl, String imagePath) {
            this.uploadUrl = uploadUrl;
            this.imagePath = imagePath;
        }

        public String getUploadUrl() {
            return uploadUrl;
        }

        public String getImagePath() {
            return imagePath;
        }
    }
}
