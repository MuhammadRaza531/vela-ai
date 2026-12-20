import { useRef, useState } from 'react';
import { BookmarkPlus, Mic, Sparkles, Upload } from 'lucide-react';
import { IMAGE_TEMPLATES } from '../constants/defaults';
import type { LibraryItem } from '../types/vela';
import { enhanceVisualPrompt } from '../utils/api';
import { startVoiceDictation } from '../utils/voice';
import { Icon } from './Icon';

interface ImagesViewProps {
  library: LibraryItem[];
  onUploadImage: (file: File) => void;
  onSavePromptNote: (title: string, content: string) => void;
  onOpenLightbox: (url: string, caption: string) => void;
  onToast: (message: string) => void;
}

export function ImagesView({
  library,
  onUploadImage,
  onSavePromptNote,
  onOpenLightbox,
  onToast,
}: ImagesViewProps) {
  const [tab, setTab] = useState<'trending' | 'templates' | 'mine'>('trending');
  const [prompt, setPrompt] = useState('');
  const [enhancing, setEnhancing] = useState(false);
  const [enhancedResult, setEnhancedResult] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const myImages = library.filter((item) => item.type === 'image' && item.url);
  const visibleTemplates =
    tab === 'trending'
      ? IMAGE_TEMPLATES.filter((t) => t.tag === 'trending')
      : IMAGE_TEMPLATES;

  const handleEnhance = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || enhancing) return;
    setEnhancing(true);
    try {
      const refined = await enhanceVisualPrompt(trimmed);
      setEnhancedResult(refined);
      onToast('Prompt refined with VELA');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not refine prompt');
    } finally {
      setEnhancing(false);
    }
  };

  const handleVoice = () => {
    startVoiceDictation({
      onStart: () => setListening(true),
      onEnd: () => setListening(false),
      onUnsupported: () => onToast('Voice input is not supported in this browser'),
      onTranscript: (transcript) => {
        setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
    });
  };

  return (
    <section className="flex-1 flex flex-col min-h-0 relative">
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 pb-32">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                Images
              </h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                Refine visual prompts, browse style blueprints, and manage uploaded visuals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
                {(['trending', 'templates', 'mine'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      tab === t
                        ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    {t === 'trending'
                      ? 'Trending'
                      : t === 'templates'
                        ? 'Templates'
                        : 'My images'}
                  </button>
                ))}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadImage(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
              </button>
            </div>
          </div>

          <div className="mb-6 px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1d1d1d] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Direct raster image generation requires a paid Gemini API key in{' '}
              <span className="font-semibold">Settings &gt; Secrets</span>. Use the bar below to refine prompts with VELA and save them to your Library.
            </p>
          </div>

          {enhancedResult && (
            <div className="mb-6 p-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1f1f1f]">
              <div className="flex items-start justify-between gap-3 mb-2">
                <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  Refined Visual Prompt
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSavePromptNote(
                      (prompt || 'Visual Prompt').slice(0, 48),
                      enhancedResult
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Save to Library</span>
                </button>
              </div>
              <p
                dir="auto"
                className="text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed"
              >
                {enhancedResult}
              </p>
            </div>
          )}

          {tab === 'mine' ? (
            myImages.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl">
                <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  No uploaded images yet
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
                  Upload photos to preview, favorite, and store them in your Library.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  Upload Image
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {myImages.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => onOpenLightbox(img.url!, img.title)}
                    className="group relative aspect-square rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-left"
                  >
                    <img
                      src={img.url}
                      alt={img.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3">
                      <p className="text-xs font-medium text-white truncate">
                        {img.title}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {visibleTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setPrompt(tpl.prompt);
                    setEnhancedResult(null);
                  }}
                  className={`group relative aspect-[4/5] rounded-xl overflow-hidden bg-gradient-to-br ${tpl.surface} p-5 flex flex-col justify-between text-left transition-transform duration-200 hover:-translate-y-0.5`}
                >
                  <div className="w-10 h-10 rounded-lg bg-white/15 backdrop-blur-sm flex items-center justify-center text-white">
                    <Icon name={tpl.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-white/75 mb-1">
                      {tpl.subtitle}
                    </p>
                    <p className="text-base font-semibold text-white leading-snug">
                      {tpl.title}
                    </p>
                    <p className="text-xs text-white/75 line-clamp-2 mt-1.5 leading-relaxed">
                      {tpl.prompt}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Prompt Bar */}
      <div className="absolute bottom-4 left-0 right-0 px-4 sm:px-8 pointer-events-none">
        <div className="max-w-2xl mx-auto pointer-events-auto rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white/95 dark:bg-[#212121]/95 backdrop-blur-md shadow-lg px-3 py-2 flex items-center gap-2">
          <input
            type="text"
            dir="auto"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleEnhance();
            }}
            placeholder="Describe a visual idea to refine..."
            className="flex-1 bg-transparent border-0 focus:outline-none text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 px-2"
          />
          <button
            type="button"
            onClick={handleVoice}
            title="Voice input"
            aria-label="Voice input"
            className={`p-2 rounded-lg transition-colors ${
              listening
                ? 'text-red-600 bg-red-50 dark:bg-red-950/40'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Mic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleEnhance}
            disabled={enhancing || !prompt.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{enhancing ? 'Refining...' : 'Refine Prompt'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
