import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { useState } from 'react';

type FolderNameDialogProps = {
  open: boolean;
  title: string;
  initialName?: string;
  loading?: boolean;
  onSubmit: (folderName: string) => void;
  onClose: () => void;
};

// 새 폴더, 폴더 이름 변경 입력 다이얼로그
export function FolderNameDialog({ open, title, initialName = '', loading, onSubmit, onClose }: FolderNameDialogProps) {
  const [name, setName] = useState(initialName);
  const trimmed = name.trim();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ transition: { onEnter: () => setName(initialName) } }}
    >
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          margin="dense"
          label="폴더명"
          value={name}
          inputProps={{ maxLength: 100 }}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && trimmed) onSubmit(trimmed);
          }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>취소</Button>
        <Button variant="contained" disabled={!trimmed || loading} onClick={() => onSubmit(trimmed)}>
          저장
        </Button>
      </DialogActions>
    </Dialog>
  );
}