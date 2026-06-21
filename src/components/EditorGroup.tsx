import { TabBar } from './TabBar';
import { EditorPane } from './EditorPane';
import type { PaneState } from '../state/workspace';

type Props = {
  pane: PaneState;
  focused: boolean;
  buffers: Record<string, string>;
  onFocus: () => void;
  onSelectTab: (path: string) => void;
  onCloseTab: (path: string) => void;
  onCloseOthers: (path: string) => void;
  onCloseAll: () => void;
  onCloseToRight: (path: string) => void;
  onMoveToOtherPane: (path: string) => void;
  onSplitTab: (tab: import('../types').OpenTab) => void;
  onChange: (path: string, value: string) => void;
  onLineConsumed: () => void;
};

export function EditorGroup({
  pane,
  focused,
  buffers,
  onFocus,
  onSelectTab,
  onCloseTab,
  onCloseOthers,
  onCloseAll,
  onCloseToRight,
  onMoveToOtherPane,
  onSplitTab,
  onChange,
  onLineConsumed
}: Props) {
  const activeTab = pane.tabs.find((t) => t.path === pane.activePath) ?? null;

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0">
      <TabBar
        tabs={pane.tabs}
        activePath={pane.activePath}
        onSelect={onSelectTab}
        onClose={onCloseTab}
        onCloseOthers={onCloseOthers}
        onCloseAll={onCloseAll}
        onCloseToRight={onCloseToRight}
        onMoveToOtherPane={onMoveToOtherPane}
        onSplitTab={onSplitTab}
        onFocus={onFocus}
        focused={focused}
      />
      {activeTab ? (
        <EditorPane
          language={activeTab.language}
          value={buffers[activeTab.path] ?? ''}
          onChange={(v) => onChange(activeTab.path, v)}
          onFocus={onFocus}
          gotoLine={pane.pendingLine ?? null}
          onLineConsumed={onLineConsumed}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-cera-text-muted text-sm bg-cera-base">
          Pick a file from the sidebar or press Ctrl+P
        </div>
      )}
    </div>
  );
}
