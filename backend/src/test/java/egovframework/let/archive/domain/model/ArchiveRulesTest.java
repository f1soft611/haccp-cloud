package egovframework.let.archive.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class ArchiveRulesTest {

    @Test
    void 폴더명은_앞뒤_공백을_제거한다() {
        assertThat(ArchiveRules.normalizeFolderName("  점검표 양식 ")).isEqualTo("점검표 양식");
    }

    @Test
    void 빈_폴더명은_거부한다() {
        assertThatThrownBy(() -> ArchiveRules.normalizeFolderName("   "))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("폴더명");
        assertThatThrownBy(() -> ArchiveRules.normalizeFolderName(null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void 경로_구분자가_있는_폴더명은_거부한다() {
        assertThatThrownBy(() -> ArchiveRules.normalizeFolderName("a/b"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> ArchiveRules.normalizeFolderName("a\\b"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void 백자를_넘는_폴더명은_거부한다() {
        StringBuilder name = new StringBuilder();
        for (int i = 0; i < 101; i++) {
            name.append('가');
        }
        assertThatThrownBy(() -> ArchiveRules.normalizeFolderName(name.toString()))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void 관리자_역할을_판단한다() {
        assertThat(ArchiveRules.isAdmin("TENANT_ADMIN")).isTrue();
        assertThat(ArchiveRules.isAdmin("platform_admin")).isTrue();
        assertThat(ArchiveRules.isAdmin("TENANT_USER")).isFalse();
        assertThat(ArchiveRules.isAdmin(null)).isFalse();
    }

    @Test
    void 파일_삭제는_관리자이거나_본인_파일일_때만_가능하다() {
        assertThat(ArchiveRules.canDeleteFile(true, 1L, 2L)).isTrue();
        assertThat(ArchiveRules.canDeleteFile(false, 1L, 1L)).isTrue();
        assertThat(ArchiveRules.canDeleteFile(false, 1L, 2L)).isFalse();
        assertThat(ArchiveRules.canDeleteFile(false, null, null)).isFalse();
    }

    @Test
    void 오브젝트_키는_업체_접두사_아래에_만든다() {
        String key = ArchiveRules.buildObjectKey("ACME");
        assertThat(key).startsWith("archive/ACME/");
        assertThat(ArchiveRules.ownsObjectKey("ACME", key)).isTrue();
    }

    @Test
    void 다른_업체나_경로조작_키는_소유하지_않는다() {
        assertThat(ArchiveRules.ownsObjectKey("ACME", "archive/OTHER/x")).isFalse();
        assertThat(ArchiveRules.ownsObjectKey("ACME", "archive/ACME/../OTHER/x")).isFalse();
        assertThat(ArchiveRules.ownsObjectKey("ACME", null)).isFalse();
    }

    @Test
    void 확장자를_소문자로_뽑는다() {
        assertThat(ArchiveRules.extractExtension("점검표.HWP")).isEqualTo("hwp");
        assertThat(ArchiveRules.extractExtension("noext")).isEqualTo("bin");
    }
}