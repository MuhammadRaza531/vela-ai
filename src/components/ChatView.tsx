import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Brain,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  MessageSquare,
  Mic,
  PanelRightOpen,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AiMode,
  CanvasDocument,
  ChatAttachment,
  ChatMessage,
} from '../types/vela';
import { extractLegacyThinkTag, renderSafeMarkdown } from '../utils/markdown';
import { startVoiceDictation } from '../utils/voice';
import { VelaMark } from './VelaMark';

interface ChatViewProps {
  messages: ChatMessage[];
  aiMode: AiMode;
  thinkMode: boolean;
  autoSpeak: boolean;
  speakingId: string | null;
  isGenerating: boolean;
  attachment: ChatAttachment | null;
  draft: string;
  onDraftChange: (value: string) => void;
  onSetAiMode: (mode: AiMode) => void;
  onToggleThinkMode: () => void;
  onToggleAutoSpeak: () => void;
  onSetAttachment: (attachment: ChatAttachment | null) => void;
  onSend: () => void;
  onStop: () => void;
  onEditMessage: (messageId: string, newText: string) => void;
  onRegenerateMessage: (assistantMessageId: string) => void;
  onSpeakMessage: (message: ChatMessage) => void;
  onOpenCanvasDoc: (doc: CanvasDocument) => void;
  onOpenLightbox: (url: string, caption: string) => void;
  onToast: (message: string) => void;
}

const MODE_OPTIONS: Array<{ id: AiMode; label: string; icon: typeof Sparkles }> = [
  { id: 'auto', label: 'Auto', icon: Sparkles },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'research', label: 'Research', icon: Globe },
  { id: 'image', label: 'Prompt Studio', icon: Wand2 },
];

const PLACEHOLDERS: Record<AiMode, string> = {
  auto: 'Ask VELA anything or attach a PDF / image...',
  chat: 'Chat with VELA...',
  research: 'Ask a research question for cited web sources...',
  image: 'Describe a visual concept to craft a detailed prompt...',
};

function detectCanvasKind(content: string, lang?: string): CanvasDocument {
  const lowerLang = (lang || '').toLowerCase();
  if (
    lowerLang === 'html' ||
    lowerLang === 'htm' ||
    /<!doctype html|<html[\s>]/i.test(content)
  ) {
    return {
      title: 'HTML Preview',
      content,
      kind: 'html',
      language: 'html',
    };
  }
  if (lowerLang && lowerLang !== 'markdown' && lowerLang !== 'md') {
    return {
      title: `Snippet (${lowerLang})`,
      content,
      kind: 'code',
      language: lowerLang,
    };
  }
  return {
    title: 'VELA Document',
    content,
    kind: 'markdown',
  };
}

