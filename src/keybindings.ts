import { useEffect } from 'react';

export type KeyHandler = (e: KeyboardEvent) => void;

export type Bindings = {
  quickOpen?: () => void;
  commandPalette?: () => void;
  searchInFiles?: () => void;
  splitEditor?: () => void;
  closePane?: () => void;
  saveActive?: () => void;
  runActiveFile?: () => void;
};

function isMod(e: KeyboardEvent) {
  return e.ctrlKey || e.metaKey;
}

export function useKeybindings(bindings: Bindings) {
  useEffect(() => {
    const handler: KeyHandler = (e) => {
      const mod = isMod(e);
      const key = e.key.toLowerCase();
      if (mod && e.shiftKey && key === 'p') {
        e.preventDefault();
        bindings.commandPalette?.();
        return;
      }
      if (mod && !e.shiftKey && key === 'p') {
        e.preventDefault();
        bindings.quickOpen?.();
        return;
      }
      if (mod && e.shiftKey && key === 'f') {
        e.preventDefault();
        bindings.searchInFiles?.();
        return;
      }
      if (mod && key === '\\') {
        e.preventDefault();
        bindings.splitEditor?.();
        return;
      }
      if (mod && key === 'w') {
        e.preventDefault();
        bindings.closePane?.();
        return;
      }
      if (mod && key === 's') {
        e.preventDefault();
        bindings.saveActive?.();
        return;
      }
      if (key === 'f5' || (mod && key === 'enter')) {
        e.preventDefault();
        bindings.runActiveFile?.();
        return;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [bindings]);
}
