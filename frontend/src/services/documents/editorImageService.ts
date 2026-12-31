import { apiClient } from '../api/apiClient';

const MAX_EDITOR_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

// 용도: 서버가 허용하는 에디터 이미지 형식 (svg 는 공개 URL 에서 스크립트 위험으로 제외)
export const EDITOR_IMAGE_CONTENT_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/bmp',
]);

type PresignEnvelope = {
  result?: {
    uploadUrl?: string;
    imageUrl?: string;
  };
};

// 에디터에 넣을 이미지 파일의 형식과 크기를 업로드 전에 검사한다
export function validateEditorImageFile(
  file: Pick<File, 'type' | 'size'>,
): { ok: true } | { ok: false; message: string } {
  if (!EDITOR_IMAGE_CONTENT_TYPES.has(String(file.type || '').toLowerCase())) {
    return { ok: false, message: 'png, jpg, gif, webp, bmp 이미지만 넣을 수 있습니다.' };
  }

  if (file.size <= 0 || file.size > MAX_EDITOR_IMAGE_SIZE_BYTES) {
    return { ok: false, message: '이미지는 5MB 이하 파일만 넣을 수 있습니다.' };
  }

  return { ok: true };
}

// 에디터 이미지를 MinIO 에 직접 올리고 본문에 넣을 고정 URL 을 돌려준다
export async function uploadEditorImage(file: File): Promise<string> {
  const validation = validateEditorImageFile(file);
  if (!validation.ok) {
    throw new Error(validation.message);
  }

  const { data } = await apiClient.post<PresignEnvelope>(
    '/v1/editor-images/presign-upload',
    { contentType: file.type, size: file.size },
  );
  const uploadUrl = data?.result?.uploadUrl;
  const imageUrl = data?.result?.imageUrl;
  if (!uploadUrl || !imageUrl) {
    throw new Error('이미지 업로드 주소를 받지 못했습니다.');
  }

  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });
  if (!response.ok) {
    throw new Error('이미지 업로드에 실패했습니다.');
  }

  return imageUrl;
}
