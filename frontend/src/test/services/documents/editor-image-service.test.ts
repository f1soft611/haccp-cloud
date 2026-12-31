import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../../services/api/apiClient';
import {
  uploadEditorImage,
  validateEditorImageFile,
} from '../../../services/documents/editorImageService';

vi.mock('../../../services/api/apiClient', () => ({
  apiClient: { post: vi.fn() },
}));

afterEach(() => {
  vi.mocked(apiClient.post).mockReset();
  vi.unstubAllGlobals();
});

describe('editorImageService', () => {
  it('presign 받은 uploadUrl 로 PUT 하고 imageUrl 을 돌려준다', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: {
        result: {
          uploadUrl: 'https://minio/put',
          imageUrl: '/haccp-cloud/api/v1/editor-images/ACME/2026/12/a.png',
        },
      },
    });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    const file = new File(['abc'], 'a.png', { type: 'image/png' });

    const url = await uploadEditorImage(file);

    expect(apiClient.post).toHaveBeenCalledWith(
      '/v1/editor-images/presign-upload',
      { contentType: 'image/png', size: 3 },
    );
    expect(fetchMock).toHaveBeenCalledWith('https://minio/put', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png' },
      body: file,
    });
    expect(url).toBe('/haccp-cloud/api/v1/editor-images/ACME/2026/12/a.png');
  });

  it('MinIO PUT 이 실패하면 예외를 던진다', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { result: { uploadUrl: 'https://minio/put', imageUrl: '/x.png' } },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));

    await expect(
      uploadEditorImage(new File(['abc'], 'a.png', { type: 'image/png' })),
    ).rejects.toThrow('이미지 업로드에 실패했습니다.');
  });

  it('SVG 는 거부한다', () => {
    expect(validateEditorImageFile({ type: 'image/svg+xml', size: 10 })).toEqual({
      ok: false,
      message: 'png, jpg, gif, webp, bmp 이미지만 넣을 수 있습니다.',
    });
  });

  it('5MB 초과는 거부한다', () => {
    expect(
      validateEditorImageFile({ type: 'image/png', size: 5 * 1024 * 1024 + 1 }),
    ).toEqual({ ok: false, message: '이미지는 5MB 이하 파일만 넣을 수 있습니다.' });
  });
});
