package egovframework.let.storage.minio;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Component;

import egovframework.let.storage.StorageClient;
import egovframework.let.storage.StorageProperties;
import io.minio.CopyObjectArgs;
import io.minio.CopySource;
import io.minio.GetPresignedObjectUrlArgs;
import io.minio.MinioClient;
import io.minio.RemoveObjectArgs;
import io.minio.StatObjectArgs;
import io.minio.StatObjectResponse;
import io.minio.http.Method;

@Component
@ConditionalOnExpression("'${storage.provider:}'.trim().toLowerCase() == 'minio'")
public class MinioStorageClient implements StorageClient {

    private static final int MAX_PRESIGN_SECONDS = 7 * 24 * 60 * 60;

    private final StorageProperties properties;
    private final MinioOperations operations;
    private final MinioOperations presigner;

    @Autowired
    public MinioStorageClient(StorageProperties properties) {
        this.properties = properties;
        this.operations = createDefaultOperations(properties, properties.getEndpoint());
        this.presigner = signingEndpoint(properties).equals(properties.getEndpoint())
                ? this.operations
                : createDefaultOperations(properties, signingEndpoint(properties));
    }

    MinioStorageClient(StorageProperties properties, MinioOperations operations) {
        this.properties = properties;
        this.operations = operations;
        this.presigner = operations;
    }

    @Override
    public PresignedUploadResult presignUpload(PresignedUploadRequest request) throws Exception {
        String bucket = resolveBucket(request.getBucket());
        int expiresInSeconds = resolveExpirySeconds(request.getExpiresIn());
        String url = presigner.presign("PUT", bucket, request.getObjectKey(), expiresInSeconds, request.getContentType());
        return new PresignedUploadResult(toPublicUrl(url), "PUT", expiresInSeconds);
    }

    @Override
    public PresignedDownloadResult presignDownload(PresignedDownloadRequest request) throws Exception {
        String bucket = resolveBucket(request.getBucket());
        int expiresInSeconds = resolveExpirySeconds(request.getExpiresIn());
        String url = hasText(request.getDownloadFileName())
                ? presigner.presignDownloadAs(bucket, request.getObjectKey(), expiresInSeconds,
                        contentDisposition(request.getDownloadFileName()))
                : presigner.presign("GET", bucket, request.getObjectKey(), expiresInSeconds, null);
        return new PresignedDownloadResult(toPublicUrl(url), "GET", expiresInSeconds);
    }

    /**
     * 서명은 그대로 두고, URL 앞부분만 publicEndpoint 로 바꾼다 (HTTPS 페이지의 Mixed Content 차단 회피용).
     * 서명이 유효하려면 프록시가 MinIO 에 보내는 Host 가 서명 주소와 같아야 한다.
     */
    String toPublicUrl(String url) {
        String internal = trimTrailingSlash(signingEndpoint(properties));
        String external = trimTrailingSlash(properties.getPublicEndpoint());
        if (!hasText(external) || !hasText(internal) || external.equals(internal) || !url.startsWith(internal + "/")) {
            return url;
        }
        return external + url.substring(internal.length());
    }

    private static String trimTrailingSlash(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.endsWith("/") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
    }

    /** 원본 파일명(한글 포함)으로 내려받게 하는 Content-Disposition 값 (RFC 5987) */
    static String contentDisposition(String fileName) {
        try {
            String encoded = java.net.URLEncoder.encode(fileName.trim(), "UTF-8").replace("+", "%20");
            return "attachment; filename*=UTF-8''" + encoded;
        } catch (java.io.UnsupportedEncodingException ex) {
            throw new IllegalStateException(ex);
        }
    }

    @Override
    public ObjectStat statObject(String bucket, String objectKey) throws Exception {
        return operations.statObject(resolveBucket(bucket), objectKey);
    }

    @Override
    public void deleteObject(String bucket, String objectKey) throws Exception {
        operations.deleteObject(resolveBucket(bucket), objectKey);
    }

    @Override
    public void copyObject(String sourceBucket, String sourceObjectKey, String targetBucket, String targetObjectKey)
            throws Exception {
        operations.copyObject(resolveBucket(sourceBucket), sourceObjectKey, resolveBucket(targetBucket), targetObjectKey);
    }

