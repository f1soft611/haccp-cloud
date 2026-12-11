import { getArchiveDownloadUrl } from '../../services/archive/archiveService';

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// 선택한 파일을 presigned URL 로 하나씩 내려받는다.
// 여러 파일일 때 await 뒤의 window.open 은 팝업 차단에 걸리므로 숨긴 a 태그를 click 한다.
export async function downloadArchiveFiles(
  fileIds: number[],
  getUrl: (fileId: number) => Promise<string> = getArchiveDownloadUrl,
  wait: (ms: number) => Promise<void> = sleep,
): Promise<void> {
  for (const [index, fileId] of fileIds.entries()) {
    // ponytail: 연속 click 을 브라우저가 무시하지 않게 300ms 간격, 그래도 빠지면 간격을 늘린다
    if (index > 0) await wait(300);
    const url = await getUrl(fileId);
    if (!url) throw new Error('다운로드 주소를 받지 못했습니다.');
    const link = document.createElement('a');
    link.href = url;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}

// 헤더 전체 선택: 현재 폴더 파일이 전부 체크돼 있으면 모두 해제, 아니면 전부 체크 (폴더는 대상 아님)
export function toggleAllFiles(checked: Set<number>, fileIds: number[]): Set<number> {
  const allChecked = fileIds.length > 0 && fileIds.every((id) => checked.has(id));
  return allChecked ? new Set() : new Set(fileIds);
}