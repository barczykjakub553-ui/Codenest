import { useCallback, useEffect, useRef, useState } from 'react';
import type { FileNode, OpenTab } from '../types';
import type { FsProvider } from '../fs/types';
import { detectCapability, languageFor } from '../fs/types';
import { pickDirectory } from '../fs/fsAccessProvider';
import { createOpfsProvider } from '../fs/opfsProvider';

export type SaveState = 'clean' | 'dirty' | 'saving' | 'saved' | 'error';

export type PaneState = {
  id: string;
  tabs: OpenTab[];
  activePath: string | null;
  pendingLine?: number | null;
};

export type WorkspaceState = {
  capability: ReturnType<typeof detectCapability>;
  provider: FsProvider | null;
  tree: FileNode | null;
  panes: PaneState[];
  activePaneId: string;
  buffers: Record<string, string>;
  saveState: SaveState;
};

const DEBOUNCE_MS = 500;
const PANE_A = 'pane-a';
const PANE_B = 'pane-b';

const emptyPane = (id: string): PaneState => ({ id, tabs: [], activePath: null });

export function useWorkspace() {
  const [state, setState] = useState<WorkspaceState>({
    capability: detectCapability(),
    provider: null,
    tree: null,
    panes: [emptyPane(PANE_A)],
    activePaneId: PANE_A,
    buffers: {},
    saveState: 'clean'
  });

  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshTree = useCallback(async (provider: FsProvider) => {
    const tree = await provider.listTree();
    setState((s) => ({ ...s, tree }));
  }, []);

  const resetAfterProvider = (s: WorkspaceState, provider: FsProvider, tree: FileNode): WorkspaceState => ({
    ...s,
    provider,
    tree,
    panes: [emptyPane(PANE_A)],
    activePaneId: PANE_A,
    buffers: {},
    saveState: 'clean'
  });

  const openLocalFolder = useCallback(async () => {
    const provider = await pickDirectory();
    if (!provider) return;
    const tree = await provider.listTree();
    setState((s) => resetAfterProvider(s, provider, tree));
  }, []);

  const openBrowserStorage = useCallback(async () => {
    const provider = await createOpfsProvider();
    const tree = await provider.listTree();
    setState((s) => resetAfterProvider(s, provider, tree));
  }, []);

  const openInPane = useCallback(
    async (paneId: string, path: string, name: string, language: string | undefined, line?: number) => {
      const lang = language ?? languageFor(name);
      const pane = state.panes.find((p) => p.id === paneId);
      const alreadyOpen = pane?.tabs.some((t) => t.path === path);

      if (alreadyOpen) {
        setState((s) => ({
          ...s,
          activePaneId: paneId,
          panes: s.panes.map((p) =>
            p.id === paneId ? { ...p, activePath: path, pendingLine: line ?? null } : p
          )
        }));
        return;
      }
      if (!state.provider) return;

      const contents = state.buffers[path] ?? (await state.provider.readFile(path));
      setState((s) => ({
        ...s,
        activePaneId: paneId,
        buffers: { ...s.buffers, [path]: contents },
        panes: s.panes.map((p) =>
          p.id === paneId
            ? {
                ...p,
                tabs: [...p.tabs, { path, name, language: lang, dirty: false }],
                activePath: path,
                pendingLine: line ?? null
              }
            : p
        )
      }));
    },
    [state.panes, state.provider, state.buffers]
  );

  const openFile = useCallback(
    async (node: FileNode) => {
      if (node.kind !== 'file') return;
      await openInPane(state.activePaneId, node.path, node.name, node.language);
    },
    [openInPane, state.activePaneId]
  );

  const openPath = useCallback(
    async (path: string, line?: number) => {
      const name = path.split('/').pop() ?? path;
      await openInPane(state.activePaneId, path, name, languageFor(name), line);
    },
    [openInPane, state.activePaneId]
  );

  const openToSide = useCallback(
    async (path: string, name: string, language?: string) => {
      let targetPaneId = PANE_B;
      if (state.panes.length < 2) {
        setState((s) => {
          if (s.panes.length === 2) return s;
          return { ...s, panes: [...s.panes, emptyPane(PANE_B)] };
        });
      } else {
        targetPaneId = state.panes.find((p) => p.id !== state.activePaneId)?.id ?? PANE_B;
      }
      await openInPane(targetPaneId, path, name, language ?? languageFor(name));
    },
    [state.panes, state.activePaneId, openInPane]
  );

  const selectTab = useCallback((paneId: string, path: string) => {
    setState((s) => ({
      ...s,
      activePaneId: paneId,
      panes: s.panes.map((p) => (p.id === paneId ? { ...p, activePath: path } : p))
    }));
  }, []);

  const closeTab = useCallback((paneId: string, path: string) => {
    setState((s) => {
      const panes = s.panes.map((p) => {
        if (p.id !== paneId) return p;
        const tabs = p.tabs.filter((t) => t.path !== path);
        const activePath =
          p.activePath === path
            ? tabs.length > 0
              ? tabs[tabs.length - 1].path
              : null
            : p.activePath;
        return { ...p, tabs, activePath };
      });
      const stillUsed = panes.some((p) => p.tabs.some((t) => t.path === path));
      const buffers = { ...s.buffers };
      if (!stillUsed) delete buffers[path];
      return { ...s, panes, buffers };
    });
  }, []);

  const splitEditor = useCallback(() => {
    setState((s) => {
      if (s.panes.length === 2) return s;
      const active = s.panes.find((p) => p.id === s.activePaneId) ?? s.panes[0];
      const mirror: PaneState = {
        id: PANE_B,
        tabs: active.activePath
          ? [active.tabs.find((t) => t.path === active.activePath)!].filter(Boolean) as OpenTab[]
          : [],
        activePath: active.activePath
      };
      return { ...s, panes: [...s.panes, mirror], activePaneId: PANE_B };
    });
  }, []);

  const closePane = useCallback(() => {
    setState((s) => {
      if (s.panes.length < 2) return s;
      const keep = s.panes.filter((p) => p.id !== s.activePaneId);
      return { ...s, panes: keep, activePaneId: keep[0].id };
    });
  }, []);

  const focusPane = useCallback((paneId: string) => {
    setState((s) => ({ ...s, activePaneId: paneId }));
  }, []);

  const createFileAt = useCallback(
    async (folderPath: string, name: string) => {
      if (!state.provider || !name) return;
      const path = folderPath === '/' || folderPath === '' ? `/${name}` : `${folderPath}/${name}`;
      await state.provider.createFile(path);
      const tree = await state.provider.listTree();
      setState((s) => ({ ...s, tree }));
      await openInPane(state.activePaneId, path, name, languageFor(name));
    },
    [state.provider, state.activePaneId, openInPane]
  );

  const createFolderAt = useCallback(
    async (folderPath: string, name: string) => {
      if (!state.provider || !name) return;
      const path = folderPath === '/' || folderPath === '' ? `/${name}` : `${folderPath}/${name}`;
      await state.provider.createFolder(path);
      const tree = await state.provider.listTree();
      setState((s) => ({ ...s, tree }));
    },
    [state.provider]
  );

  const renamePath = useCallback(
    async (path: string, newName: string) => {
      if (!state.provider || !newName) return;
      const newPath = await state.provider.rename(path, newName);
      const tree = await state.provider.listTree();
      setState((s) => {
        const buffers = { ...s.buffers };
        if (buffers[path] !== undefined) {
          buffers[newPath] = buffers[path];
          delete buffers[path];
        }
        return {
          ...s,
          tree,
          buffers,
          panes: s.panes.map((p) => ({
            ...p,
            tabs: p.tabs.map((t) =>
              t.path === path ? { ...t, path: newPath, name: newName, language: languageFor(newName) } : t
            ),
            activePath: p.activePath === path ? newPath : p.activePath
          }))
        };
      });
    },
    [state.provider]
  );

  const duplicateFile = useCallback(
    async (path: string) => {
      if (!state.provider) return;
      const contents = await state.provider.readFile(path);
      const lastSlash = path.lastIndexOf('/');
      const dir = path.slice(0, lastSlash);
      const name = path.slice(lastSlash + 1);
      const dot = name.lastIndexOf('.');
      const base = dot === -1 ? name : name.slice(0, dot);
      const ext = dot === -1 ? '' : name.slice(dot);
      const newName = `${base} copy${ext}`;
      const newPath = `${dir}/${newName}`;
      await state.provider.createFile(newPath);
      await state.provider.writeFile(newPath, contents);
      const tree = await state.provider.listTree();
      setState((s) => ({ ...s, tree }));
    },
    [state.provider]
  );

  const closeOtherTabs = useCallback((paneId: string, keepPath: string) => {
    setState((s) => ({
      ...s,
      panes: s.panes.map((p) => {
        if (p.id !== paneId) return p;
        const keep = p.tabs.find((t) => t.path === keepPath);
        return { ...p, tabs: keep ? [keep] : [], activePath: keep ? keepPath : null };
      })
    }));
  }, []);

  const closeAllTabs = useCallback((paneId: string) => {
    setState((s) => ({
      ...s,
      panes: s.panes.map((p) => (p.id === paneId ? { ...p, tabs: [], activePath: null } : p))
    }));
  }, []);

  const closeTabsToRight = useCallback((paneId: string, anchorPath: string) => {
    setState((s) => ({
      ...s,
      panes: s.panes.map((p) => {
        if (p.id !== paneId) return p;
        const idx = p.tabs.findIndex((t) => t.path === anchorPath);
        if (idx === -1) return p;
        const tabs = p.tabs.slice(0, idx + 1);
        const activePath = tabs.some((t) => t.path === p.activePath) ? p.activePath : anchorPath;
        return { ...p, tabs, activePath };
      })
    }));
  }, []);

  const moveTabToOtherPane = useCallback(
    async (fromPaneId: string, path: string) => {
      const tab = state.panes.find((p) => p.id === fromPaneId)?.tabs.find((t) => t.path === path);
      if (!tab) return;
      let otherId = state.panes.find((p) => p.id !== fromPaneId)?.id;
      if (!otherId) {
        setState((s) => ({ ...s, panes: [...s.panes, emptyPane(PANE_B)] }));
        otherId = PANE_B;
      }
      setState((s) => ({
        ...s,
        panes: s.panes.map((p) => {
          if (p.id === fromPaneId) {
            const tabs = p.tabs.filter((t) => t.path !== path);
            const activePath =
              p.activePath === path ? tabs[tabs.length - 1]?.path ?? null : p.activePath;
            return { ...p, tabs, activePath };
          }
          if (p.id === otherId) {
            const exists = p.tabs.some((t) => t.path === path);
            return {
              ...p,
              tabs: exists ? p.tabs : [...p.tabs, tab],
              activePath: path
            };
          }
          return p;
        }),
        activePaneId: otherId!
      }));
    },
    [state.panes]
  );

  const deletePath = useCallback(
    async (path: string, isFolder: boolean) => {
      if (!state.provider) return;
      await state.provider.remove(path, isFolder);
      const tree = await state.provider.listTree();
      setState((s) => {
        const buffers = { ...s.buffers };
        Object.keys(buffers).forEach((k) => {
          if (k === path || k.startsWith(path + '/')) delete buffers[k];
        });
        return {
          ...s,
          tree,
          buffers,
          panes: s.panes.map((p) => {
            const tabs = p.tabs.filter((t) => t.path !== path && !t.path.startsWith(path + '/'));
            const activePath =
              p.activePath && (p.activePath === path || p.activePath.startsWith(path + '/'))
                ? tabs[tabs.length - 1]?.path ?? null
                : p.activePath;
            return { ...p, tabs, activePath };
          })
        };
      });
    },
    [state.provider]
  );

  const consumePendingLine = useCallback((paneId: string) => {
    setState((s) => ({
      ...s,
      panes: s.panes.map((p) => (p.id === paneId ? { ...p, pendingLine: null } : p))
    }));
  }, []);

  const updateBuffer = useCallback(
    (path: string, value: string) => {
      setState((s) => ({
        ...s,
        buffers: { ...s.buffers, [path]: value },
        panes: s.panes.map((p) => ({
          ...p,
          tabs: p.tabs.map((t) => (t.path === path ? { ...t, dirty: true } : t))
        })),
        saveState: 'dirty'
      }));

      if (!state.provider) return;
      const provider = state.provider;

      if (saveTimers.current[path]) clearTimeout(saveTimers.current[path]);
      saveTimers.current[path] = setTimeout(async () => {
        setState((s) => ({ ...s, saveState: 'saving' }));
        try {
          await provider.writeFile(path, value);
          setState((s) => ({
            ...s,
            saveState: 'saved',
            panes: s.panes.map((p) => ({
              ...p,
              tabs: p.tabs.map((t) => (t.path === path ? { ...t, dirty: false } : t))
            }))
          }));
          if (savedTimer.current) clearTimeout(savedTimer.current);
          savedTimer.current = setTimeout(() => {
            setState((s) => (s.saveState === 'saved' ? { ...s, saveState: 'clean' } : s));
          }, 1500);
        } catch (err) {
          console.error('Save failed', err);
          setState((s) => ({ ...s, saveState: 'error' }));
        }
      }, DEBOUNCE_MS);
    },
    [state.provider]
  );

  useEffect(() => {
    return () => {
      Object.values(saveTimers.current).forEach(clearTimeout);
      if (savedTimer.current) clearTimeout(savedTimer.current);
    };
  }, []);

  const activePane = state.panes.find((p) => p.id === state.activePaneId) ?? state.panes[0];
  const activeTab =
    activePane.tabs.find((t) => t.path === activePane.activePath) ?? null;

  return {
    ...state,
    activePane,
    activeTab,
    openLocalFolder,
    openBrowserStorage,
    openFile,
    openPath,
    selectTab,
    closeTab,
    splitEditor,
    closePane,
    focusPane,
    consumePendingLine,
    updateBuffer,
    refreshTree,
    createFileAt,
    createFolderAt,
    renamePath,
    deletePath,
    openToSide,
    duplicateFile,
    closeOtherTabs,
    closeAllTabs,
    closeTabsToRight,
    moveTabToOtherPane
  };
}
