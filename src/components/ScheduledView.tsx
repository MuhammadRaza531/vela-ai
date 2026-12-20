import { useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import type { ScheduledTask } from '../types/vela';

interface ScheduledViewProps {
  tasks: ScheduledTask[];
  onOpenAdd: () => void;
  onRunNow: (task: ScheduledTask) => void;
  onToggleActive: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ScheduledView({
  tasks,
  onOpenAdd,
  onRunNow,
  onToggleActive,
  onDelete,
}: ScheduledViewProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const rows = tasks.filter((t) =>
    q ? t.title.toLowerCase().includes(q) : true
  );

  return (
    <section className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Scheduled
          </h2>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks"
                className="pl-9 pr-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#212121] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 w-full sm:w-52"
              />
            </div>
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-[#1c1c1c]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                  <th className="py-3 px-5">Task</th>
                  <th className="py-3 px-4">State</th>
                  <th className="py-3 px-4">Next run</th>
                  <th className="py-3 px-4">Frequency</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-sm">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400"
                    >
                      No scheduled tasks found.
                    </td>
                  </tr>
                ) : (
                  rows.map((t) => (
                    <tr
                      key={t.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors"
                    >
                      <td className="py-3 px-5 font-medium text-neutral-900 dark:text-neutral-100">
                        {t.title}
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-600 dark:text-neutral-300">
                        {t.active ? 'Active' : 'Paused'}
                      </td>
                      <td className="py-3 px-4 text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {t.active ? t.nextRun || 'Tomorrow, 9:00 AM' : 'Paused'}
                      </td>
                      <td className="py-3 px-4 text-neutral-500 dark:text-neutral-400">
                        {t.schedule}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => onRunNow(t)}
                          className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-medium hover:opacity-85 transition-opacity"
                        >
                          Run now
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleActive(t.id)}
                          className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        >
                          {t.active ? 'Pause' : 'Resume'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(t.id)}
                          aria-label={`Delete ${t.title}`}
                          className="p-1.5 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 align-middle transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
