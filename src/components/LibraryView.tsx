import { useRef, useState } from 'react';
import {
  FileText,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LibraryItem } from '../types/vela';

interface LibraryViewProps {
  items: LibraryItem[];
  onUploadImage: (file: File) => void;
  onOpenNewNote: () => void;
  onToggleFavorite: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onViewNote: (item: LibraryItem) => void;
  onOpenLightbox: (url: string, caption: string) => void;
}

export function LibraryView({
  items,
  onUploadImage,
  onOpenNewNote,
  onToggleFavorite,
  onDeleteItem,
  onViewNote,
  onOpenLightbox,
}: LibraryViewProps) {
  const [tab, setTab] = useState<'all' | 'favorites' | 'images' | 'notes'>('all');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [query, setQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = items.filter((item) => {
    if (tab === 'favorites' && !item.favorite) return false;
    if (tab === 'images' && item.type !== 'image') return false;
    if (tab === 'notes' && item.type !== 'note') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      (item.content || '').toLowerCase().includes(q)
    );
  });

  return (
    <section className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Library
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setLayout('grid')}
                aria-label="Grid view"
                className={`p-1.5 rounded-md transition-colors ${
                  layout === 'grid'
                    ? 'bg-white dark:bg-neutral-900 shadow-sm text-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLayout('list')}
                aria-label="List view"
                className={`p-1.5 rounded-md transition-colors ${
                  layout === 'list'
                    ? 'bg-white dark:bg-neutral-900 shadow-sm text-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search library"
                className="pl-9 pr-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#212121] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 w-44 sm:w-56"
              />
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
            <button
              type="button"
              onClick={onOpenNewNote}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New note</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6">
          {(['all', 'favorites', 'images', 'notes'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === t
                  ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl">
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              {items.length === 0 ? 'Your library is empty' : 'No matching items'}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
              {items.length === 0
                ? 'Upload an image or create a Markdown note to save it here.'
                : 'Try adjusting your search or filter.'}
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={onOpenNewNote}
                className="px-4 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition-opacity"
              >
                Create First Note
              </button>
            )}
          </div>
        ) : layout === 'list' ? (
          <div className="space-y-2">
            {filtered.map((item) => (
              <div
                key={item.id}
                onClick={() =>
                  item.type === 'image' && item.url
                    ? onOpenLightbox(item.url, item.title)
                    : onViewNote(item)
                }
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] hover:bg-neutral-50 dark:hover:bg-neutral-800/60 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.type === 'image' && item.url ? (
                    <img
                      src={item.url}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p
                      dir="auto"
                      className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate"
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {item.type === 'image' ? 'Image' : 'Note'} ·{' '}
                      <span className="tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(item.id);
                    }}
                    aria-label={item.favorite ? 'Remove favorite' : 'Favorite'}
                    className={`p-2 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-700 transition-colors ${
                      item.favorite ? 'text-amber-500' : 'text-neutral-400'
                    }`}
                  >
                    <Star
                      className="w-4 h-4"
                      fill={item.favorite ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteItem(item.id);
                    }}
                    aria-label={`Delete ${item.title}`}
                    className="p-2 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-700 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <div
                key={item.id}
                onClick={() =>
                  item.type === 'image' && item.url
                    ? onOpenLightbox(item.url, item.title)
                    : onViewNote(item)
                }
                className="group rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-[#1c1c1c] cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
              >
                {item.type === 'image' && item.url ? (
                  <div className="aspect-square bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                    <img
                      src={item.url}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                ) : (
                  <div className="aspect-square p-4 bg-neutral-50 dark:bg-[#222] flex flex-col justify-between">
                    <FileText className="w-5 h-5 text-neutral-500" />
                    <p
                      dir="auto"
                      className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-6 leading-relaxed"
                    >
                      {item.content}
                    </p>
                  </div>
                )}
                <div className="p-3 flex items-center justify-between gap-2">
                  <p
                    dir="auto"
                    className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate"
                  >
                    {item.title}
                  </p>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item.id);
                      }}
                      aria-label={item.favorite ? 'Remove favorite' : 'Favorite'}
                      className={`p-1 rounded ${
                        item.favorite
                          ? 'text-amber-500'
                          : 'text-neutral-400 hover:text-amber-500'
                      }`}
                    >
                      <Star
                        className="w-3.5 h-3.5"
                        fill={item.favorite ? 'currentColor' : 'none'}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteItem(item.id);
                      }}
                      aria-label={`Delete ${item.title}`}
                      className="p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
