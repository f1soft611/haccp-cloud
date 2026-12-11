import type { ArchiveFolder } from '../../services/archive/archiveService';

export type ArchiveFolderNode = ArchiveFolder & { children: ArchiveFolderNode[] };

// 평면 폴더 목록 → 트리. 부모가 목록에 없으면(삭제 등) 최상위로 올린다
export function buildFolderTree(folders: ArchiveFolder[]): ArchiveFolderNode[] {
  const nodes = new Map<number, ArchiveFolderNode>();
  folders.forEach((folder) => nodes.set(folder.folderId, { ...folder, children: [] }));
  const roots: ArchiveFolderNode[] = [];
  nodes.forEach((node) => {
    const parent = node.parentFolderId == null ? undefined : nodes.get(node.parentFolderId);
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

// 선택한 폴더와 그 하위 폴더 id 전부 (이동 다이얼로그 비활성화용)
export function collectDescendantIds(folders: ArchiveFolder[], rootIds: number[]): Set<number> {
  const result = new Set<number>(rootIds);
  let added = true;
  while (added) {
    added = false;
    folders.forEach((folder) => {
      if (folder.parentFolderId != null && result.has(folder.parentFolderId) && !result.has(folder.folderId)) {
        result.add(folder.folderId);
        added = true;
      }
    });
  }
  return result;
}

// 최상위부터 현재 폴더까지 경로 (null = 최상위라 빈 배열)
export function buildBreadcrumb(folders: ArchiveFolder[], folderId: number | null): ArchiveFolder[] {
  const byId = new Map(folders.map((folder) => [folder.folderId, folder]));
  const path: ArchiveFolder[] = [];
  let current = folderId == null ? undefined : byId.get(folderId);
  while (current && !path.includes(current)) {
    path.unshift(current);
    current = current.parentFolderId == null ? undefined : byId.get(current.parentFolderId);
  }
  return path;
}

// 바로 아래 폴더 (목록 화면용, null = 최상위)
export function childFolders(folders: ArchiveFolder[], folderId: number | null): ArchiveFolder[] {
  return folders.filter((folder) => (folder.parentFolderId ?? null) === folderId);
}