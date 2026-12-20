import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileText,
  Menu,
  PanelRightOpen,
} from 'lucide-react';
import { CanvasPanel } from './components/CanvasPanel';
import { ChatView } from './components/ChatView';
import { ImagesView } from './components/ImagesView';
import { LibraryView } from './components/LibraryView';
import { Lightbox } from './components/Lightbox';
import { MapsView } from './components/MapsView';
import { MemoryModal } from './components/MemoryModal';
import { Modal } from './components/Modal';
import { PluginsView } from './components/PluginsView';
import { ScheduledView } from './components/ScheduledView';
import { Sidebar } from './components/Sidebar';
import type {
  AiMode,
  CanvasDocument,
  ChatAttachment,
  ChatMessage,
  ChatThread,
  LibraryItem,
  MemoryItem,
  PluginItem,
  PluginType,
  ProjectItem,
  ScheduledTask,
  ViewName,
} from './types/vela';
import { streamVelaChat } from './utils/api';
import { exportChatToPdf, exportChatToWord } from './utils/exportChat';
import { renderSafeMarkdown } from './utils/markdown';
import { speakText, stopSpeaking } from './utils/speech';
import {
  loadChats,
  loadLibrary,
  loadMemories,
  loadPlugins,
  loadProjects,
  loadScheduled,
  loadTheme,
  saveChats,
  saveLibrary,
  saveMemories,
  savePlugins,
  saveProjects,
  saveScheduled,
  saveTheme,
} from './utils/storage';

type ActiveModal =
  | null
  | { type: 'search-chats' }
  | { type: 'memory' }
  | { type: 'new-project' }
  | { type: 'new-note' }
  | { type: 'view-note'; item: LibraryItem }
  | { type: 'new-plugin' }
  | { type: 'new-scheduled' };

