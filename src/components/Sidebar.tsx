import { useState } from 'react';
import {
  ChevronDown, ChevronRight, Folder, FileCode, FileText, File, FolderOpen,
  FilePlus, FolderPlus, Pencil, Trash2, SplitSquareHorizontal, Copy, ClipboardCopy, ExternalLink
} from 'lucide-react';
import type { FileNode, Peer } from '../types';
import { ContextMenu, type MenuItem } from './ContextMenu';
import { NewFileDialog } from './NewFileDialog';

type Props = {
  tree: FileNode | null;
  peers: Peer[];
  activePath: string | null;
  onOpen: (node: FileNode) => void;
  onOpenToSide: (node: FileNode) => void;
  onOpenFolder: () => void;
  onCreateFile: (folderPath: string, name: string) => void;
  onCreateFolder: (folderPath: string, name: string) => void;
  onRename: (path: string, newName: string) => void;
  onDelete: (path: string, isFolder: boolean) => void;
  onDuplicate: (path: string) => void;
};

type MenuTarget = { node: FileNode; x: number; y: number } | null;

function fileIcon(node: FileNode) {
  if (node.kind === 'folder') return Folder;
  if (node.language === 'markdown') return FileText;
  if (node.language === 'typescript' || node.language === 'json' || node.language === 'javascript') return FileCode;
  return File;
}

