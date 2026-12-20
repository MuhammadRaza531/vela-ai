import { useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import type { PluginItem, PluginType } from '../types/vela';
import { Icon } from './Icon';

interface PluginsViewProps {
  plugins: PluginItem[];
  onToggleConnection: (id: string) => void;
  onOpenAddPlugin: () => void;
}

export function PluginsView({
  plugins,
  onToggleConnection,
  onOpenAddPlugin,
}: PluginsViewProps) {
  const [tab, setTab] = useState<PluginType>('plugins');
  const [query, setQuery] = useState('');
  const [manageOnly, setManageOnly] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = plugins.filter((p) => {
    if (p.type !== tab) return false;
    if (manageOnly && !p.connected) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)
    );
  });

  const popular = filtered.filter((p) => p.category === 'popular');
  const noteworthy = filtered.filter((p) => p.category !== 'popular');

  const renderCard = (p: PluginItem) => (
    <div
      key={p.id}
      className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`w-10 h-10 rounded-xl ${p.color} flex items-center justify-center shrink-0`}
        >
          <Icon name={p.icon} className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            {p.name}
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
            {p.desc}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onToggleConnection(p.id)}
        title={p.connected ? 'Disconnect' : 'Connect'}
        aria-label={`${p.connected ? 'Disconnect' : 'Connect'} ${p.name}`}
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
          p.connected
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
        }`}
      >
        {p.connected ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
      </button>
    </div>
  );

  return (
    <section className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Plugins
          </h2>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search plugins"
                className="pl-9 pr-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#212121] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 w-full sm:w-56"
              />
            </div>
            <button
              type="button"
              onClick={onOpenAddPlugin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3 mb-6 gap-4">
          <div className="flex items-center gap-1.5">
            {(['plugins', 'skills'] as const).map((t) => (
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
                {t === 'plugins' ? 'Plugins' : 'Skills'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setManageOnly((prev) => !prev)}
            className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0"
          >
            {manageOnly ? 'Show all' : 'Manage connected'}
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-14 text-sm text-neutral-500 dark:text-neutral-400">
            No matching items found.
          </div>
        ) : (
          <div className="space-y-8">
            {popular.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
                  Popular
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {popular.map(renderCard)}
                </div>
              </div>
            )}

            {noteworthy.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
                  New &amp; Noteworthy
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {noteworthy.map(renderCard)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
