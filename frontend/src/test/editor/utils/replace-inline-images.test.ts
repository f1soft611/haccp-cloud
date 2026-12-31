import { describe, expect, it, vi } from 'vitest';
import type { JSONContent } from '@tiptap/core';
import { replaceInlineImages } from '../../../editor/utils/replaceInlineImages';

vi.mock('../../../services/documents/editorImageService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../services/documents/editorImageService')>()),
  uploadEditorImage: vi.fn(),
}));

const PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';
const SVG_DATA_URL = 'data:image/svg+xml;base64,PHN2Zy8+';

function docWith(...srcs: string[]): JSONContent {
  return {
    type: 'doc',
    content: srcs.map((src) => ({ type: 'image', attrs: { src, alt: '이미지' } })),
  };
}

describe('replaceInlineImages', () => {
  it('data: 이미지만 업로드하고 JSON 과 HTML 의 src 를 바꾼다', async () => {
    const upload = vi.fn().mockResolvedValue('/haccp-cloud/api/v1/editor-images/A/2026/12/x.png');
    const html = `<img src="${PNG_DATA_URL}"><img src="/keep.png">`;

    const result = await replaceInlineImages(docWith(PNG_DATA_URL, '/keep.png'), html, upload);

    expect(upload).toHaveBeenCalledTimes(1);
    const uploadedFile = upload.mock.calls[0][0] as File;
    expect(uploadedFile.type).toBe('image/png');
    expect(result.content.content?.[0].attrs?.src).toBe(
      '/haccp-cloud/api/v1/editor-images/A/2026/12/x.png',
    );
    expect(result.content.content?.[1].attrs?.src).toBe('/keep.png');
    expect(result.html).toBe(
      '<img src="/haccp-cloud/api/v1/editor-images/A/2026/12/x.png"><img src="/keep.png">',
    );
  });

  it('같은 data: 값은 한 번만 업로드한다', async () => {
    const upload = vi.fn().mockResolvedValue('/u.png');

    await replaceInlineImages(docWith(PNG_DATA_URL, PNG_DATA_URL), '', upload);

    expect(upload).toHaveBeenCalledTimes(1);
  });

  it('문서필드 이미지 노드와 중첩 노드도 찾는다', async () => {
    const upload = vi.fn().mockResolvedValue('/u.png');
    const content: JSONContent = {
      type: 'doc',
      content: [
        {
          type: 'table',
          content: [{ type: 'documentFieldImage', attrs: { src: PNG_DATA_URL } }],
        },
      ],
    };

    const result = await replaceInlineImages(content, '', upload);

    expect(result.content.content?.[0].content?.[0].attrs?.src).toBe('/u.png');
  });

  it('svg data: 이미지는 업로드하지 않고 그대로 둔다', async () => {
    const upload = vi.fn();
    const content = docWith(SVG_DATA_URL);

    const result = await replaceInlineImages(content, '', upload);

    expect(upload).not.toHaveBeenCalled();
    expect(result.content).toBe(content);
  });

  it('5MB 를 넘는 data: 이미지는 업로드하지 않고 원인을 알린다', async () => {
    const upload = vi.fn();
    const bigDataUrl = `data:image/png;base64,${'A'.repeat(Math.ceil(((5 * 1024 * 1024 + 3) * 4) / 3))}`;

    await expect(replaceInlineImages(docWith(bigDataUrl), '', upload)).rejects.toThrow(
      '이미지는 5MB 이하 파일만 넣을 수 있습니다. 해당 이미지를 지우고 첨부파일로 올려 주세요.',
    );
    expect(upload).not.toHaveBeenCalled();
  });

  it('업로드가 실패하면 예외를 던진다', async () => {
    const upload = vi.fn().mockRejectedValue(new Error('boom'));

    await expect(replaceInlineImages(docWith(PNG_DATA_URL), '', upload)).rejects.toThrow(
      '이미지 업로드에 실패했습니다. 다시 시도해 주세요.',
    );
  });
});
