package egovframework.let.archive.domain.model;

import java.util.Locale;
import java.util.UUID;

/**
 * 자료실 규칙 (DB, 스토리지와 무관한 순수 판단)
 */
public final class ArchiveRules {

    private static final int MAX_FOLDER_NAME_LENGTH = 100;

    private ArchiveRules() {
    }

    /** 폴더명 공백 제거 후 검증 (비어 있음, 100자 초과, 경로 구분자 거부) */
    public static String normalizeFolderName(String folderName) {
        String name = folderName == null ? "" : folderName.trim();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("폴더명을 입력해 주세요.");
        }
        if (name.length() > MAX_FOLDER_NAME_LENGTH) {
            throw new IllegalArgumentException("폴더명은 100자 이하로 입력해 주세요.");
        }
        if (name.contains("/") || name.contains("\\")) {
            throw new IllegalArgumentException("폴더명에 / 또는 \\ 는 쓸 수 없습니다.");
        }
        return name;
    }

    /** 자료실 관리자 역할 (플랫폼 관리자, 업체 관리자) */
    public static boolean isAdmin(String roleCode) {
        return "PLATFORM_ADMIN".equalsIgnoreCase(roleCode) || "TENANT_ADMIN".equalsIgnoreCase(roleCode);
    }

    /** 파일 삭제 가능 여부: 관리자이거나 본인이 올린 파일 */
    public static boolean canDeleteFile(boolean admin, Long actorLoginId, Long createdBy) {
        return admin || (actorLoginId != null && actorLoginId.equals(createdBy));
    }

    /** 업체별 자료실 오브젝트 키 (경로와 무관한 UUID, 폴더 이동 시 MinIO 는 건드리지 않음) */
    public static String buildObjectKey(String tenantCode) {
        return prefix(tenantCode) + UUID.randomUUID().toString();
    }

    /** 업로드 완료 요청의 키가 이 업체 자료실 접두사 아래인지 확인 */
    public static boolean ownsObjectKey(String tenantCode, String objectKey) {
        return objectKey != null && objectKey.startsWith(prefix(tenantCode)) && !objectKey.contains("..");
    }

    /** 파일명에서 소문자 확장자 추출, 없으면 bin */
    public static String extractExtension(String fileName) {
        String name = fileName == null ? "" : fileName.trim();
        int lastDot = name.lastIndexOf('.');
        if (lastDot <= 0 || lastDot >= name.length() - 1) {
            return "bin";
        }
        return name.substring(lastDot + 1).toLowerCase(Locale.ROOT);
    }

    private static String prefix(String tenantCode) {
        return "archive/" + tenantCode + "/";
    }
}