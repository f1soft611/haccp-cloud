import {
  completeArchiveUpload,
  presignArchiveUpload,
  type ArchiveUploadItem,
} from '../../services/archive/archiveService.ts';

// presign → MinIO 직접 PUT → complete 순서로 자료실에 파일을 올린다
export async function uploadArchiveFiles(folderId: number | null, files: File[]): Promise<void> {
  const items: ArchiveUploadItem[] = files.map((file) => ({
    fileName: file.name,
    contentType: file.type || 'application/octet-stream',
    fileSize: file.size,
  }));
  const presigned = await presignArchiveUpload(folderId, items);

  await Promise.all(
    presigned.map(async (target, index) => {
      const response = await fetch(target.uploadUrl, {
        method: 'PUT',
        body: files[index],
        headers: target.requiredHeaders,
      });
      if (!response.ok) {
        throw new Error(`${files[index].name} 업로드에 실패했습니다.`);
      }
    }),
  );

  await completeArchiveUpload(
    folderId,
    items.map((item, index) => ({ ...item, objectKey: presigned[index].objectKey })),
  );
}