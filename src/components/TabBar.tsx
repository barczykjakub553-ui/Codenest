import { useState } from 'react';
import {
  FileCode, FileText, X,
  ClipboardCopy, Trash2, ChevronsRight, SplitSquareHorizontal, ArrowRightLeft
} from 'lucide-react';
import type { OpenTab } from '../types';
import { ContextMenu, type MenuItem } from './ContextMenu';

type Props = {
  tabs: OpenTab[];
  activePath: string | null;
  onSelect: (path: string) => void;
  onClose: (path: string) => void;
  onCloseOthers: (path: string) => void;
  onCloseAll: () => void;
  onCloseToRight: (path: string) => void;
  onMoveToOtherPane: (path: string) => void;
  onSplitTab: (tab: OpenTab) => void;
  onFocus?: () => void;
  focused?: boolean;
};

function iconFor(language: string) {
  if (language === 'markdown') return FileText;
  return FileCode;
}

type MenuState = { tab: OpenTab; x: number; y: number } | null;

export function TabBar({
  tabs,
  activePath,
  onSelect,
  onClose,
  onCloseOthers,
  onCloseAll,
  onCloseToRight,
  onMoveToOtherPane,
  onSplitTab,
  onFocus,
  focused
}: Props) {
  const [menu, setMenu] = useState<MenuState>(null);

  const handleContextMenu = (e: React.MouseEvent, tab: OpenTab) => {
    e.preventDefault();
    setMenu({ tab, x: e.clientX, y: e.clientY });
  };

  const menuItems = (tab: OpenTab): MenuItem[] => [
    { id: 'close', label: 'Close', icon: X, onClick: () => onClose(tab.path) },
    { id: 'close-others', label: 'Close others', icon: Trash2, onClick: () => onCloseOthers(tab.path) },
    { id: 'close-right', label: 'Close to the right', icon: ChevronsRight, onClick: () => onCloseToRight(tab.path) },
    { id: 'close-all', label: 'Close all', icon: Trash2, onClick: onCloseAll },
    { id: 'sep1', separator: true, label: '' },
    { id: 'split', label: 'Open in other pane', icon: SplitSquareHorizontal, onClick: () => onSplitTab(tab) },
    { id: 'move', label: 'Move to other pane', icon: ArrowRightLeft, onClick: () => onMoveToOtherPane(tab.path) },
    { id: 'sep2', separator: true, label: '' },
    {
      id: 'copy-path',
      label: 'Copy path',
      icon: ClipboardCopy,
      onClick: () => {
        navigator.clipboard?.writeText(tab.path).catch(() => {});
      }
    }
  ];

  return (
    <>
      <div
        onClick={onFocus}
        className={`flex bg-cera-base border-b-2 text-xs select-none px-2 transition-colors ${
          focused ? 'border-cera-accent' : 'border-cera-border'
        }`}
      >
        {tabs.map((tab) => {
          const Icon = iconFor(tab.language);
          const active = tab.path === activePath;
          return (
            <div
              key={tab.path}
              onClick={() => onSelect(tab.path)}
              onContextMenu={(e) => handleContextMenu(e, tab)}
              className={`group flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors ${
                active
                  ? 'bg-cera-elevated text-cera-text rounded-t-md'
                  : 'text-cera-text-muted hover:text-cera-text-secondary'
              }`}
            >
              <Icon size={13} className={active ? (focused ? 'text-cera-accent' : 'text-cera-text-secondary') : ''} />
              <span className="font-mono">{tab.name}</span>
              {tab.dirty ? (
                <span className="w-1.5 h-1.5 rounded-full bg-cera-warning" />
              ) : (
                <button
                  aria-label={`Close ${tab.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose(tab.path);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-cera-text-muted hover:text-cera-text cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menuItems(menu.tab)}
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}
