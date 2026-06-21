import { useEffect, useState } from 'react';
import { Globe, RefreshCw, X } from 'lucide-react';
import { htmlPreviewStore } from '../runtime/htmlRunner';

export function PreviewPanel() {
  const [html, setHtml] = useState<string | null>(htmlPreviewStore.getHtml());
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    return htmlPreviewStore.subscribe(setHtml);
  }, []);

  return (
    <aside className="w-64 bg-cera-surface border-l border-cera-border flex flex-col">
      <div className="flex gap-3 px-3 py-2 border-b border-cera-border text-xs items-center">
        <div className="text-cera-text border-b-2 border-cera-info pb-1 -mb-[9px]">Preview</div>
        <div className="ml-auto flex items-center gap-1">
          {html && (
            <>
              <button
                onClick={() => setReloadKey((k) => k + 1)}
                aria-label="Reload preview"
                className="text-cera-text-muted hover:text-cera-text cursor-pointer"
              >
                <RefreshCw size={12} />
              </button>
              <button
                onClick={() => htmlPreviewStore.setHtml(null)}
                aria-label="Clear preview"
                className="text-cera-text-muted hover:text-cera-text cursor-pointer"
              >
                <X size={12} />
              </button>
            </>
          )}
        </div>
      </div>

      {html ? (
        <iframe
          key={reloadKey}
          srcDoc={html}
          sandbox="allow-scripts allow-forms"
          title="Preview"
          className="flex-1 w-full bg-white"
        />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-cera-elevated border border-cera-border mb-3">
            <Globe size={18} className="text-cera-text-muted" />
          </div>
          <p className="text-xs text-cera-text-secondary mb-1">No preview yet</p>
          <p className="text-cera-text-muted leading-relaxed" style={{ fontSize: '10.5px' }}>
            Run an HTML or Markdown file to see it here.
          </p>
        </div>
      )}
    </aside>
  );
}