export function ChatView({
  messages,
  aiMode,
  thinkMode,
  autoSpeak,
  speakingId,
  isGenerating,
  attachment,
  draft,
  onDraftChange,
  onSetAiMode,
  onToggleThinkMode,
  onToggleAutoSpeak,
  onSetAttachment,
  onSend,
  onStop,
  onEditMessage,
  onRegenerateMessage,
  onSpeakMessage,
  onOpenCanvasDoc,
  onOpenLightbox,
  onToast,
}: ChatViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [listening, setListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [draft]);

  // Attach Copy + Open in Canvas buttons to rendered code blocks
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const pres = container.querySelectorAll('pre');
    pres.forEach((pre) => {
      if (pre.querySelector('.code-actions-bar')) return;

      const codeEl = pre.querySelector('code');
      const className = codeEl?.className || '';
      const langMatch = className.match(/language-([a-z0-9_-]+)/i);
      const lang = langMatch?.[1] || '';

      const bar = document.createElement('div');
      bar.className =
        'code-actions-bar absolute top-2 right-2.5 flex items-center gap-1.5 font-sans';

      const canvasBtn = document.createElement('button');
      canvasBtn.type = 'button';
      canvasBtn.className =
        'px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] text-neutral-200 transition-colors';
      canvasBtn.textContent = 'Canvas';
      canvasBtn.addEventListener('click', () => {
        const codeText = codeEl?.innerText || pre.innerText;
        onOpenCanvasDoc(detectCanvasKind(codeText, lang));
      });

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className =
        'px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] text-neutral-200 transition-colors';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', () => {
        const codeText = codeEl?.innerText || pre.innerText;
        navigator.clipboard?.writeText(codeText).catch(() => {});
        copyBtn.textContent = 'Copied';
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1500);
      });

      bar.appendChild(canvasBtn);
      bar.appendChild(copyBtn);
      pre.appendChild(bar);
    });
  }, [messages, onOpenCanvasDoc]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    if (file.type.startsWith('image/')) {
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.split(',')[1] || '';
        onSetAttachment({
          name: file.name,
          mimeType: file.type,
          isImage: true,
          dataUrl,
          base64,
        });
      };
      reader.readAsDataURL(file);
    } else if (
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf')
    ) {
      if (file.size > 18 * 1024 * 1024) {
        onToast('PDF must be under 18 MB');
        event.target.value = '';
        return;
      }
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.split(',')[1] || '';
        onSetAttachment({
          name: file.name,
          mimeType: 'application/pdf',
          isImage: false,
          isPdf: true,
          base64,
        });
        onToast(`Loaded PDF: ${file.name}`);
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = () => {
        onSetAttachment({
          name: file.name,
          mimeType: file.type || 'text/plain',
          isImage: false,
          textContent: String(reader.result || ''),
        });
      };
      reader.readAsText(file);
    }
    event.target.value = '';
  };

  const handleCopy = (msg: ChatMessage) => {
    navigator.clipboard?.writeText(msg.text || '').catch(() => {});
    setCopiedId(msg.id);
    onToast('Copied to clipboard');
    setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1600);
  };

  const handleVoice = () => {
    startVoiceDictation({
      onStart: () => setListening(true),
      onEnd: () => setListening(false),
      onUnsupported: () => onToast('Voice input is not supported in this browser'),
      onTranscript: (transcript) => {
        onDraftChange(draft ? `${draft} ${transcript}` : transcript);
      },
    });
  };

  const renderModeBar = (centered: boolean) => (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${
        centered ? 'justify-center' : 'mb-2.5'
      }`}
      role="tablist"
      aria-label="Assistant mode"
    >
      {MODE_OPTIONS.map((opt) => {
        const IconComp = opt.icon;
        const active = aiMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSetAiMode(opt.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
            }`}
          >
            <IconComp className="w-3.5 h-3.5" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );

  const hasMessages = messages.length > 0;

  return (
    <section className="flex-1 flex flex-col min-h-0 min-w-0 relative">
      {/* Scrollable Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        {!hasMessages ? (
          <div className="max-w-2xl mx-auto h-full flex flex-col items-center justify-center text-center py-10">
            <div className="mb-5">
              <VelaMark size="lg" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 mb-2">
              Ready when you are.
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6 max-w-md">
              Ask questions with live streaming replies, upload PDFs or photos, preview code in Canvas, and listen with voice replies.
            </p>
            {renderModeBar(true)}
          </div>
        ) : (
          <div
            ref={messagesContainerRef}
            className="max-w-3xl mx-auto space-y-6 pb-6"
          >
            {messages.map((msg, index) => {
              if (msg.role === 'user') {
                const isEditing = editingId === msg.id;
                return (
                  <div key={msg.id} className="group flex flex-col items-end">
                    {isEditing ? (
                      <div className="w-full max-w-[88%] rounded-2xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-[#242424] p-3 space-y-2.5">
                        <textarea
                          dir="auto"
                          rows={3}
                          autoFocus
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              if (editingDraft.trim()) {
                                onEditMessage(msg.id, editingDraft.trim());
                                setEditingId(null);
                              }
                            }
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="w-full bg-transparent resize-none border-0 focus:outline-none text-[15px] text-neutral-900 dark:text-neutral-100 leading-relaxed"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={!editingDraft.trim() || isGenerating}
                            onClick={() => {
                              if (!editingDraft.trim()) return;
                              onEditMessage(msg.id, editingDraft.trim());
                              setEditingId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity"
                          >
                            Save &amp; Send
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 bg-neutral-100 dark:bg-[#262626] text-neutral-900 dark:text-neutral-100 text-[15px] leading-relaxed">
                          {msg.image && (
                            <img
                              src={msg.image}
                              alt="Attached upload"
                              referrerPolicy="no-referrer"
                              onClick={() =>
                                onOpenLightbox(msg.image!, 'Attached photo')
                              }
                              className="max-h-56 rounded-xl mb-2 cursor-pointer object-cover"
                            />
                          )}
                          {msg.fileName && !msg.image && (
                            <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5 flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{msg.fileName}</span>
                            </div>
                          )}
                          <div dir="auto" className="whitespace-pre-wrap">
                            {msg.text}
                          </div>
                        </div>

                        {!isGenerating && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(msg.id);
                              setEditingDraft(msg.text);
                            }}
                            title="Edit message"
                            aria-label="Edit message"
                            className="mt-1 p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              }

              const parsed = extractLegacyThinkTag(msg.text);
              const reasoning = msg.reasoning || parsed.thought;
              const htmlContent = renderSafeMarkdown(parsed.body);
              const isStreamingThis =
                isGenerating && index === messages.length - 1;
              const isSpeakingThis = speakingId === msg.id;

              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <div className="mt-0.5">
                    <VelaMark size="md" />
                  </div>
                  <div className="flex-1 min-w-0">
                    {msg.engineLabel && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5 font-medium">
                        {msg.engineLabel}
                      </p>
                    )}

                    {reasoning && (
                      <details className="mb-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1d1d1d] px-3.5 py-2.5 text-xs">
                        <summary className="cursor-pointer font-medium text-neutral-600 dark:text-neutral-300 select-none">
                          VELA&apos;s Reasoning
                        </summary>
                        <div
                          dir="auto"
                          className="mt-2 text-neutral-600 dark:text-neutral-400 whitespace-pre-wrap leading-relaxed"
                        >
                          {reasoning}
                        </div>
                      </details>
                    )}

                    {parsed.body ? (
                      <div
                        dir="auto"
                        className="prose-vela text-[15px] text-neutral-900 dark:text-neutral-100"
                        dangerouslySetInnerHTML={{ __html: htmlContent }}
                      />
                    ) : isStreamingThis ? (
                      <div
                        className="pt-2 flex items-center gap-1.5 text-neutral-400"
                        aria-label="Generating response"
                      >
                        <span className="typing-dot" />
                        <span className="typing-dot" />
                        <span className="typing-dot" />
                      </div>
                    ) : null}

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap gap-x-4 gap-y-2">
                        {msg.sources.slice(0, 6).map((source, idx) => (
                          <a
                            key={`${source.uri}-${idx}`}
                            href={source.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline max-w-[260px]"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{source.title}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {!isStreamingThis && parsed.body && (
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg)}
                          title="Copy response"
                          aria-label="Copy response"
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSpeakMessage(msg)}
                          title={isSpeakingThis ? 'Stop reading' : 'Read aloud'}
                          aria-label={isSpeakingThis ? 'Stop reading' : 'Read aloud'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isSpeakingThis
                              ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
                              : 'text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {isSpeakingThis ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onRegenerateMessage(msg.id)}
                          disabled={isGenerating}
                          title="Regenerate response"
                          aria-label="Regenerate response"
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onOpenCanvasDoc({
                              title: 'VELA Document',
                              content: parsed.body,
                              kind: 'markdown',
                            })
                          }
                          title="Open in Canvas"
                          aria-label="Open response in Canvas"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        >
                          <PanelRightOpen className="w-3.5 h-3.5" />
                          <span>Canvas</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="px-4 sm:px-6 pb-4 pt-2 bg-white dark:bg-[#171717] shrink-0">
        <div className="max-w-3xl mx-auto">
          {hasMessages && renderModeBar(false)}

          {attachment && (
            <div className="mb-2 flex items-center gap-2.5 p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 w-fit max-w-full">
              {attachment.isImage && attachment.dataUrl ? (
                <img
                  src={attachment.dataUrl}
                  alt={attachment.name}
                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200 truncate max-w-[200px]">
                  {attachment.name}
                </p>
                <p className="text-[11px] text-neutral-500">
                  {attachment.isPdf ? 'PDF document ready' : 'Attached to message'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSetAttachment(null)}
                aria-label="Remove attachment"
                className="p-1 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#212121] focus-within:border-neutral-400 dark:focus-within:border-neutral-500 transition-colors px-3 py-2 flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept="image/*,.pdf,.txt,.md,.json,.csv,.js,.ts,.tsx,.py,.html,.css"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach photo, PDF, or file"
              aria-label="Attach photo, PDF, or file"
              className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0"
            >
              <Plus className="w-5 h-5" />
            </button>

            <textarea
              ref={textareaRef}
              dir="auto"
              rows={1}
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  onSend();
                }
              }}
              placeholder={PLACEHOLDERS[aiMode]}
              className="flex-1 bg-transparent resize-none border-0 focus:ring-0 focus:outline-none text-[15px] text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 py-2 max-h-40 leading-relaxed"
            />

            <div className="flex items-center gap-1 shrink-0 pb-0.5">
              <button
                type="button"
                onClick={onToggleThinkMode}
                title="Toggle deeper reasoning"
                aria-pressed={thinkMode}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  thinkMode
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <Brain className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Think</span>
              </button>

              <button
                type="button"
                onClick={onToggleAutoSpeak}
                title={autoSpeak ? 'Auto voice reply on' : 'Auto voice reply off'}
                aria-pressed={autoSpeak}
                className={`p-2 rounded-lg transition-colors ${
                  autoSpeak
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {autoSpeak ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleVoice}
                title="Voice input"
                aria-label="Voice input"
                className={`p-2 rounded-lg transition-colors ${
                  listening
                    ? 'text-red-600 bg-red-50 dark:bg-red-950/40'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>

              {isGenerating ? (
                <button
                  type="button"
                  onClick={onStop}
                  title="Stop generating"
                  aria-label="Stop generating"
                  className="w-9 h-9 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center transition-colors shrink-0 hover:opacity-90"
                >
                  <Square className="w-3.5 h-3.5" fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSend}
                  disabled={!draft.trim() && !attachment}
                  title="Send message"
                  aria-label="Send message"
                  className="w-9 h-9 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-center text-neutral-400 mt-2">
            VELA can make mistakes. Verify important details.
          </p>
        </div>
      </div>
    </section>
  );
}
