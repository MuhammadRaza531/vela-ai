import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { MemoryItem } from '../types/vela';
import { Modal } from './Modal';

interface MemoryModalProps {
  open: boolean;
  memories: MemoryItem[];
  onClose: () => void;
  onAdd: (content: string) => void;
  onUpdate: (id: string, content: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function MemoryModal({
  open,
  memories,
  onClose,
  onAdd,
  onUpdate,
  onToggle,
  onDelete,
  onClearAll,
}: MemoryModalProps) {
  const [newMemory, setNewMemory] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMemory.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewMemory('');
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    onUpdate(id, trimmed);
    setEditingId(null);
    setEditingText('');
  };

  return (
    <Modal open={open} title="Personal Memory" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          VELA remembers your preferences, work, and writing style across every new chat.
        </p>

        <form onSubmit={handleAdd} className="flex items-center gap-2">
          <input
            type="text"
            dir="auto"
            value={newMemory}
            onChange={(e) => setNewMemory(e.target.value)}
            placeholder="e.g., Prefer concise Urdu answers or TypeScript code"
            className="flex-1 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400"
          />
          <button
            type="submit"
            disabled={!newMemory.trim()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {memories.length === 0 ? (
            <p className="text-xs text-neutral-400 text-center py-8 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl">
              No saved memories yet.
            </p>
          ) : (
            memories.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2.5 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#232323]"
              >
                {editingId === item.id ? (
                  <div className="flex-1 flex items-center gap-1.5">
                    <input
                      type="text"
                      dir="auto"
                      autoFocus
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveEdit(item.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="flex-1 px-2.5 py-1 rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-[#1a1a1a] text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(item.id)}
                      aria-label="Save memory"
                      className="p-1 text-emerald-600 dark:text-emerald-400"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel edit"
                      className="p-1 text-neutral-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onToggle(item.id)}
                      aria-pressed={item.enabled}
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        item.enabled
                          ? 'bg-neutral-900 border-neutral-900 text-white dark:bg-neutral-100 dark:border-neutral-100 dark:text-neutral-900'
                          : 'border-neutral-300 dark:border-neutral-600'
                      }`}
                    >
                      {item.enabled && <Check className="w-3 h-3" />}
                    </button>
                    <p
                      dir="auto"
                      className={`flex-1 text-xs leading-relaxed ${
                        item.enabled
                          ? 'text-neutral-800 dark:text-neutral-200'
                          : 'text-neutral-400 line-through'
                      }`}
                    >
                      {item.content}
                    </p>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditingText(item.content);
                        }}
                        aria-label="Edit memory"
                        className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label="Delete memory"
                        className="p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {memories.length > 0 && (
          <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs">
            <span className="text-neutral-500 tabular-nums">
              {memories.filter((m) => m.enabled).length} of {memories.length} active
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="text-red-600 dark:text-red-400 hover:underline font-medium"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
