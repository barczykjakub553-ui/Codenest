import Editor, { type Monaco, type OnMount } from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import { CERALUMINUM_DARK, CERALUMINUM_THEME_NAME } from '../monacoTheme';
import type { editor } from 'monaco-editor';

type Props = {
  language: string;
  value: string;
  onChange?: (value: string) => void;
  onFocus?: () => void;
  gotoLine?: number | null;
  onLineConsumed?: () => void;
};

export function EditorPane({ language, value, onChange, onFocus, gotoLine, onLineConsumed }: Props) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

  const handleBeforeMount = (monaco: Monaco) => {
    monaco.editor.defineTheme(CERALUMINUM_THEME_NAME, CERALUMINUM_DARK);
  };

  const handleMount: OnMount = (ed, monaco) => {
    editorRef.current = ed;
    monaco.editor.setTheme(CERALUMINUM_THEME_NAME);
    ed.onDidFocusEditorText(() => onFocus?.());
  };

  useEffect(() => {
    if (gotoLine && editorRef.current) {
      const ed = editorRef.current;
      ed.revealLineInCenter(gotoLine);
      ed.setPosition({ lineNumber: gotoLine, column: 1 });
      ed.focus();
      onLineConsumed?.();
    }
  }, [gotoLine, onLineConsumed]);

  return (
    <div className="flex-1 bg-cera-base min-h-0">
      <Editor
        height="100%"
        language={language}
        value={value}
        beforeMount={handleBeforeMount}
        onMount={handleMount}
        onChange={(v) => onChange?.(v ?? '')}
        theme={CERALUMINUM_THEME_NAME}
        options={{
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: 13,
          lineHeight: 1.7,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          renderLineHighlight: 'line',
          padding: { top: 12, bottom: 12 },
          fontLigatures: true,
          lineNumbersMinChars: 3,
          glyphMargin: false,
          folding: true,
          guides: { indentation: true, bracketPairs: true },
          tabSize: 2
        }}
      />
    </div>
  );
}