    /** 프록시(publicEndpoint) 없이는 서명 주소를 따로 쓸 이유가 없으므로 endpoint 를 쓴다 */
    private static String signingEndpoint(StorageProperties properties) {
        return hasText(properties.getPublicEndpoint()) && hasText(properties.getSignEndpoint())
                ? properties.getSignEndpoint().trim()
                : properties.getEndpoint();
    }

    private static MinioOperations createDefaultOperations(StorageProperties properties, String endpoint) {
        MinioClient.Builder builder = MinioClient.builder()
                .endpoint(endpoint)
                .credentials(properties.getAccessKey(), properties.getSecretKey());

        if (hasText(properties.getRegion())) {
            builder.region(properties.getRegion());
        }

        return new DefaultMinioOperations(builder.build());
    }

    private String resolveBucket(String bucket) {
        if (hasText(bucket)) {
            return bucket;
        }
        if (hasText(properties.getBucket())) {
            return properties.getBucket();
        }
        throw new IllegalArgumentException("스토리지 버킷이 비어 있습니다.");
    }

    private int resolveExpirySeconds(Duration duration) {
        long seconds = duration != null ? duration.getSeconds() : properties.getPresignExpirySeconds();
        if (seconds <= 0L || seconds > MAX_PRESIGN_SECONDS) {
            throw new IllegalArgumentException("presign 만료시간은 1초 이상 7일 이하여야 합니다.");
        }
        return (int) seconds;
    }

    private static boolean hasText(String value) {
        return value != null && value.trim().length() > 0;
    }

    interface MinioOperations {
        String presign(String method, String bucket, String objectKey, int expiresInSeconds, String contentType) throws Exception;

        ObjectStat statObject(String bucket, String objectKey) throws Exception;

        void deleteObject(String bucket, String objectKey) throws Exception;

        void copyObject(String sourceBucket, String sourceObjectKey, String targetBucket, String targetObjectKey)
                throws Exception;

        /** GET presign 에 response-content-disposition 을 붙여 발급 */
        String presignDownloadAs(String bucket, String objectKey, int expiresInSeconds, String contentDisposition)
                throws Exception;
    }

    static class DefaultMinioOperations implements MinioOperations {

        private final MinioClient minioClient;

        DefaultMinioOperations(MinioClient minioClient) {
            this.minioClient = minioClient;
        }

        @Override
        public String presign(String method, String bucket, String objectKey, int expiresInSeconds, String contentType)
                throws Exception {
            GetPresignedObjectUrlArgs.Builder builder = GetPresignedObjectUrlArgs.builder()
                    .method(Method.valueOf(method))
                    .bucket(bucket)
                    .object(objectKey)
                    .expiry(expiresInSeconds);

            if ("PUT".equals(method) && hasText(contentType)) {
                Map<String, String> headers = new HashMap<String, String>();
                headers.put("Content-Type", contentType);
                builder.extraHeaders(headers);
            }

            return minioClient.getPresignedObjectUrl(builder.build());
        }

        @Override
        public ObjectStat statObject(String bucket, String objectKey) throws Exception {
            StatObjectResponse response = minioClient.statObject(
                    StatObjectArgs.builder().bucket(bucket).object(objectKey).build());
            Instant lastModified = response.lastModified() != null ? response.lastModified().toInstant() : null;
            return new ObjectStat(response.size(), response.etag(), lastModified, response.contentType());
        }

        @Override
        public void deleteObject(String bucket, String objectKey) throws Exception {
            minioClient.removeObject(RemoveObjectArgs.builder().bucket(bucket).object(objectKey).build());
        }

        @Override
        public void copyObject(String sourceBucket, String sourceObjectKey, String targetBucket, String targetObjectKey)
                throws Exception {
            minioClient.copyObject(CopyObjectArgs.builder()
                    .bucket(targetBucket)
                    .object(targetObjectKey)
                    .source(CopySource.builder().bucket(sourceBucket).object(sourceObjectKey).build())
                    .build());
        }

        @Override
        public String presignDownloadAs(String bucket, String objectKey, int expiresInSeconds, String contentDisposition)
                throws Exception {
            Map<String, String> queryParams = new HashMap<String, String>();
            queryParams.put("response-content-disposition", contentDisposition);
            return minioClient.getPresignedObjectUrl(GetPresignedObjectUrlArgs.builder()
                    .method(Method.GET)
                    .bucket(bucket)
                    .object(objectKey)
                    .expiry(expiresInSeconds)
                    .extraQueryParams(queryParams)
                    .build());
        }
    }
}