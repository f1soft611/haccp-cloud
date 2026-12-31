package egovframework.let.documents.editorimage.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import egovframework.com.cmm.ResponseCode;
import egovframework.com.cmm.service.ResultVO;
import egovframework.com.cmm.util.ResultVoHelper;
import egovframework.let.documents.editorimage.service.EditorImageService;

class EditorImageApiControllerTest {

    private static final String FILE_NAME = "123e4567-e89b-12d3-a456-426614174000.png";

    private MockMvc mockMvc;
    private EditorImageService editorImageService;

    @BeforeEach
    void setUp() {
        ResultVoHelper resultVoHelper = mock(ResultVoHelper.class);
        editorImageService = mock(EditorImageService.class);
        mockMvc = MockMvcBuilders
                .standaloneSetup(new EditorImageApiController(resultVoHelper, editorImageService))
                .build();

        when(resultVoHelper.buildFromMap(anyMap(), any(ResponseCode.class))).thenAnswer(invocation -> {
            @SuppressWarnings("unchecked")
            Map<String, Object> map = (Map<String, Object>) invocation.getArgument(0);
            ResponseCode responseCode = invocation.getArgument(1);
            ResultVO result = new ResultVO();
            result.setResult(map);
            result.setResultCode(responseCode.getCode());
            result.setResultMessage(responseCode.getMessage());
            return result;
        });
    }

    @Test
    void presignUpload_returnsUploadUrlAndContextImageUrl() throws Exception {
        when(editorImageService.presignUpload(eq("ACME"), eq("image/png"), eq(2048L), any()))
                .thenReturn(new EditorImageService.PresignedImageUpload(
                        "https://minio/put", "ACME/2026/12/" + FILE_NAME));

        mockMvc.perform(post("/haccp-cloud/api/v1/editor-images/presign-upload")
                        .contextPath("/haccp-cloud")
                        .header("x-tenant-code", "acme")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contentType\":\"image/png\",\"size\":2048}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.uploadUrl").value("https://minio/put"))
                .andExpect(jsonPath("$.result.imageUrl")
                        .value("/haccp-cloud/api/v1/editor-images/ACME/2026/12/" + FILE_NAME));
    }

    @Test
    void view_redirectsToPresignedUrl() throws Exception {
        when(editorImageService.resolveViewUrl("ACME", "2026", "12", FILE_NAME))
                .thenReturn("https://minio/get");

        mockMvc.perform(get("/api/v1/editor-images/ACME/2026/12/" + FILE_NAME))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "https://minio/get"))
                .andExpect(header().string("Cache-Control", "max-age=300, private"));
    }

    @Test
    void view_returnsNotFoundForInvalidPath() throws Exception {
        when(editorImageService.resolveViewUrl(any(), any(), any(), any())).thenReturn(null);

        mockMvc.perform(get("/api/v1/editor-images/ACME/2026/12/bad.svg"))
                .andExpect(status().isNotFound());
    }
}
