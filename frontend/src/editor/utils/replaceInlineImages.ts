import type { JSONContent } from '@tiptap/core';
import {
  uploadEditorImage,
  validateEditorImageFile,
} from '../../services/documents/editorImageService';

const IMAGE_NODE_TYPES = new Set(['image', 'documentFieldImage']);

// 용도: 업로드 대상 data: 이미지 (svg 는 서버가 받지 않으므로 그대로 둔다)
const UPLOADABLE_DATA_URL_PATTERN = /^data:image\/(png|jpeg|gif|webp|bmp);base64,/i;

// 본문 JSON 을 훑어 업로드 대상 data: 이미지 src 를 모은다
function collectUploadableDataUrls(node: JSONContent, found: Set<string>): void {
  const src = node.attrs?.src;
  if (
    IMAGE_NODE_TYPES.has(node.type ?? '') &&
    typeof src === 'string' &&
    UPLOADABLE_DATA_URL_PATTERN.test(src)
  ) {
    found.add(src);
  }
  node.content?.forEach((child) => collectUploadableDataUrls(child, found));
}

// 본문 JSON 의 src 중 변환 대상인 값을 업로드된 URL 로 바꾼 새 노드를 만든다
function replaceNodeSrc(node: JSONContent, urlByDataUrl: Map<string, string>): JSONContent {
  const src = node.attrs?.src;
  const nextNode: JSONContent = { ...node };
  if (typeof src === 'string' && urlByDataUrl.has(src)) {
    nextNode.attrs = { ...node.attrs, src: urlByDataUrl.get(src) };
  }
  if (node.content) {
    nextNode.content = node.content.map((child) => replaceNodeSrc(child, urlByDataUrl));
  }
  return nextNode;
}

// data: URL 을 업로드 가능한 File 로 바꾼다
function dataUrlToFile(dataUrl: string, index: number): File {
  const [header, base64 = ''] = dataUrl.split(',', 2);
  const mimeType = /^data:([^;,]+)/i.exec(header)?.[1]?.toLowerCase() ?? 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const extension = mimeType.split('/')[1] ?? 'png';
  return new File([bytes], `inline-image-${index}.${extension}`, { type: mimeType });
}

// 저장 직전 본문에 남은 base64(data:) 이미지를 업로드하고 JSON, HTML 의 src 를 고정 URL 로 바꾼다
export async function replaceInlineImages(
  content: JSONContent,
  html: string,
  upload: (file: File) => Promise<string> = uploadEditorImage,
): Promise<{ content: JSONContent; html: string }> {
  const dataUrls = new Set<string>();
  collectUploadableDataUrls(content, dataUrls);
  if (dataUrls.size === 0) {
    return { content, html };
  }

  const urlByDataUrl = new Map<string, string>();
  let index = 0;
  for (const dataUrl of dataUrls) {
    let file: File;
    try {
      file = dataUrlToFile(dataUrl, index);
    } catch (error) {
      throw new Error('이미지 업로드에 실패했습니다. 다시 시도해 주세요.', { cause: error });
    }

    // 다시 시도해도 안 되는 경우(5MB 초과 등)는 원인과 해결 방법을 그대로 알린다
    const validation = validateEditorImageFile(file);
    if (!validation.ok) {
      throw new Error(`${validation.message} 해당 이미지를 지우고 첨부파일로 올려 주세요.`);
    }

    try {
      urlByDataUrl.set(dataUrl, await upload(file));
    } catch (error) {
      throw new Error('이미지 업로드에 실패했습니다. 다시 시도해 주세요.', { cause: error });
    }
    index += 1;
  }

  let nextHtml = html;
  urlByDataUrl.forEach((url, dataUrl) => {
    nextHtml = nextHtml.split(dataUrl).join(url);
  });

  return { content: replaceNodeSrc(content, urlByDataUrl), html: nextHtml };
}
