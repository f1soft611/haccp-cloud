package egovframework.let.archive.domain.model;

/**
 * 자료실 요청자 (컨트롤러에서 로그인 정보로 만들어 서비스에 넘김)
 */
public final class ArchiveActor {

    private final Long tenantId;
    private final String tenantCode;
    private final Long loginId;
    private final boolean admin;

    public ArchiveActor(Long tenantId, String tenantCode, Long loginId, boolean admin) {
        this.tenantId = tenantId;
        this.tenantCode = tenantCode;
        this.loginId = loginId;
        this.admin = admin;
    }

    public Long getTenantId() {
        return tenantId;
    }

    public String getTenantCode() {
        return tenantCode;
    }

    public Long getLoginId() {
        return loginId;
    }

    public boolean isAdmin() {
        return admin;
    }
}