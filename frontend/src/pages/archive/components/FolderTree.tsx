import { Collapse, List, ListItemButton, ListItemText } from '@mui/material';
import { ChevronDown, ChevronRight, Folder, FolderRoot } from 'lucide-react';
import { useState } from 'react';
import type { ArchiveFolderNode } from '../archiveTree';

type FolderTreeProps = {
  nodes: ArchiveFolderNode[];
  selectedId: number | null;
  onSelect: (folderId: number | null) => void;
  disabledIds?: Set<number>;
};

// 폴더 트리. 맨 위 "자료실" 노드가 최상위(null) 를 뜻한다
export function FolderTree({ nodes, selectedId, onSelect, disabledIds }: FolderTreeProps) {
  return (
    <List dense disablePadding>
      <ListItemButton selected={selectedId === null} onClick={() => onSelect(null)}>
        <FolderRoot size={16} style={{ marginRight: 8 }} />
        <ListItemText primary="자료실" />
      </ListItemButton>
      {nodes.map((node) => (
        <FolderTreeItem
          key={node.folderId}
          node={node}
          depth={1}
          selectedId={selectedId}
          onSelect={onSelect}
          disabledIds={disabledIds}
        />
      ))}
    </List>
  );
}

type FolderTreeItemProps = Omit<FolderTreeProps, 'nodes'> & { node: ArchiveFolderNode; depth: number };

function FolderTreeItem({ node, depth, selectedId, onSelect, disabledIds }: FolderTreeItemProps) {
  const [open, setOpen] = useState(true);
  const hasChildren = node.children.length > 0;
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <>
      <ListItemButton
        sx={{ pl: 1 + depth * 2 }}
        selected={selectedId === node.folderId}
        disabled={disabledIds?.has(node.folderId)}
        onClick={() => onSelect(node.folderId)}
      >
        <Chevron
          size={14}
          style={{ marginRight: 4, visibility: hasChildren ? 'visible' : 'hidden' }}
          onClick={(event) => {
            event.stopPropagation();
            setOpen((value) => !value);
          }}
        />
        <Folder size={16} style={{ marginRight: 8 }} />
        <ListItemText primary={node.folderName} />
      </ListItemButton>
      {hasChildren && (
        <Collapse in={open} unmountOnExit>
          {node.children.map((child) => (
            <FolderTreeItem
              key={child.folderId}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
              disabledIds={disabledIds}
            />
          ))}
        </Collapse>
      )}
    </>
  );
}