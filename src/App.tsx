import { useCallback, useMemo, useState } from 'react';
import { WindowChrome } from './components/WindowChrome';
import { Sidebar } from './components/Sidebar';
import { EditorGroup } from './components/EditorGroup';
import { PreviewPanel } from './components/PreviewPanel';
import { TerminalPanel } from './components/TerminalPanel';
import { StatusBar } from './components/StatusBar';
import { CommandPalette } from './components/CommandPalette';
import { QuickOpen } from './components/QuickOpen';
import { SearchPanel } from './components/SearchPanel';
import { EmptyState } from './components/EmptyState';
import { mockPeers } from './mockData';
import { useWorkspace } from './state/workspace';
import { useRuntime } from './state/runtime';
import { useKeybindings } from './keybindings';
import { isRunnable } from './runtime/types';

type Overlay = 'none' | 'palette' | 'quickopen' | 'search';

export default function App() {
  const [overlay, setOverlay] = useState<Overlay>('none');
  const ws = useWorkspace();
  const rt = useRuntime();

  const close = () => setOverlay('none');
  const activeTab = ws.activeTab;
  const activeBuffer = activeTab ? ws.buffers[activeTab.path] : undefined;
  const canRunActive = activeTab !== null && isRunnable(activeTab.language);

  const runActive = useCallback(() => {
    if (!activeTab || activeBuffer === undefined) return;
    if (!isRunnable(activeTab.language)) return;
    rt.runFile(activeTab.path, activeTab.language, activeBuffer);
  }, [activeTab, activeBuffer, rt]);

  useKeybindings(
    useMemo(
      () => ({
        commandPalette: () => setOverlay((o) => (o === 'palette' ? 'none' : 'palette')),
        quickOpen: () => setOverlay((o) => (o === 'quickopen' ? 'none' : 'quickopen')),
        searchInFiles: () => setOverlay((o) => (o === 'search' ? 'none' : 'search')),
        splitEditor: ws.splitEditor,
        closePane: ws.closePane,
        runActiveFile: runActive
      }),
      [ws.splitEditor, ws.closePane, runActive]
    )
  );

  const hasWorkspace = ws.provider !== null;

  const runnerStatus = rt.isRunning
    ? ({ kind: 'running' as const, engine: rt.engine ?? '?' })
    : rt.lastExitCode !== null
    ? ({ kind: 'done' as const, exitCode: rt.lastExitCode, engine: rt.engine ?? '?' })
    : ({ kind: 'idle' as const });

  return (
    <div className="h-screen w-screen flex flex-col bg-cera-base text-cera-text overflow-hidden relative">
      <WindowChrome
        workspace={ws.provider ? `~/${ws.provider.rootName}` : 'no workspace'}
        roomId="ouroboros-49"
        canRun={canRunActive}
        isRunning={rt.isRunning}
        onRun={runActive}
        onStop={rt.stop}
      />
      <div className="flex flex-1 min-h-0 relative">
        <Sidebar
          tree={ws.tree}
          peers={mockPeers}
          activePath={ws.activePane.activePath}
          onOpen={ws.openFile}
          onOpenToSide={(node) => ws.openToSide(node.path, node.name, node.language)}
          onOpenFolder={ws.openLocalFolder}
          onCreateFile={ws.createFileAt}
          onCreateFolder={ws.createFolderAt}
          onRename={ws.renamePath}
          onDelete={ws.deletePath}
          onDuplicate={ws.duplicateFile}
        />
        <main className="flex-1 flex min-w-0">
          {!hasWorkspace ? (
            <EmptyState
              capability={ws.capability}
              onOpenLocal={ws.openLocalFolder}
              onOpenBrowserStorage={ws.openBrowserStorage}
            />
          ) : (
            ws.panes.map((pane, i) => (
              <div
                key={pane.id}
                className={`flex flex-1 min-w-0 ${i > 0 ? 'border-l border-cera-border' : ''}`}
              >
                <EditorGroup
                  pane={pane}
                  focused={pane.id === ws.activePaneId && ws.panes.length > 1}
                  buffers={ws.buffers}
                  onFocus={() => ws.focusPane(pane.id)}
                  onSelectTab={(path) => ws.selectTab(pane.id, path)}
                  onCloseTab={(path) => ws.closeTab(pane.id, path)}
                  onCloseOthers={(path) => ws.closeOtherTabs(pane.id, path)}
                  onCloseAll={() => ws.closeAllTabs(pane.id)}
                  onCloseToRight={(path) => ws.closeTabsToRight(pane.id, path)}
                  onMoveToOtherPane={(path) => ws.moveTabToOtherPane(pane.id, path)}
                  onSplitTab={(tab) => ws.openToSide(tab.path, tab.name, tab.language)}
                  onChange={ws.updateBuffer}
                  onLineConsumed={() => ws.consumePendingLine(pane.id)}
                />
              </div>
            ))
          )}
        </main>
        {hasWorkspace && ws.panes.length === 1 && <PreviewPanel />}
        <SearchPanel
          open={overlay === 'search'}
          provider={ws.provider}
          tree={ws.tree}
          onClose={close}
          onOpenAt={(path, line) => {
            ws.openPath(path, line);
            close();
          }}
        />
        <QuickOpen
          open={overlay === 'quickopen'}
          tree={ws.tree}
          onClose={close}
          onPick={(path) => ws.openPath(path)}
        />
        <CommandPalette
          open={overlay === 'palette'}
          onClose={close}
          onOpenFolder={ws.openLocalFolder}
          onOpenBrowserStorage={ws.openBrowserStorage}
          onQuickOpen={() => setOverlay('quickopen')}
          onSearchInFiles={() => setOverlay('search')}
          onSplitEditor={ws.splitEditor}
          onRunActive={runActive}
          onStopRun={rt.stop}
          onClearOutput={rt.clear}
          canRunActive={canRunActive}
          isRunning={rt.isRunning}
        />
      </div>
      {hasWorkspace && (
        <TerminalPanel
          output={rt.output}
          isRunning={rt.isRunning}
          engine={rt.engine}
          lastExitCode={rt.lastExitCode}
          lastDurationMs={rt.lastDurationMs}
          canRun={canRunActive}
          onClear={rt.clear}
        />
      )}
      <StatusBar
        language={activeTab?.language ?? '—'}
        line={1}
        col={1}
        peerCount={mockPeers.length}
        branch="main"
        runner={runnerStatus}
        saveState={ws.saveState}
        workspaceName={ws.provider?.rootName ?? null}
      />
    </div>
  );
}
