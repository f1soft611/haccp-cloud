import { apiClient } from '../api/apiClient';

export type ArchiveFolder = {
  folderId: number;
  parentFolderId: number | null;
  folderName: string;
  sortOrder: number;
};

export type ArchiveFile = {
  fileId: number;
  folderId: number | null;
  fileName: string;
  fileExt: string;
  fileSize: number;
  createdBy: number;
  createdByName: string | null;
  createdAt: string;
  canDelete: boolean;
};

export type ArchiveUploadItem = {
  fileName: string;
  contentType: string;
  fileSize: number;
  objectKey?: string;
};

export type ArchivePresignedItem = {
  objectKey: string;
  uploadUrl: string;
  requiredHeaders: Record<string, string>;
};

type ResultEnvelope<T> = { result?: T };

const BASE = '/v1/archive';

export async function listArchiveFolders(): Promise<ArchiveFolder[]> {
  const { data } = await apiClient.get<ResultEnvelope<{ items: ArchiveFolder[] }>>(`${BASE}/folders`);
  return data?.result?.items ?? [];
}

export async function listArchiveFiles(folderId: number | null): Promise<ArchiveFile[]> {
  const { data } = await apiClient.get<ResultEnvelope<{ items: ArchiveFile[] }>>(`${BASE}/files`, {
    params: folderId == null ? undefined : { folderId },
  });
  return data?.result?.items ?? [];
}

export async function createArchiveFolder(parentFolderId: number | null, folderName: string): Promise<void> {
  await apiClient.post(`${BASE}/folders`, { parentFolderId, folderName });
}

export async function renameArchiveFolder(folderId: number, folderName: string): Promise<void> {
  await apiClient.put(`${BASE}/folders/${folderId}`, { folderName });
}

export async function deleteArchiveFolder(folderId: number): Promise<void> {
  await apiClient.delete(`${BASE}/folders/${folderId}`);
}

export async function presignArchiveUpload(
  folderId: number | null,
  items: ArchiveUploadItem[],
): Promise<ArchivePresignedItem[]> {
  const { data } = await apiClient.post<ResultEnvelope<{ items: ArchivePresignedItem[] }>>(
    `${BASE}/files/presign-upload`,
    { folderId, items },
  );
  return data?.result?.items ?? [];
}

export async function completeArchiveUpload(folderId: number | null, items: ArchiveUploadItem[]): Promise<void> {
  await apiClient.post(`${BASE}/files/complete`, { folderId, items });
}

export async function getArchiveDownloadUrl(fileId: number): Promise<string> {
  const { data } = await apiClient.get<ResultEnvelope<{ downloadUrl: string }>>(
    `${BASE}/files/${fileId}/download`,
  );
  return data?.result?.downloadUrl ?? '';
}

export async function deleteArchiveFile(fileId: number): Promise<void> {
  await apiClient.delete(`${BASE}/files/${fileId}`);
}

export async function moveArchiveItems(payload: {
  fileIds: number[];
  folderIds: number[];
  targetFolderId: number | null;
}): Promise<void> {
  await apiClient.post(`${BASE}/move`, payload);
}