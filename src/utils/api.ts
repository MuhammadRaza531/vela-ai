import type {
  AiMode,
  ChatAttachment,
  PlaceResult,
  SourceLink,
  UserLocation,
} from '../types/vela';

export interface VelaChatResponse {
  text: string;
  sources: SourceLink[];
  reasoning: string;
  engineLabel: string;
  imageGenerationUnavailable?: boolean;
}

export interface VelaStreamHandlers {
  onDelta: (chunk: string) => void;
  onThought?: (chunk: string) => void;
  onMeta?: (meta: {
    engineLabel?: string;
    sources?: SourceLink[];
    reasoning?: string;
    cleanedText?: string;
    imageGenerationUnavailable?: boolean;
  }) => void;
}

export async function streamVelaChat(
  params: {
    messages: Array<{ role: 'user' | 'assistant'; text: string }>;
    mode: AiMode;
    thinkMode: boolean;
    connectedPlugins: string[];
    memories: string[];
    attachment?: ChatAttachment | null;
  },
  handlers: VelaStreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch('/api/vela/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      messages: params.messages,
      mode: params.mode,
      thinkMode: params.thinkMode,
      connectedPlugins: params.connectedPlugins,
      memories: params.memories,
      attachment: params.attachment
        ? {
            name: params.attachment.name,
            mimeType: params.attachment.mimeType,
            isImage: params.attachment.isImage,
            isPdf: Boolean(params.attachment.isPdf),
            base64: params.attachment.base64,
            textContent: params.attachment.textContent,
          }
        : null,
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Request failed (${res.status})`);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('Streaming response body unavailable');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  const dispatchBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawData) as Record<string, unknown>;
    } catch {
      return;
    }

    if (eventName === 'delta' && typeof parsed.text === 'string') {
      handlers.onDelta(parsed.text);
    } else if (eventName === 'thought' && typeof parsed.text === 'string') {
      handlers.onThought?.(parsed.text);
    } else if (eventName === 'meta') {
      handlers.onMeta?.({
        engineLabel:
          typeof parsed.engineLabel === 'string'
            ? parsed.engineLabel
            : undefined,
        sources: Array.isArray(parsed.sources)
          ? (parsed.sources as SourceLink[])
          : undefined,
        reasoning:
          typeof parsed.reasoning === 'string' ? parsed.reasoning : undefined,
        cleanedText:
          typeof parsed.cleanedText === 'string'
            ? parsed.cleanedText
            : undefined,
        imageGenerationUnavailable:
          typeof parsed.imageGenerationUnavailable === 'boolean'
            ? parsed.imageGenerationUnavailable
            : undefined,
      });
    } else if (eventName === 'error') {
      throw new Error(
        typeof parsed.message === 'string' ? parsed.message : 'Stream error'
      );
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIndex = buffer.indexOf('\n\n');
    while (sepIndex !== -1) {
      const block = buffer.slice(0, sepIndex).trim();
      buffer = buffer.slice(sepIndex + 2);
      if (block) dispatchBlock(block);
      sepIndex = buffer.indexOf('\n\n');
    }
  }

  const remaining = buffer.trim();
  if (remaining) dispatchBlock(remaining);
}

export async function enhanceVisualPrompt(prompt: string): Promise<string> {
  const res = await fetch('/api/vela/enhance-prompt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return String(data.enhancedPrompt || prompt);
}

export async function searchVelaPlaces(
  query: string,
  location: UserLocation
): Promise<PlaceResult[]> {
  const res = await fetch('/api/vela/places', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      lat: location.lat,
      lng: location.lng,
      label: location.label,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return Array.isArray(data.places) ? (data.places as PlaceResult[]) : [];
}
