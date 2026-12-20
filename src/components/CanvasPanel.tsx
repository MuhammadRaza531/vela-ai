import { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  X,
} from 'lucide-react';
import type { CanvasDocument } from '../types/vela';
import { renderSafeMarkdown } from '../utils/markdown';

interface CanvasPanelProps {
  document: CanvasDocument;
  onChange: (next: CanvasDocument) => void;
  onClose: () => void;
  onSaveToLibrary: (title: string, content: string) => void;
  onToast: (message: string) => void;
}

export function CanvasPanel({
  document: doc,
  onChange,
  onClose,
  onSaveToLibrary,
  onToast,
}: CanvasPanelProps) {
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(doc.content).catch(() => {});
    setCopied(true);
    onToast('Canvas copied');
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = () => {
    const ext =
      doc.kind === 'html'
        ? 'html'
        : doc.kind === 'code'
          ? doc.language || 'txt'
          : 'md';
    const mime =
      doc.kind === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([doc.content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    const safeName =
      doc.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'vela-canvas';
    a.href = url;
    a.download = `${safeName}.${ext}`;
    window.document.body.appendChild(a);
    a.click();
    window.document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const isHtmlPreview =
    doc.kind === 'html' ||
    /<!doctype html|<html[\s>]|<body[\s>]|<div[\s>]/i.test(doc.content.trim());

  const srcDoc = isHtmlPreview
    ? doc.content.trim().toLowerCase().includes('<html') ||
      doc.content.trim().toLowerCase().includes('<!doctype')
      ? doc.content
      : `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><style>body{font-family:system-ui,-apple-system,sans-serif;padding:20px;color:#171717;line-height:1.6;}</style></head><body>${doc.content}</body></html>`
    : '';

  return (
    <aside
      className="w-full lg:w-[46%] xl:w-[44%] h-full border-l border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] flex flex-col shrink-0 fixed lg:static inset-0 z-30"
      aria-label="Side-by-side Canvas"
    >
      {/* Header */}
      <div className="h-14 px-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0 flex-1">
          <input
            type="text"
            value={doc.title}
            onChange={(e) => onChange({ ...doc, title: e.target.value })}
            aria-label="Canvas title"
            className="w-full bg-transparent text-sm font-semibold text-neutral-900 dark:text-neutral-100 focus:outline-none truncate"
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center bg-neutral-100 dark:bg-neutral-800 p-0.5 rounded-lg mr-1">
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                mode === 'preview'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                mode === 'edit'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Edit</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy content"
            aria-label="Copy canvas content"
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            title="Download file"
            aria-label="Download canvas file"
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onSaveToLibrary(doc.title || 'Canvas Note', doc.content)}
            title="Save to Library"
            aria-label="Save canvas to Library"
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <BookmarkPlus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close Canvas"
            aria-label="Close Canvas"
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Kind switcher bar */}
      <div className="px-4 py-2 border-b border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 shrink-0">
        <span>
          {doc.kind === 'html'
            ? 'Live HTML Preview'
            : doc.kind === 'code'
              ? `Code${doc.language ? ` · ${doc.language}` : ''}`
              : 'Markdown Document'}
        </span>
        <div className="flex items-center gap-2">
          {(['markdown', 'html', 'code'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onChange({ ...doc, kind: k })}
              className={`px-2 py-0.5 rounded transition-colors ${
                doc.kind === k
                  ? 'text-neutral-900 dark:text-neutral-100 font-semibold underline underline-offset-4'
                  : 'hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              {k === 'markdown' ? 'Doc' : k === 'html' ? 'HTML' : 'Code'}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-hidden bg-neutral-50 dark:bg-[#191919]">
        {mode === 'edit' ? (
          <textarea
            dir={doc.kind === 'markdown' ? 'auto' : 'ltr'}
            value={doc.content}
            onChange={(e) => onChange({ ...doc, content: e.target.value })}
            placeholder="Write or paste code, HTML, or Markdown here..."
            className="w-full h-full p-5 bg-transparent resize-none border-0 focus:outline-none text-sm leading-relaxed font-mono text-neutral-900 dark:text-neutral-100"
          />
        ) : doc.kind === 'html' || (doc.kind === 'code' && isHtmlPreview) ? (
          <iframe
            title={doc.title || 'Canvas HTML Preview'}
            srcDoc={srcDoc}
            sandbox="allow-scripts"
            className="w-full h-full bg-white border-0"
          />
        ) : doc.kind === 'code' ? (
          <div className="w-full h-full overflow-auto p-5 bg-[#0f172a] text-slate-100 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre">
            {doc.content || '// Empty code canvas'}
          </div>
        ) : (
          <div className="w-full h-full overflow-y-auto p-6 bg-white dark:bg-[#171717]">
            {doc.content.trim() ? (
              <div
                dir="auto"
                className="prose-vela max-w-2xl mx-auto text-[15px] text-neutral-900 dark:text-neutral-100"
                dangerouslySetInnerHTML={{
                  __html: renderSafeMarkdown(doc.content),
                }}
              />
            ) : (
              <p className="text-sm text-neutral-400 text-center py-12">
                Click &ldquo;Edit&rdquo; to write a document, or open any reply or code block in Canvas.
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
