import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Checkbox,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Folder } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { extractApiErrorMessage } from '../../services/api/errorMessage';
import {
  createArchiveFolder,
  deleteArchiveFile,
  deleteArchiveFolder,
  listArchiveFiles,
  listArchiveFolders,
  moveArchiveItems,
  renameArchiveFolder,
} from '../../services/archive/archiveService';
import { ConfirmDialog } from '../../shared/components/feedback/ConfirmDialog';
import { useAuthStore } from '../../shared/store/authStore';
import { buildBreadcrumb, buildFolderTree, childFolders, collectDescendantIds } from './archiveTree';
import { uploadArchiveFiles } from './archiveUpload';
import { downloadArchiveFiles, toggleAllFiles } from './archiveDownload';
import { ArchiveMoveDialog } from './components/ArchiveMoveDialog';
import { FolderNameDialog } from './components/FolderNameDialog';
import { FolderTree } from './components/FolderTree';

type Dialog = 'none' | 'create' | 'rename' | 'move' | 'delete';

// 목록의 크기 표시 (B, KB, MB)
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

export function ArchivePage() {
  const queryClient = useQueryClient();
  const isAdmin = useAuthStore((state) => state.role !== 'TENANT_USER');
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [checkedFolders, setCheckedFolders] = useState<Set<number>>(new Set());
  const [checkedFiles, setCheckedFiles] = useState<Set<number>>(new Set());
  const [dialog, setDialog] = useState<Dialog>('none');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const foldersQuery = useQuery({ queryKey: ['archive', 'folders'], queryFn: listArchiveFolders });
  const filesQuery = useQuery({
    queryKey: ['archive', 'files', currentId],
    queryFn: () => listArchiveFiles(currentId),
  });
  const folders = useMemo(() => foldersQuery.data ?? [], [foldersQuery.data]);
  const files = filesQuery.data ?? [];
  const tree = useMemo(() => buildFolderTree(folders), [folders]);
  const breadcrumb = buildBreadcrumb(folders, currentId);
  const subFolders = childFolders(folders, currentId);
  const currentFolder = breadcrumb[breadcrumb.length - 1];

  const selectedFiles = files.filter((file) => checkedFiles.has(file.fileId));
  const selectedCount = checkedFolders.size + checkedFiles.size;
  // 삭제: 파일은 본인 것(또는 관리자), 폴더는 관리자만
  const canDelete =
    selectedCount > 0 &&
    selectedFiles.every((file) => file.canDelete) &&
    (checkedFolders.size === 0 || isAdmin);

  const openFolder = (folderId: number | null) => {
    setCurrentId(folderId);
    setCheckedFolders(new Set());
    setCheckedFiles(new Set());
  };

  const toggle = (set: Set<number>, id: number) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  // 서버 작업 실행 후 목록 갱신, 실패 시 서버 메시지 표시
  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
      setDialog('none');
      setCheckedFolders(new Set());
      setCheckedFiles(new Set());
      await queryClient.invalidateQueries({ queryKey: ['archive'] });
    } catch (caught) {
      setError(extractApiErrorMessage(caught, fallback));
    } finally {
      setBusy(false);
    }
  };

  // 다운로드 버튼과 행 더블클릭이 같이 쓴다. 받는 동안 버튼을 막고, 체크와 목록은 그대로 둔다
  const download = async (fileIds: number[]) => {
    setBusy(true);
    setError('');
    try {
      await downloadArchiveFiles(fileIds);
    } catch (caught) {
      setError(extractApiErrorMessage(caught, '다운로드에 실패했습니다.'));
    } finally {
      setBusy(false);
    }
  };

  const deleteSelected = () =>
    run(async () => {
      for (const fileId of checkedFiles) await deleteArchiveFile(fileId);
      for (const folderId of checkedFolders) await deleteArchiveFolder(folderId);
    }, '삭제에 실패했습니다.');

  return (
    <Stack spacing={2}>
      <Typography variant="h5">자료실</Typography>
      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
        <Paper variant="outlined" sx={{ width: 260, flexShrink: 0, maxHeight: '70vh', overflow: 'auto' }}>
          <FolderTree nodes={tree} selectedId={currentId} onSelect={openFolder} />
        </Paper>

        <Paper variant="outlined" sx={{ flex: 1, minWidth: 0, p: 2 }}>
          <Breadcrumbs sx={{ mb: 1 }}>
            <Link component="button" underline="hover" onClick={() => openFolder(null)}>
              자료실
            </Link>
            {breadcrumb.map((folder) => (
              <Link key={folder.folderId} component="button" underline="hover" onClick={() => openFolder(folder.folderId)}>
                {folder.folderName}
              </Link>
            ))}
          </Breadcrumbs>

          <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
            <Button variant="outlined" onClick={() => setDialog('create')}>
              새 폴더
            </Button>
            <Button variant="outlined" disabled={currentId === null} onClick={() => setDialog('rename')}>
              이름 변경
            </Button>
            <Button variant="contained" disabled={busy} onClick={() => fileInputRef.current?.click()}>
              업로드
            </Button>
            <Button
              variant="outlined"
              disabled={busy || selectedFiles.length === 0}
              onClick={() => void download(selectedFiles.map((file) => file.fileId))}
            >
              다운로드
            </Button>
            <Button variant="outlined" disabled={selectedCount === 0} onClick={() => setDialog('move')}>
              이동
            </Button>
            <Button variant="outlined" color="error" disabled={!canDelete} onClick={() => setDialog('delete')}>
              삭제
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              onChange={(event) => {
                const picked = Array.from(event.target.files ?? []);
                event.target.value = '';
                if (picked.length > 0) {
                  void run(() => uploadArchiveFiles(currentId, picked), '업로드에 실패했습니다.');
                }
              }}
            />
          </Stack>

          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    disabled={files.length === 0}
                    checked={files.length > 0 && selectedFiles.length === files.length}
                    indeterminate={selectedFiles.length > 0 && selectedFiles.length < files.length}
                    onChange={() => setCheckedFiles((set) => toggleAllFiles(set, files.map((file) => file.fileId)))}
                    slotProps={{ input: { 'aria-label': '파일 전체 선택' } }}
                  />
                </TableCell>
                <TableCell>이름</TableCell>
                <TableCell align="right">크기</TableCell>
                <TableCell>올린 날짜</TableCell>
                <TableCell>올린이</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {subFolders.map((folder) => (
                <TableRow key={`folder-${folder.folderId}`} hover onDoubleClick={() => openFolder(folder.folderId)}>
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      checked={checkedFolders.has(folder.folderId)}
                      onChange={() => setCheckedFolders((set) => toggle(set, folder.folderId))}
                    />
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Folder size={16} />
                      <span>{folder.folderName}</span>
                    </Stack>
                  </TableCell>
                  <TableCell align="right">-</TableCell>
                  <TableCell>-</TableCell>
                  <TableCell>-</TableCell>
                </TableRow>
              ))}
              {files.map((file) => (
                <TableRow key={`file-${file.fileId}`} hover onDoubleClick={() => void download([file.fileId])}>
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      checked={checkedFiles.has(file.fileId)}
                      onChange={() => setCheckedFiles((set) => toggle(set, file.fileId))}
                    />
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <FileText size={16} />
                      <span>{file.fileName}</span>
                    </Stack>
                  </TableCell>
                  <TableCell align="right">{formatSize(file.fileSize)}</TableCell>
                  <TableCell>{file.createdAt}</TableCell>
                  <TableCell>{file.createdByName ?? '-'}</TableCell>
                </TableRow>
              ))}
              {subFolders.length === 0 && files.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ color: 'text.secondary', py: 4 }}>
                    {filesQuery.isLoading ? '불러오는 중입니다.' : '비어 있는 폴더입니다.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      </Box>

      <FolderNameDialog
        open={dialog === 'create'}
        title="새 폴더"
        loading={busy}
        onClose={() => setDialog('none')}
        onSubmit={(name) => void run(() => createArchiveFolder(currentId, name), '폴더를 만들지 못했습니다.')}
      />
      <FolderNameDialog
        open={dialog === 'rename'}
        title="폴더 이름 변경"
        initialName={currentFolder?.folderName}
        loading={busy}
        onClose={() => setDialog('none')}
        onSubmit={(name) => {
          if (currentId !== null) {
            void run(() => renameArchiveFolder(currentId, name), '이름을 바꾸지 못했습니다.');
          }
        }}
      />
      <ArchiveMoveDialog
        open={dialog === 'move'}
        tree={tree}
        disabledIds={collectDescendantIds(folders, [...checkedFolders])}
        loading={busy}
        onClose={() => setDialog('none')}
        onSubmit={(targetFolderId) =>
          void run(
            () =>
              moveArchiveItems({
                fileIds: [...checkedFiles],
                folderIds: [...checkedFolders],
                targetFolderId,
              }),
            '이동하지 못했습니다.',
          )
        }
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        title="삭제"
        description={`선택한 ${selectedCount}개 항목을 삭제할까요?`}
        confirmText="삭제"
        confirmColor="error"
        loading={busy}
        onConfirm={() => void deleteSelected()}
        onClose={() => setDialog('none')}
      />
    </Stack>
  );
}