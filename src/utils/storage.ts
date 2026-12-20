import { DEFAULT_PLUGINS, DEFAULT_SCHEDULED } from '../constants/defaults';
import type {
  ChatThread,
  LibraryItem,
  MemoryItem,
  PluginItem,
  ProjectItem,
  ScheduledTask,
} from '../types/vela';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadChats(): ChatThread[] {
  return safeParse<ChatThread[]>(localStorage.getItem('vela_chats'), []);
}

export function saveChats(chats: ChatThread[]): void {
  localStorage.setItem('vela_chats', JSON.stringify(chats));
}

export function loadProjects(): ProjectItem[] {
  return safeParse<ProjectItem[]>(localStorage.getItem('vela_projects'), []);
}

export function saveProjects(projects: ProjectItem[]): void {
  localStorage.setItem('vela_projects', JSON.stringify(projects));
}

export function loadPlugins(): PluginItem[] {
  const savedRaw = localStorage.getItem('vela_plugins');
  if (!savedRaw) return DEFAULT_PLUGINS.map((p) => ({ ...p }));
  try {
    const saved = (JSON.parse(savedRaw) as PluginItem[]).filter(
      (p) => p.id !== 'gmail'
    );
    const existingIds = new Set(saved.map((p) => p.id));
    for (const def of DEFAULT_PLUGINS) {
      if (!existingIds.has(def.id)) {
        saved.push({ ...def });
      }
    }
    return saved;
  } catch {
    return DEFAULT_PLUGINS.map((p) => ({ ...p }));
  }
}

export function savePlugins(plugins: PluginItem[]): void {
  localStorage.setItem('vela_plugins', JSON.stringify(plugins));
}

export function loadScheduled(): ScheduledTask[] {
  return safeParse<ScheduledTask[]>(
    localStorage.getItem('vela_scheduled'),
    DEFAULT_SCHEDULED.map((t) => ({ ...t }))
  );
}

export function saveScheduled(tasks: ScheduledTask[]): void {
  localStorage.setItem('vela_scheduled', JSON.stringify(tasks));
}

export function loadLibrary(): LibraryItem[] {
  return safeParse<LibraryItem[]>(localStorage.getItem('vela_library'), []);
}

export function saveLibrary(items: LibraryItem[]): void {
  localStorage.setItem('vela_library', JSON.stringify(items));
}

export function loadMemories(): MemoryItem[] {
  return safeParse<MemoryItem[]>(localStorage.getItem('vela_memories'), []);
}

export function saveMemories(memories: MemoryItem[]): void {
  localStorage.setItem('vela_memories', JSON.stringify(memories));
}

export function loadTheme(): 'light' | 'dark' {
  return localStorage.getItem('vela_theme') === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  localStorage.setItem('vela_theme', theme);
}
