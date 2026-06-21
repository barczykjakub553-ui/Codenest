import { useEffect } from 'react';
import type { LucideIcon } from 'lucide-react';

export type MenuItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  danger?: boolean;
  separator?: boolean;
  onClick?: () => void;
};

type Props = {
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
};

export function ContextMenu({ x, y, items, onClose }: Props) {
  useEffect(() => {
    const close = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const t = setTimeout(() => {
      window.addEventListener('click', close);
      window.addEventListener('contextmenu', close);
      window.addEventListener('keydown', onKey);
    }, 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener('click', close);
      window.removeEventListener('contextmenu', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed z-50 min-w-[180px] bg-cera-elevated border border-cera-border rounded-md py-1 shadow-lg"
      style={{ left: x, top: y, boxShadow: '0 8px 24px rgba(0,0,0,0.45)' }}
    >
      {items.map((item) =>
        item.separator ? (
          <div key={item.id} className="my-1 border-t border-cera-border" />
        ) : (
          <button
            key={item.id}
            onClick={() => {
              item.onClick?.();
              onClose();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-left cursor-pointer text-xs transition-colors ${
              item.danger
                ? 'text-cera-danger hover:bg-cera-danger/15'
                : 'text-cera-text-secondary hover:bg-cera-highlight hover:text-cera-text'
            }`}
          >
            {item.icon && <item.icon size={13} />}
            <span>{item.label}</span>
          </button>
        )
      )}
    </div>
  );
}
