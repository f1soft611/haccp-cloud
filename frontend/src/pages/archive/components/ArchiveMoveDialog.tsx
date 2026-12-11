import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { useState } from 'react';
import type { ArchiveFolderNode } from '../archiveTree';
import { FolderTree } from './FolderTree.tsx';

type ArchiveMoveDialogProps = {
  open: boolean;
  tree: ArchiveFolderNode[];
  disabledIds: Set<number>;
  loading?: boolean;
  onSubmit: (targetFolderId: number | null) => void;
  onClose: () => void;
};

// 이동 대상 폴더 선택. 옮기는 폴더 자신과 하위 폴더는 고를 수 없다
export function ArchiveMoveDialog({ open, tree, disabledIds, loading, onSubmit, onClose }: ArchiveMoveDialogProps) {
  const [target, setTarget] = useState<number | null | undefined>(undefined);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ transition: { onEnter: () => setTarget(undefined) } }}
    >
      <DialogTitle>이동할 폴더 선택</DialogTitle>
      <DialogContent dividers sx={{ maxHeight: 400 }}>
        <FolderTree
          nodes={tree}
          selectedId={target === undefined ? -1 : target}
          onSelect={setTarget}
          disabledIds={disabledIds}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>취소</Button>
        <Button variant="contained" disabled={target === undefined || loading} onClick={() => onSubmit(target ?? null)}>
          여기로 이동
        </Button>
      </DialogActions>
    </Dialog>
  );
}