const VIEW_TITLES: Record<ViewName, string> = {
  chat: 'VELA',
  images: 'Images',
  library: 'Library',
  plugins: 'Plugins',
  scheduled: 'Scheduled',
  maps: 'Maps',
};

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [activeView, setActiveView] = useState<ViewName>('chat');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [aiMode, setAiMode] = useState<AiMode>('auto');
  const [thinkMode, setThinkMode] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [draft, setDraft] = useState('');

  const [chats, setChats] = useState<ChatThread[]>(() => loadChats());
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>(() => loadProjects());
  const [plugins, setPlugins] = useState<PluginItem[]>(() => loadPlugins());
  const [memories, setMemories] = useState<MemoryItem[]>(() => loadMemories());
  const [scheduled, setScheduled] = useState<ScheduledTask[]>(() =>
    loadScheduled()
  );
  const [library, setLibrary] = useState<LibraryItem[]>(() => loadLibrary());

  const [canvasDoc, setCanvasDoc] = useState<CanvasDocument | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const [modal, setModal] = useState<ActiveModal>(null);
  const [lightbox, setLightbox] = useState<{
    url: string;
    caption: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Modal form fields
  const [searchChatsQuery, setSearchChatsQuery] = useState('');
  const [projectNameInput, setProjectNameInput] = useState('');
  const [noteTitleInput, setNoteTitleInput] = useState('');
  const [noteBodyInput, setNoteBodyInput] = useState('');
  const [pluginNameInput, setPluginNameInput] = useState('');
  const [pluginDescInput, setPluginDescInput] = useState('');
  const [pluginTypeInput, setPluginTypeInput] = useState<PluginType>('plugins');
  const [schTitleInput, setSchTitleInput] = useState('');
  const [schPromptInput, setSchPromptInput] = useState('');
  const [schFreqInput, setSchFreqInput] = useState<
    'Daily' | 'Weekly' | 'Monthly'
  >('Daily');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => saveChats(chats), [chats]);
  useEffect(() => saveProjects(projects), [projects]);
  useEffect(() => savePlugins(plugins), [plugins]);
  useEffect(() => saveMemories(memories), [memories]);
  useEffect(() => saveScheduled(scheduled), [scheduled]);
  useEffect(() => saveLibrary(library), [library]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    if (exportMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [exportMenuOpen]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      abortRef.current?.abort();
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const currentChat = chats.find((c) => c.id === currentChatId) || null;
  const connectedPlugins = plugins.filter((p) => p.connected);
  const activeMemories = memories.filter((m) => m.enabled);

  const handleStopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
  };

  const handleSpeakMessage = useCallback(
    (msg: ChatMessage) => {
      if (speakingId === msg.id) {
        stopSpeaking();
        setSpeakingId(null);
        return;
      }
      setSpeakingId(msg.id);
      const started = speakText(msg.text, {
        onEnd: () => setSpeakingId((prev) => (prev === msg.id ? null : prev)),
        onError: () => {
          setSpeakingId(null);
          showToast('Voice playback unavailable in this browser');
        },
      });
      if (!started) setSpeakingId(null);
    },
    [speakingId, showToast]
  );

  const runStreamForChat = async (params: {
    targetChatId: string;
    historyPayload: Array<{ role: 'user' | 'assistant'; text: string }>;
    modeToUse: AiMode;
    attach: ChatAttachment | null;
  }) => {
    stopSpeaking();
    setSpeakingId(null);

    const assistantMsgId = `msg-${Date.now()}-a`;
    const placeholderMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      sources: [],
      reasoning: '',
      engineLabel: 'VELA',
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === params.targetChatId
          ? {
              ...c,
              messages: [...c.messages, placeholderMsg],
              updatedAt: Date.now(),
            }
          : c
      )
    );

    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);

    let accumulatedText = '';

    try {
      await streamVelaChat(
        {
          messages: params.historyPayload,
          mode: params.modeToUse,
          thinkMode,
          connectedPlugins: connectedPlugins.map((p) => p.name),
          memories: activeMemories.map((m) => m.content),
          attachment: params.attach,
        },
        {
          onDelta: (chunk) => {
            accumulatedText += chunk;
            const snapshot = accumulatedText;
            setChats((prev) =>
              prev.map((c) =>
                c.id === params.targetChatId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, text: snapshot } : m
                      ),
                    }
                  : c
              )
            );
          },
          onThought: (chunk) => {
            setChats((prev) =>
              prev.map((c) =>
                c.id === params.targetChatId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId
                          ? { ...m, reasoning: `${m.reasoning || ''}${chunk}` }
                          : m
                      ),
                    }
                  : c
              )
            );
          },
          onMeta: (meta) => {
            if (meta.cleanedText !== undefined) {
              accumulatedText = meta.cleanedText;
            }
            setChats((prev) =>
              prev.map((c) =>
                c.id === params.targetChatId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId
                          ? {
                              ...m,
                              ...(meta.cleanedText !== undefined
                                ? { text: meta.cleanedText }
                                : {}),
                              ...(meta.engineLabel
                                ? { engineLabel: meta.engineLabel }
                                : {}),
                              ...(meta.sources ? { sources: meta.sources } : {}),
                              ...(meta.reasoning
                                ? { reasoning: meta.reasoning }
                                : {}),
                              ...(meta.imageGenerationUnavailable !== undefined
                                ? {
                                    imageGenerationUnavailable:
                                      meta.imageGenerationUnavailable,
                                  }
                                : {}),
                            }
                          : m
                      ),
                    }
                  : c
              )
            );
          },
        },
        controller.signal
      );

      if (autoSpeak && accumulatedText.trim() && !controller.signal.aborted) {
        setSpeakingId(assistantMsgId);
        speakText(accumulatedText, {
          onEnd: () =>
            setSpeakingId((prev) => (prev === assistantMsgId ? null : prev)),
          onError: () => setSpeakingId(null),
        });
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        if (!accumulatedText.trim()) {
          setChats((prev) =>
            prev.map((c) =>
              c.id === params.targetChatId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId
                        ? { ...m, text: 'Generation stopped.' }
                        : m
                    ),
                  }
                : c
            )
          );
        }
      } else {
        const errText =
          err instanceof Error ? err.message : 'Something went wrong.';
        setChats((prev) =>
          prev.map((c) =>
            c.id === params.targetChatId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, text: `Sorry, I ran into an error: ${errText}` }
                      : m
                  ),
                }
              : c
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const submitMessage = async (
    overrideText?: string,
    overrideMode?: AiMode,
    startFresh = false
  ) => {
    if (isGenerating) return;
    const rawText = (overrideText !== undefined ? overrideText : draft).trim();
    const currentAttach = startFresh ? null : attachment;
    if (!rawText && !currentAttach) return;

    const modeToUse = overrideMode ?? aiMode;
    if (overrideMode) setAiMode(overrideMode);

    let targetChatId = startFresh ? null : currentChatId;
    const userMsgText =
      rawText ||
      (currentAttach?.isImage
        ? 'Analyze this image'
        : currentAttach?.isPdf
          ? `Summarize and analyze ${currentAttach.name}`
          : `Analyze ${currentAttach?.name}`);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      text: userMsgText,
      image: currentAttach?.isImage ? currentAttach.dataUrl || null : null,
      fileName: currentAttach?.name || null,
    };

    let historyPayload: Array<{ role: 'user' | 'assistant'; text: string }> = [];

    if (!targetChatId) {
      targetChatId = `chat-${Date.now()}`;
      const newChat: ChatThread = {
        id: targetChatId,
        title: (rawText || currentAttach?.name || 'New chat').slice(0, 42),
        messages: [userMsg],
        updatedAt: Date.now(),
      };
      setChats((prev) => [newChat, ...prev]);
      setCurrentChatId(targetChatId);
      historyPayload = [{ role: 'user', text: userMsgText }];
    } else {
      const existing = chats.find((c) => c.id === targetChatId);
      historyPayload = [
        ...(existing?.messages.map((m) => ({ role: m.role, text: m.text })) || []),
        { role: 'user', text: userMsgText },
      ];
      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                messages: [...c.messages, userMsg],
                updatedAt: Date.now(),
              }
            : c
        )
      );
    }

    setDraft('');
    setAttachment(null);
    setActiveView('chat');

    await runStreamForChat({
      targetChatId,
      historyPayload,
      modeToUse,
      attach: currentAttach,
    });
  };

  const handleEditUserMessage = async (messageId: string, newText: string) => {
    if (!currentChat || isGenerating) return;
    const idx = currentChat.messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;

    const updatedPrior = currentChat.messages.slice(0, idx);
    const editedUserMsg: ChatMessage = {
      ...currentChat.messages[idx],
      text: newText,
    };
    const nextMessages = [...updatedPrior, editedUserMsg];

    setChats((prev) =>
      prev.map((c) =>
        c.id === currentChat.id
          ? {
              ...c,
              title: idx === 0 ? newText.slice(0, 42) : c.title,
              messages: nextMessages,
              updatedAt: Date.now(),
            }
          : c
      )
    );

    await runStreamForChat({
      targetChatId: currentChat.id,
      historyPayload: nextMessages.map((m) => ({ role: m.role, text: m.text })),
      modeToUse: aiMode,
      attach: null,
    });
  };

  const handleRegenerateMessage = async (assistantMessageId: string) => {
    if (!currentChat || isGenerating) return;
    const idx = currentChat.messages.findIndex(
      (m) => m.id === assistantMessageId
    );
    if (idx <= 0) return;

    const keptMessages = currentChat.messages.slice(0, idx);
    setChats((prev) =>
      prev.map((c) =>
        c.id === currentChat.id
          ? { ...c, messages: keptMessages, updatedAt: Date.now() }
          : c
      )
    );

    await runStreamForChat({
      targetChatId: currentChat.id,
      historyPayload: keptMessages.map((m) => ({ role: m.role, text: m.text })),
      modeToUse: aiMode,
      attach: null,
    });
  };

  const handleSelectView = (view: ViewName) => {
    setActiveView(view);
    setMobileOpen(false);
    setExportMenuOpen(false);
  };

  const handleNewChat = () => {
    handleStopGeneration();
    stopSpeaking();
    setSpeakingId(null);
    setCurrentChatId(null);
    setAttachment(null);
    setDraft('');
    setMobileOpen(false);
    setExportMenuOpen(false);
  };

  const handleUploadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const item: LibraryItem = {
        id: `lib-${Date.now()}`,
        type: 'image',
        title: file.name,
        url: String(reader.result || ''),
        favorite: false,
        createdAt: Date.now(),
      };
      setLibrary((prev) => [item, ...prev]);
      showToast('Uploaded to Library');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveNote = (title: string, content: string) => {
    const item: LibraryItem = {
      id: `lib-${Date.now()}`,
      type: 'note',
      title: title.trim() || 'Untitled Note',
      content: content.trim(),
      favorite: false,
      createdAt: Date.now(),
    };
    setLibrary((prev) => [item, ...prev]);
    showToast('Saved to Library');
  };

  const handleTogglePlugin = (id: string) => {
    setPlugins((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next = !p.connected;
        showToast(next ? `${p.name} connected` : `${p.name} disconnected`);
        return { ...p, connected: next };
      })
    );
  };

  const handleDeleteChat = (id: string) => {
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (currentChatId === id) {
      setCurrentChatId(null);
    }
  };

  const matchingChats = chats.filter((c) =>
    c.title.toLowerCase().includes(searchChatsQuery.trim().toLowerCase())
  );

  return (
    <div className="bg-white dark:bg-[#171717] text-neutral-900 dark:text-neutral-100 h-screen w-screen overflow-hidden flex">
      <Sidebar
        activeView={activeView}
        mobileOpen={mobileOpen}
        theme={theme}
        connectedPluginCount={connectedPlugins.length}
        activeMemoryCount={activeMemories.length}
        projects={projects}
        chats={chats}
        currentChatId={currentChatId}
        onCloseMobile={() => setMobileOpen(false)}
        onSelectView={handleSelectView}
        onNewChat={handleNewChat}
        onOpenSearchChats={() => {
          setSearchChatsQuery('');
          setModal({ type: 'search-chats' });
        }}
        onOpenMemory={() => {
          setModal({ type: 'memory' });
          setMobileOpen(false);
        }}
        onOpenNewProject={() => {
          setProjectNameInput('');
          setModal({ type: 'new-project' });
        }}
        onSelectProject={(name) => {
          submitMessage(`Let's work on project: ${name}`, 'chat', true);
        }}
        onDeleteProject={(id) =>
          setProjects((prev) => prev.filter((p) => p.id !== id))
        }
        onSelectChat={(id) => {
          setCurrentChatId(id);
          setActiveView('chat');
          setMobileOpen(false);
        }}
        onDeleteChat={handleDeleteChat}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
      />

      <main className="flex-1 flex flex-col min-w-0 h-full bg-white dark:bg-[#171717] relative">
        {/* Top Bar */}
        <header className="h-14 px-4 sm:px-6 border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-4 shrink-0 bg-white dark:bg-[#171717] z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 -ml-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-neutral-100 truncate whitespace-nowrap">
              {VIEW_TITLES[activeView]}
            </h1>
          </div>

          {activeView === 'chat' && (
            <div className="flex items-center gap-2 shrink-0">
              {currentChat && currentChat.messages.length > 0 && (
                <div ref={exportMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setExportMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Export</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>

                  {exportMenuOpen && (
                    <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1e1e] shadow-xl py-1 z-30">
                      <button
                        type="button"
                        onClick={() => {
                          exportChatToPdf(currentChat);
                          setExportMenuOpen(false);
                          showToast('Opening PDF print dialog');
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>Export as PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          exportChatToWord(currentChat);
                          setExportMenuOpen(false);
                          showToast('Downloaded Word document');
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>Export as Word (.doc)</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  setCanvasDoc((prev) =>
                    prev
                      ? null
                      : {
                          title: 'Untitled Canvas',
                          content: '',
                          kind: 'markdown',
                        }
                  )
                }
                aria-pressed={Boolean(canvasDoc)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  canvasDoc
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                    : 'border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <PanelRightOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Canvas</span>
              </button>
            </div>
          )}
        </header>

        {/* Active View + Optional Side-by-Side Canvas */}
        <div className="flex-1 flex min-h-0 min-w-0 relative">
          {activeView === 'chat' && (
            <ChatView
              messages={currentChat?.messages || []}
              aiMode={aiMode}
              thinkMode={thinkMode}
              autoSpeak={autoSpeak}
              speakingId={speakingId}
              isGenerating={isGenerating}
              attachment={attachment}
              draft={draft}
              onDraftChange={setDraft}
              onSetAiMode={setAiMode}
              onToggleThinkMode={() => setThinkMode((prev) => !prev)}
              onToggleAutoSpeak={() => {
                setAutoSpeak((prev) => {
                  const next = !prev;
                  if (!next) {
                    stopSpeaking();
                    setSpeakingId(null);
                  }
                  showToast(next ? 'Auto voice reply on' : 'Auto voice reply off');
                  return next;
                });
              }}
              onSetAttachment={setAttachment}
              onSend={() => submitMessage()}
              onStop={handleStopGeneration}
              onEditMessage={handleEditUserMessage}
              onRegenerateMessage={handleRegenerateMessage}
              onSpeakMessage={handleSpeakMessage}
              onOpenCanvasDoc={(doc) => setCanvasDoc(doc)}
              onOpenLightbox={(url, caption) => setLightbox({ url, caption })}
              onToast={showToast}
            />
          )}

          {activeView === 'chat' && canvasDoc && (
            <CanvasPanel
              document={canvasDoc}
              onChange={setCanvasDoc}
              onClose={() => setCanvasDoc(null)}
              onSaveToLibrary={handleSaveNote}
              onToast={showToast}
            />
          )}

          {activeView === 'images' && (
            <ImagesView
              library={library}
              onUploadImage={handleUploadImage}
              onSavePromptNote={handleSaveNote}
              onOpenLightbox={(url, caption) => setLightbox({ url, caption })}
              onToast={showToast}
            />
          )}

          {activeView === 'library' && (
            <LibraryView
              items={library}
              onUploadImage={handleUploadImage}
              onOpenNewNote={() => {
                setNoteTitleInput('');
                setNoteBodyInput('');
                setModal({ type: 'new-note' });
              }}
              onToggleFavorite={(id) =>
                setLibrary((prev) =>
                  prev.map((i) =>
                    i.id === id ? { ...i, favorite: !i.favorite } : i
                  )
                )
              }
              onDeleteItem={(id) =>
                setLibrary((prev) => prev.filter((i) => i.id !== id))
              }
              onViewNote={(item) => setModal({ type: 'view-note', item })}
              onOpenLightbox={(url, caption) => setLightbox({ url, caption })}
            />
          )}

          {activeView === 'plugins' && (
            <PluginsView
              plugins={plugins}
              onToggleConnection={handleTogglePlugin}
              onOpenAddPlugin={() => {
                setPluginNameInput('');
                setPluginDescInput('');
                setPluginTypeInput('plugins');
                setModal({ type: 'new-plugin' });
              }}
            />
          )}

          {activeView === 'scheduled' && (
            <ScheduledView
              tasks={scheduled}
              onOpenAdd={() => {
                setSchTitleInput('');
                setSchPromptInput('');
                setSchFreqInput('Daily');
                setModal({ type: 'new-scheduled' });
              }}
              onRunNow={(task) =>
                submitMessage(task.prompt || task.title, 'chat', true)
              }
              onToggleActive={(id) =>
                setScheduled((prev) =>
                  prev.map((t) =>
                    t.id === id
                      ? {
                          ...t,
                          active: !t.active,
                          nextRun: !t.active ? 'Tomorrow, 9:00 AM' : 'Paused',
                        }
                      : t
                  )
                )
              }
              onDelete={(id) =>
                setScheduled((prev) => prev.filter((t) => t.id !== id))
              }
            />
          )}

          {activeView === 'maps' && <MapsView onToast={showToast} />}
        </div>
      </main>

      {/* Modals */}
      <MemoryModal
        open={modal?.type === 'memory'}
        memories={memories}
        onClose={() => setModal(null)}
        onAdd={(content) => {
          setMemories((prev) => [
            {
              id: `mem-${Date.now()}`,
              content,
              enabled: true,
              createdAt: Date.now(),
            },
            ...prev,
          ]);
          showToast('Memory saved');
        }}
        onUpdate={(id, content) =>
          setMemories((prev) =>
            prev.map((m) => (m.id === id ? { ...m, content } : m))
          )
        }
        onToggle={(id) =>
          setMemories((prev) =>
            prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m))
          )
        }
        onDelete={(id) =>
          setMemories((prev) => prev.filter((m) => m.id !== id))
        }
        onClearAll={() => {
          setMemories([]);
          showToast('All memories cleared');
        }}
      />

      <Modal
        open={modal?.type === 'search-chats'}
        title="Search Chats"
        onClose={() => setModal(null)}
      >
        <div className="space-y-3">
          <input
            type="text"
            autoFocus
            value={searchChatsQuery}
            onChange={(e) => setSearchChatsQuery(e.target.value)}
            placeholder="Type to search recent chats..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-neutral-400"
          />
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {matchingChats.length === 0 ? (
              <p className="text-xs text-neutral-500 text-center py-6">
                No matching chats
              </p>
            ) : (
              matchingChats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCurrentChatId(c.id);
                    setActiveView('chat');
                    setModal(null);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-sm truncate transition-colors"
                >
                  {c.title}
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={modal?.type === 'new-project'}
        title="New Project"
        onClose={() => setModal(null)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const name = projectNameInput.trim();
            if (!name) return;
            setProjects((prev) => [{ id: `proj-${Date.now()}`, name }, ...prev]);
            setModal(null);
            showToast('Project created');
          }}
        >
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1.5">
              Project Name
            </label>
            <input
              type="text"
              autoFocus
              value={projectNameInput}
              onChange={(e) => setProjectNameInput(e.target.value)}
              placeholder="e.g., Urdu Poetry Book, YouTube Channel"
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-neutral-400"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Create Project
          </button>
        </form>
      </Modal>

      <Modal
        open={modal?.type === 'new-note'}
        title="New Markdown Note"
        onClose={() => setModal(null)}
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!noteBodyInput.trim()) return;
            handleSaveNote(noteTitleInput, noteBodyInput);
            setModal(null);
          }}
        >
          <input
            type="text"
            autoFocus
            value={noteTitleInput}
            onChange={(e) => setNoteTitleInput(e.target.value)}
            placeholder="Note title"
            className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-neutral-400"
          />
          <textarea
            dir="auto"
            rows={6}
            value={noteBodyInput}
            onChange={(e) => setNoteBodyInput(e.target.value)}
            placeholder="Write your note here..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-neutral-400"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Save Note
          </button>
        </form>
      </Modal>

      <Modal
        open={modal?.type === 'view-note'}
        title={modal?.type === 'view-note' ? modal.item.title : ''}
        onClose={() => setModal(null)}
      >
        {modal?.type === 'view-note' && (
          <div
            dir="auto"
            className="prose-vela text-sm text-neutral-800 dark:text-neutral-200"
            dangerouslySetInnerHTML={{
              __html: renderSafeMarkdown(modal.item.content || ''),
            }}
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === 'new-plugin'}
        title="Add Custom Plugin or Skill"
        onClose={() => setModal(null)}
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            const name = pluginNameInput.trim();
            if (!name) return;
            const newPlugin: PluginItem = {
              id: `custom-${Date.now()}`,
              name,
              desc: pluginDescInput.trim() || 'Custom VELA integration',
              category: 'popular',
              type: pluginTypeInput,
              connected: true,
              color:
                'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
              icon: 'puzzle',
            };
            setPlugins((prev) => [newPlugin, ...prev]);
            setModal(null);
            showToast(`${name} added`);
          }}
        >
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Name
            </label>
            <input
              type="text"
              autoFocus
              value={pluginNameInput}
              onChange={(e) => setPluginNameInput(e.target.value)}
              placeholder="e.g., Notion Workspace"
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-neutral-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Description
            </label>
            <input
              type="text"
              value={pluginDescInput}
              onChange={(e) => setPluginDescInput(e.target.value)}
              placeholder="What does this plugin or skill do?"
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-neutral-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Type
            </label>
            <select
              value={pluginTypeInput}
              onChange={(e) => setPluginTypeInput(e.target.value as PluginType)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1c1c1c] text-sm focus:outline-none focus:border-neutral-400"
            >
              <option value="plugins">Plugin</option>
              <option value="skills">Skill</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Add to VELA
          </button>
        </form>
      </Modal>

      <Modal
        open={modal?.type === 'new-scheduled'}
        title="New Scheduled Task"
        onClose={() => setModal(null)}
      >
        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            const title = schTitleInput.trim();
            if (!title) return;
            const task: ScheduledTask = {
              id: `sch-${Date.now()}`,
              title,
              prompt: schPromptInput.trim() || title,
              nextRun: 'Tomorrow, 9:00 AM',
              schedule: schFreqInput,
              active: true,
            };
            setScheduled((prev) => [task, ...prev]);
            setModal(null);
            showToast('Scheduled task added');
          }}
        >
          <input
            type="text"
            autoFocus
            value={schTitleInput}
            onChange={(e) => setSchTitleInput(e.target.value)}
            placeholder="Task title (e.g., Morning Tech News)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-neutral-400"
          />
          <textarea
            rows={3}
            value={schPromptInput}
            onChange={(e) => setSchPromptInput(e.target.value)}
            placeholder="What should VELA do when this runs?"
            className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-sm focus:outline-none focus:border-neutral-400"
          />
          <select
            value={schFreqInput}
            onChange={(e) =>
              setSchFreqInput(e.target.value as 'Daily' | 'Weekly' | 'Monthly')
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1c1c1c] text-sm focus:outline-none focus:border-neutral-400"
          >
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
          </select>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Save Task
          </button>
        </form>
      </Modal>

      <Lightbox image={lightbox} onClose={() => setLightbox(null)} />

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium shadow-xl"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
