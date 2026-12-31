package egovframework.let.documents.editorimage.controller;

import java.net.URI;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

import javax.servlet.http.HttpServletRequest;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import egovframework.com.cmm.LoginVO;
import egovframework.com.cmm.ResponseCode;
import egovframework.com.cmm.service.ResultVO;
import egovframework.com.cmm.util.EgovUserDetailsHelper;
import egovframework.com.cmm.util.ResultVoHelper;
import egovframework.let.documents.editorimage.domain.model.EditorImageUploadRequestVO;
import egovframework.let.documents.editorimage.service.EditorImageService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/**
 * 에디터 본문 이미지 업로드 발급과 고정 URL 조회(302) 컨트롤러
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/editor-images")
@Tag(name = "EditorImageApiController", description = "에디터 본문 이미지")
public class EditorImageApiController {

    private static final String API_PATH = "/api/v1/editor-images/";

    private final ResultVoHelper resultVoHelper;
    private final EditorImageService editorImageService;

    // 에디터 이미지 업로드용 presign PUT URL 과 본문에 넣을 고정 이미지 URL 을 발급한다
    @PostMapping("/presign-upload")
    public ResultVO presignUpload(
            @RequestBody EditorImageUploadRequestVO payload,
            @RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            HttpServletRequest request) throws Exception {
        EditorImageService.PresignedImageUpload upload = editorImageService.presignUpload(
                resolveTenantCode(tenantHeader),
                payload == null ? null : payload.getContentType(),
                payload == null ? null : payload.getSize(),
                LocalDate.now());

        Map<String, Object> resultMap = new HashMap<String, Object>();
        resultMap.put("uploadUrl", upload.getUploadUrl());
        resultMap.put("imageUrl", request.getContextPath() + API_PATH + upload.getImagePath());
        return resultVoHelper.buildFromMap(resultMap, ResponseCode.SUCCESS);
    }

    // 본문에 저장된 고정 이미지 URL 을 MinIO presign GET URL 로 302 리다이렉트한다 (인증 없음)
    @GetMapping("/{tenantCode}/{year}/{month}/{fileName:.+}")
    public ResponseEntity<Void> view(
            @PathVariable String tenantCode,
            @PathVariable String year,
            @PathVariable String month,
            @PathVariable String fileName) throws Exception {
        String viewUrl = editorImageService.resolveViewUrl(tenantCode, year, month, fileName);
        if (viewUrl == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(viewUrl))
                .cacheControl(CacheControl.maxAge(300, TimeUnit.SECONDS).cachePrivate())
                .build();
    }

    // 테넌트 코드는 x-tenant-code 헤더 우선, 없으면 로그인 사용자 테넌트
    private String resolveTenantCode(String tenantHeader) {
        if (StringUtils.hasText(tenantHeader)) {
            return tenantHeader.trim().toUpperCase();
        }

        try {
            Object userDetails = EgovUserDetailsHelper.getAuthenticatedUser();
            if (userDetails instanceof LoginVO) {
                LoginVO loginVO = (LoginVO) userDetails;
                if (StringUtils.hasText(loginVO.getTenantCode())) {
                    return loginVO.getTenantCode().trim().toUpperCase();
                }
            }
        } catch (RuntimeException ignored) {
            // 비인증 시점에는 helper 가 예외를 낼 수 있다
        }
        return null;
    }
}