function TreeNode({
  node,
  depth,
  activePath,
  initiallyOpen,
  onOpen,
  onContextMenu
}: {
  node: FileNode;
  depth: number;
  activePath: string | null;
  initiallyOpen: boolean;
  onOpen: (node: FileNode) => void;
  onContextMenu: (node: FileNode, x: number, y: number) => void;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const Icon = fileIcon(node);
  const isActive = node.path === activePath;
  const isFolder = node.kind === 'folder';

  const handleClick = () => {
    if (isFolder) setOpen(!open);
    else onOpen(node);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    onContextMenu(node, e.clientX, e.clientY);
  };

  return (
    <div>
      <div
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        className={`flex items-center gap-1.5 py-0.5 cursor-pointer text-xs transition-colors ${
          isActive
            ? 'bg-cera-info/15 border-l-2 border-cera-info text-cera-text'
            : 'border-l-2 border-transparent text-cera-text-secondary hover:text-cera-text'
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {isFolder ? (
          open ? <ChevronDown size={12} /> : <ChevronRight size={12} />
        ) : (
          <span className="w-3" />
        )}
        <Icon size={13} className={isFolder ? 'text-cera-warning' : 'text-cera-info'} />
        <span className="font-mono">{node.name}</span>
      </div>
      {isFolder && open && node.children?.map((child) => (
        <TreeNode
          key={child.path}
          node={child}
          depth={depth + 1}
          activePath={activePath}
          initiallyOpen={false}
          onOpen={onOpen}
          onContextMenu={onContextMenu}
        />
      ))}
    </div>
  );
}

export function Sidebar({
  tree,
  peers,
  activePath,
  onOpen,
  onOpenToSide,
  onOpenFolder,
  onCreateFile,
  onCreateFolder,
  onRename,
  onDelete,
  onDuplicate
}: Props) {
  const [menu, setMenu] = useState<MenuTarget>(null);
  const [dialog, setDialog] = useState<{ mode: 'file' | 'folder'; parentPath: string } | null>(null);

  const handleContextMenu = (node: FileNode, x: number, y: number) => {
    setMenu({ node, x, y });
  };

  const openCreate = (mode: 'file' | 'folder', parentPath: string) => {
    setDialog({ mode, parentPath });
  };

  const menuItems = (node: FileNode): MenuItem[] => {
    const isFolder = node.kind === 'folder';
    const items: MenuItem[] = [];

    if (!isFolder) {
      items.push({
        id: 'open',
        label: 'Open',
        icon: ExternalLink,
        onClick: () => onOpen(node)
      });
      items.push({
        id: 'open-side',
        label: 'Open to side',
        icon: SplitSquareHorizontal,
        onClick: () => onOpenToSide(node)
      });
      items.push({ id: 'sep0', separator: true, label: '' });
    }

    if (isFolder) {
      items.push({
        id: 'new-file',
        label: 'New file',
        icon: FilePlus,
        onClick: () => openCreate('file', node.path)
      });
      items.push({
        id: 'new-folder',
        label: 'New folder',
        icon: FolderPlus,
        onClick: () => openCreate('folder', node.path)
      });
      items.push({ id: 'sep1', separator: true, label: '' });
    }

    items.push({
      id: 'copy-path',
      label: 'Copy path',
      icon: ClipboardCopy,
      onClick: () => {
        navigator.clipboard?.writeText(node.path).catch(() => {});
      }
    });

    if (!isFolder) {
      items.push({
        id: 'duplicate',
        label: 'Duplicate',
        icon: Copy,
        onClick: () => onDuplicate(node.path)
      });
    }

    items.push({ id: 'sep2', separator: true, label: '' });

    items.push({
      id: 'rename',
      label: 'Rename',
      icon: Pencil,
      onClick: () => {
        const newName = window.prompt('New name', node.name);
        if (newName && newName !== node.name) onRename(node.path, newName);
      }
    });
    items.push({
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      danger: true,
      onClick: () => {
        if (window.confirm(`Delete ${node.name}?`)) onDelete(node.path, isFolder);
      }
    });
    return items;
  };

  return (
    <aside className="w-52 bg-cera-surface border-r border-cera-border flex flex-col py-3 overflow-y-auto">
      <div className="px-3 pb-1.5 flex items-center justify-between text-cera-text-muted tracking-wider" style={{ fontSize: '10px' }}>
        <span>EXPLORER</span>
        <div className="flex items-center gap-2">
          {tree && (
            <>
              <button
                aria-label="New file"
                onClick={() => openCreate('file', tree.path)}
                className="text-cera-text-muted hover:text-cera-accent cursor-pointer transition-colors"
              >
                <FilePlus size={12} />
              </button>
              <button
                aria-label="New folder"
                onClick={() => openCreate('folder', tree.path)}
                className="text-cera-text-muted hover:text-cera-accent cursor-pointer transition-colors"
              >
                <FolderPlus size={12} />
              </button>
            </>
          )}
          <button
            aria-label="Open folder"
            onClick={onOpenFolder}
            className="text-cera-text-muted hover:text-cera-accent cursor-pointer transition-colors"
          >
            <FolderOpen size={12} />
          </button>
        </div>
      </div>
      {tree ? (
        <TreeNode
          node={tree}
          depth={0}
          activePath={activePath}
          initiallyOpen
          onOpen={onOpen}
          onContextMenu={handleContextMenu}
        />
      ) : (
        <div className="px-3 py-2 text-cera-text-muted" style={{ fontSize: '11px' }}>
          No folder open
        </div>
      )}

      <div className="mt-4 px-3 pb-1.5 text-cera-text-muted tracking-wider" style={{ fontSize: '10px' }}>
        COLLABORATORS · {peers.length}
      </div>
      <div className="px-3 flex flex-col gap-1.5">
        {peers.map((p) => (
          <div key={p.id} className="flex items-center gap-2 text-xs">
            <span
              className="w-[18px] h-[18px] rounded-full flex items-center justify-center font-medium"
              style={{ background: p.color, color: '#1A1612', fontSize: '10px' }}
            >
              {p.nick[0].toUpperCase()}
            </span>
            <span className="text-cera-text-secondary">{p.nick}</span>
            <span className="ml-auto font-mono text-cera-text-muted" style={{ fontSize: '10px' }}>
              {p.isSelf ? 'you' : p.activeFile?.split('/').pop()}
            </span>
          </div>
        ))}
      </div>

      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menuItems(menu.node)}
          onClose={() => setMenu(null)}
        />
      )}
      <NewFileDialog
        open={dialog !== null}
        mode={dialog?.mode ?? 'file'}
        parentPath={dialog?.parentPath ?? ''}
        onClose={() => setDialog(null)}
        onCreate={(name) => {
          if (!dialog) return;
          if (dialog.mode === 'file') onCreateFile(dialog.parentPath, name);
          else onCreateFolder(dialog.parentPath, name);
        }}
      />
    </aside>
  );
}
