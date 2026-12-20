import { useState } from 'react';
import {
  Blocks,
  BookmarkCheck,
  ChevronDown,
  Clock,
  Folder,
  Image as ImageIcon,
  LayoutGrid,
  Library,
  MapPin,
  Moon,
  PanelLeftClose,
  Plus,
  Search,
  SquarePen,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatThread, ProjectItem, ViewName } from '../types/vela';
import { VelaMark } from './VelaMark';

interface SidebarProps {
  activeView: ViewName;
  mobileOpen: boolean;
  theme: 'light' | 'dark';
  connectedPluginCount: number;
  activeMemoryCount: number;
  projects: ProjectItem[];
  chats: ChatThread[];
  currentChatId: string | null;
  onCloseMobile: () => void;
  onSelectView: (view: ViewName) => void;
  onNewChat: () => void;
  onOpenSearchChats: () => void;
  onOpenMemory: () => void;
  onOpenNewProject: () => void;
  onSelectProject: (name: string) => void;
  onDeleteProject: (id: string) => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onToggleTheme: () => void;
}

export function Sidebar({
  activeView,
  mobileOpen,
  theme,
  connectedPluginCount,
  activeMemoryCount,
  projects,
  chats,
  currentChatId,
  onCloseMobile,
  onSelectView,
  onNewChat,
  onOpenSearchChats,
  onOpenMemory,
  onOpenNewProject,
  onSelectProject,
  onDeleteProject,
  onSelectChat,
  onDeleteChat,
  onToggleTheme,
}: SidebarProps) {
  const [moreOpen, setMoreOpen] = useState(
    activeView === 'scheduled' || activeView === 'maps'
  );

  const navItemClass = (isActive: boolean) =>
    `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-neutral-200/80 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-semibold'
        : 'text-neutral-600 dark:text-neutral-300 font-medium hover:bg-neutral-200/60 dark:hover:bg-neutral-800/70'
    }`;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden backdrop-blur-[1px]"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 w-[264px] shrink-0 bg-[#f6f6f7] dark:bg-[#111111] border-r border-neutral-200/80 dark:border-neutral-800 flex flex-col transform transition-transform duration-200 ease-out md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="h-14 px-4 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectView('chat');
              onNewChat();
            }}
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 rounded-lg"
          >
            <VelaMark size="md" />
            <span className="text-[17px] font-bold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
              VELA
            </span>
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenSearchChats}
              title="Search chats"
              aria-label="Search chats"
              className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              title="Close sidebar"
              aria-label="Close sidebar"
              className="md:hidden p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="px-2.5 space-y-0.5 shrink-0" aria-label="Workspace navigation">
          <button
            type="button"
            onClick={() => {
              onSelectView('chat');
              onNewChat();
            }}
            className={navItemClass(activeView === 'chat' && !currentChatId)}
          >
            <SquarePen className="w-4 h-4 shrink-0" />
            <span>New chat</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('images')}
            className={navItemClass(activeView === 'images')}
          >
            <ImageIcon className="w-4 h-4 shrink-0" />
            <span>Images</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('library')}
            className={navItemClass(activeView === 'library')}
          >
            <Library className="w-4 h-4 shrink-0" />
            <span>Library</span>
          </button>

          <button
            type="button"
            onClick={onOpenMemory}
            className={`${navItemClass(false)} justify-between`}
          >
            <span className="flex items-center gap-3">
              <BookmarkCheck className="w-4 h-4 shrink-0" />
              <span>Memory</span>
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums font-mono">
              {activeMemoryCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('plugins')}
            className={`${navItemClass(activeView === 'plugins')} justify-between`}
          >
            <span className="flex items-center gap-3">
              <Blocks className="w-4 h-4 shrink-0" />
              <span>Plugins</span>
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums font-mono">
              {connectedPluginCount}
            </span>
          </button>

          <div>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/70 transition-colors"
            >
              <span className="flex items-center gap-3">
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>More</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-neutral-400 transition-transform duration-150 ${
                  moreOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {moreOpen && (
              <div className="pl-4 mt-0.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => onSelectView('scheduled')}
                  className={navItemClass(activeView === 'scheduled')}
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Scheduled</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectView('maps')}
                  className={navItemClass(activeView === 'maps')}
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>Maps</span>
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Scrollable Projects & Recents */}
        <div className="flex-1 overflow-y-auto px-3 mt-5 space-y-5">
          <div>
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                Projects
              </span>
              <button
                type="button"
                onClick={onOpenNewProject}
                title="New project"
                aria-label="New project"
                className="p-1 rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {projects.length === 0 ? (
                <p className="px-2 py-1 text-xs text-neutral-400">No projects</p>
              ) : (
                projects.map((p) => (
                  <div
                    key={p.id}
                    className="group flex items-center justify-between px-2 py-1.5 rounded-lg text-sm text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/70 transition-colors cursor-pointer"
                    onClick={() => onSelectProject(p.name)}
                  >
                    <span className="flex items-center gap-2 truncate min-w-0">
                      <Folder className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span dir="auto" className="truncate">
                        {p.name}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(p.id);
                      }}
                      aria-label={`Delete project ${p.name}`}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="px-2 mb-1.5">
              <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                Recents
              </span>
            </div>
            <div className="space-y-0.5">
              {chats.length === 0 ? (
                <p className="px-2 py-1 text-xs text-neutral-400">
                  No recent chats
                </p>
              ) : (
                chats.map((c) => {
                  const isActive = c.id === currentChatId && activeView === 'chat';
                  return (
                    <div
                      key={c.id}
                      onClick={() => onSelectChat(c.id)}
                      className={`group flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-sm transition-colors ${
                        isActive
                          ? 'bg-neutral-200/80 dark:bg-neutral-800 font-medium text-neutral-900 dark:text-neutral-100'
                          : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/70'
                      }`}
                    >
                      <span dir="auto" className="truncate flex-1">
                        {c.title}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteChat(c.id);
                        }}
                        aria-label={`Delete chat ${c.title}`}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-neutral-200/80 dark:border-neutral-800 shrink-0">
          <div className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60 transition-colors">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold flex items-center justify-center shrink-0">
                MR
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                  Muhammad Raza
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  Founder · Workspace
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
