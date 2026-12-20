import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client using server-side API key only
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const DEFAULT_MODEL = 'gemini-helium';
const INDIC_SCRIPT_REGEX = /[\u0900-\u0DFF]/;
const URDU_SCRIPT_REGEX = /[\u0600-\u06FF]/;

const INDIC_TO_URDU_MAP: Record<string, string> = {
  '\u09AF': '\u06CC',
  '\u09BE': '\u0627',
  '\u09AA': '\u067E',
  '\u09CD': '',
  '\u09A4': '\u062A',
  '\u09B0': '\u0631',
  '\u09A8': '\u0646',
  '\u09B8': '\u0633',
  '\u09B2': '\u0644',
  '\u09C7': '\u06D2',
  '\u099F': '\u0679',
  '\u0AB2': '\u0644',
  '\u0AC7': '\u06D2',
  '\u0A9F': '\u0679',
  '\u0AA4': '\u062A',
  '\u0AB0': '\u0631',
  '\u0AA8': '\u0646',
  '\u0AB8': '\u0633',
  '\u0ABE': '\u0627',
  '\u0AAA': '\u067E',
  '\u0A95': '\u06A9',
  '\u0AAE': '\u0645',
  '\u0932': '\u0644',
  '\u0947': '\u06D2',
  '\u091F': '\u0679',
  '\u0924': '\u062A',
  '\u0930': '\u0631',
  '\u0928': '\u0646',
  '\u0938': '\u0633',
  '\u093E': '\u0627',
  '\u092A': '\u067E',
  '\u0915': '\u06A9',
  '\u092E': '\u0645',
  '\u092F': '\u06CC',
};

function fallbackIndicToUrdu(text: string): string {
  return text.replace(/[\u0900-\u0DFF]/g, (ch) =>
    INDIC_TO_URDU_MAP[ch] !== undefined ? INDIC_TO_URDU_MAP[ch] : ''
  );
}

function extractSources(steps: unknown): Array<{ title: string; uri: string }> {
  const seen = new Set<string>();
  const sources: Array<{ title: string; uri: string }> = [];
  if (!Array.isArray(steps)) return sources;

  for (const step of steps) {
    if (
      step &&
      typeof step === 'object' &&
      (step as { type?: string }).type === 'model_output'
    ) {
      const content = (step as { content?: unknown }).content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (
          block &&
          typeof block === 'object' &&
          (block as { type?: string }).type === 'text'
        ) {
          const annotations = (block as { annotations?: unknown }).annotations;
          if (!Array.isArray(annotations)) continue;
          for (const ann of annotations) {
            if (
              ann &&
              typeof ann === 'object' &&
              (ann as { type?: string }).type === 'url_citation'
            ) {
              const url = (ann as { url?: string }).url;
              const title = (ann as { title?: string }).title || url;
              if (url && !seen.has(url)) {
                seen.add(url);
                sources.push({ title: String(title), uri: String(url) });
              }
            }
          }
        }
      }
    }
  }
  return sources;
}

function extractThoughtText(steps: unknown): string {
  if (!Array.isArray(steps)) return '';
  const parts: string[] = [];
  for (const step of steps) {
    if (
      step &&
      typeof step === 'object' &&
      (step as { type?: string }).type === 'thought'
    ) {
      const summary = (step as { summary?: unknown }).summary;
      if (Array.isArray(summary)) {
        const text = summary
          .filter(
            (c): c is { type: string; text: string } =>
              Boolean(c) &&
              typeof c === 'object' &&
              (c as { type?: string }).type === 'text' &&
              typeof (c as { text?: unknown }).text === 'string'
          )
          .map((c) => c.text)
          .join('');
        if (text.trim()) parts.push(text.trim());
      }
    }
  }
  return parts.join('\n\n');
}

function buildSystemInstruction(
  connectedPlugins: string[],
  memories: string[],
  thinkMode: boolean
): string {
  let base = `You are VELA, a helpful, intelligent, and friendly AI assistant founded and created by Muhammad Raza.
CRITICAL IDENTITY RULES:
- Your name is VELA.
- Your founder and creator is Muhammad Raza. If anyone asks who made you, created you, or founded you, always answer Muhammad Raza.
- Keep greetings short, warm, and natural. Do NOT list or mention your plugins/skills unless the user explicitly asks about them.
- LANGUAGE & SCRIPT PURITY RULE: When writing or translating into Urdu, use 100% pure standard Urdu script (Perso-Arabic Nastaliq characters ONLY). NEVER mix Bengali, Gujarati, Devanagari/Hindi, or any other Indic script letters inside Urdu words.`;

  if (memories.length > 0) {
    base += `\n\nPERSONAL USER MEMORY (follow naturally without reciting the list unless asked):\n${memories
      .map((m) => `- ${m}`)
      .join('\n')}`;
  }

  if (connectedPlugins.length > 0) {
    base += `\nActive user-enabled tools/skills available if requested: ${connectedPlugins.join(', ')}.`;
  }

  if (thinkMode) {
    base += `\nTHINKING MODE ENABLED: Think carefully step by step before providing a crisp, well-structured final answer.`;
  }

  return base;
}

function detectAutoEngine(
  text: string,
  hasMediaAttachment: boolean
): 'chat' | 'research' | 'image' {
  const lower = (text || '').toLowerCase();
  const imageKeywords =
    /(create|generate|draw|make|design|edit|remove background|brighten|poster|sticker|wallpaper|logo|portrait|photo|picture|image|tasveer|banao)/i;
  const researchKeywords =
    /(research|latest|news|article|sources|citations|compare|report|2025|2026|current|today|search the web|find out)/i;

  if (hasMediaAttachment) {
    return 'chat';
  }
  if (
    /(generate|create|draw|make)\s+(an?\s+)?(image|photo|picture|poster|sticker|logo|art)/i.test(
      lower
    ) ||
    (imageKeywords.test(lower) &&
      /(image|photo|picture|poster|sticker|logo)/i.test(lower))
  ) {
    return 'image';
  }
  if (researchKeywords.test(lower)) return 'research';
  return 'chat';
}

async function sanitizeUrduOutput(
  text: string,
  originalPrompt: string
): Promise<string> {
  if (!URDU_SCRIPT_REGEX.test(text) || !INDIC_SCRIPT_REGEX.test(text)) {
    return text;
  }

  let cleaned = text;
  for (let i = 0; i < 2; i++) {
    if (!INDIC_SCRIPT_REGEX.test(cleaned)) break;
    const badWords = cleaned.match(/\S*[\u0900-\u0DFF]\S*/g) || [];
    try {
      const fixPrompt = `The following Urdu text accidentally contains non-Urdu Indic script characters in these words: ${badWords.join(', ')}.
Original user request: "${originalPrompt}"
Rewrite the EXACT SAME Urdu text using 100% pure Urdu (Perso-Arabic) script only, fixing those corrupted words accurately. Output ONLY the corrected Urdu text:\n\n${cleaned}`;

      const interaction = await ai.interactions.create({
        model: DEFAULT_MODEL,
        input: fixPrompt,
        system_instruction:
          'You are a strict Urdu proofreader. Output pure Urdu script only. Never output Bengali, Gujarati, or Devanagari characters.',
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      if (interaction.output_text) {
        cleaned = interaction.output_text;
      }
    } catch {
      break;
    }
  }

  if (INDIC_SCRIPT_REGEX.test(cleaned)) {
    cleaned = fallbackIndicToUrdu(cleaned);
  }
  return cleaned;
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let delay = 800;
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable =
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('500') ||
        msg.toLowerCase().includes('unavailable');
      if (!retryable || attempt === maxRetries) break;
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }
  throw lastError;
}

function getFriendlyErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || 'Unknown error');
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message:
        'GEMINI_API_KEY is not configured. Please check the Settings > Secrets panel.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'Please check your GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Rate limit reached. Please wait a moment and try again, or upgrade your API key in Settings > Secrets.',
    };
  }
  return { status: 500, message: raw };
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface IncomingAttachment {
  name: string;
  mimeType: string;
  isImage: boolean;
  isPdf?: boolean;
  base64?: string;
  textContent?: string;
}

interface ChatRequestBody {
  messages: IncomingMessage[];
  mode: 'auto' | 'chat' | 'research' | 'image';
  thinkMode: boolean;
  connectedPlugins: string[];
  memories?: string[];
  attachment?: IncomingAttachment | null;
}

function prepareChatRequest(body: Partial<ChatRequestBody>) {
  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const mode =
    body.mode === 'chat' ||
    body.mode === 'research' ||
    body.mode === 'image' ||
    body.mode === 'auto'
      ? body.mode
      : 'auto';
  const thinkMode = Boolean(body.thinkMode);
  const connectedPlugins = Array.isArray(body.connectedPlugins)
    ? body.connectedPlugins
        .filter((p): p is string => typeof p === 'string')
        .slice(0, 30)
    : [];
  const memories = Array.isArray(body.memories)
    ? body.memories
        .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        .map((m) => m.trim())
        .slice(0, 40)
    : [];
  const attachment = body.attachment ?? null;

  const recentMessages = rawMessages
    .filter(
      (m): m is IncomingMessage =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.text === 'string'
    )
    .slice(-12);

  const latestUserMessage =
    recentMessages[recentMessages.length - 1]?.text || '';
  const hasImageAttachment = Boolean(attachment?.isImage && attachment?.base64);
  const hasPdfAttachment = Boolean(attachment?.isPdf && attachment?.base64);

  const effectiveEngine =
    mode === 'auto'
      ? detectAutoEngine(latestUserMessage, hasImageAttachment || hasPdfAttachment)
      : mode;

  const systemInstruction = buildSystemInstruction(
    connectedPlugins,
    memories,
    thinkMode
  );
  const useSearch = effectiveEngine === 'research';

  const transcriptLines = recentMessages.slice(0, -1).map((m) => {
    const speaker = m.role === 'assistant' ? 'VELA' : 'User';
    return `${speaker}: ${m.text}`;
  });

  let finalUserText = latestUserMessage;
  if (
    attachment &&
    !attachment.isImage &&
    !attachment.isPdf &&
    attachment.textContent
  ) {
    finalUserText += `\n\n[Attached File: ${attachment.name}]\n${attachment.textContent.slice(0, 12000)}`;
  }
  if (transcriptLines.length > 0) {
    finalUserText = `Conversation history:\n${transcriptLines.join('\n\n')}\n\nLatest User message:\n${finalUserText}`;
  }

  let input:
    | string
    | Array<
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
        | { type: 'text'; text: string }
      > = finalUserText;

  if (hasImageAttachment && attachment?.base64) {
    input = [
      {
        type: 'image' as const,
        mime_type: attachment.mimeType || 'image/png',
        data: attachment.base64,
      },
      {
        type: 'text' as const,
        text: finalUserText || 'Describe and analyze this image.',
      },
    ];
  } else if (hasPdfAttachment && attachment?.base64) {
    input = [
      {
        type: 'document' as const,
        mime_type: 'application/pdf',
        data: attachment.base64,
      },
      {
        type: 'text' as const,
        text: finalUserText || `Summarize and analyze the PDF "${attachment.name}".`,
      },
    ];
  }

  const engineLabel = useSearch
    ? 'VELA Research · Live Web'
    : hasPdfAttachment
      ? 'VELA PDF Reader'
      : hasImageAttachment
        ? 'VELA Vision'
        : 'VELA';

  return {
    recentMessages,
    latestUserMessage,
    hasImageAttachment,
    hasPdfAttachment,
    effectiveEngine,
    systemInstruction,
    useSearch,
    thinkMode,
    input,
    engineLabel,
  };
}

function sendSseEvent(
  res: Response,
  event: string,
  data: Record<string, unknown>
): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: DEFAULT_MODEL });
  });

  app.post('/api/vela/chat', async (req: Request, res: Response) => {
    try {
      const prepared = prepareChatRequest(req.body as Partial<ChatRequestBody>);
      if (prepared.recentMessages.length === 0) {
        res.status(400).json({ error: 'At least one message is required.' });
        return;
      }

      if (
        prepared.effectiveEngine === 'image' &&
        !prepared.hasImageAttachment &&
        !prepared.hasPdfAttachment
      ) {
        const concept = await withRetry(() =>
          ai.interactions.create({
            model: DEFAULT_MODEL,
            input: `The user wants to generate this image: "${prepared.latestUserMessage}".
Write a crisp, high-craft art direction prompt (1 short paragraph) they can use in an image generator, and include suggested aspect ratio, lighting, and palette.`,
            system_instruction:
              'You are VELA, created by Muhammad Raza. Provide concise, vivid art direction.',
            generation_config: { thinking_level: 'low' },
            store: false,
          })
        );

        const promptDraft = (concept.output_text || '').trim();
        res.json({
          text: `Image generation is unavailable without a paid Gemini API key in **Settings > Secrets**. In the meantime, here is a refined prompt blueprint ready for when you enable it:\n\n> ${promptDraft.replace(/\n+/g, '\n> ')}`,
          sources: [],
          engineLabel: 'VELA · Prompt Architect',
          reasoning: '',
          imageGenerationUnavailable: true,
        });
        return;
      }

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: DEFAULT_MODEL,
          input: prepared.input,
          system_instruction: prepared.systemInstruction,
          ...(prepared.useSearch
            ? { tools: [{ type: 'google_search' as const }] }
            : {}),
          generation_config: {
            thinking_level: prepared.thinkMode ? 'high' : 'low',
          },
          store: false,
        })
      );

      const rawText =
        interaction.output_text?.trim() || 'I could not generate a response.';
      const cleanText = await sanitizeUrduOutput(
        rawText,
        prepared.latestUserMessage
      );
      const sources = prepared.useSearch
        ? extractSources(interaction.steps)
        : [];
      const reasoning = prepared.thinkMode
        ? extractThoughtText(interaction.steps)
        : '';

      res.json({
        text: cleanText,
        sources,
        reasoning,
        engineLabel: prepared.engineLabel,
      });
    } catch (err) {
      const { status, message } = getFriendlyErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/vela/chat/stream', async (req: Request, res: Response) => {
    const prepared = prepareChatRequest(req.body as Partial<ChatRequestBody>);
    if (prepared.recentMessages.length === 0) {
      res.status(400).json({ error: 'At least one message is required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    try {
      if (
        prepared.effectiveEngine === 'image' &&
        !prepared.hasImageAttachment &&
        !prepared.hasPdfAttachment
      ) {
        sendSseEvent(res, 'meta', {
          engineLabel: 'VELA · Prompt Architect',
          imageGenerationUnavailable: true,
        });

        const prefix =
          'Image generation is unavailable without a paid Gemini API key in **Settings > Secrets**. In the meantime, here is a refined prompt blueprint ready for when you enable it:\n\n';
        sendSseEvent(res, 'delta', { text: prefix });

        const stream = await ai.interactions.create({
          model: DEFAULT_MODEL,
          input: `The user wants to generate this image: "${prepared.latestUserMessage}".
Write a crisp, high-craft art direction prompt (1 short paragraph) they can use in an image generator, and include suggested aspect ratio, lighting, and palette.`,
          system_instruction:
            'You are VELA, created by Muhammad Raza. Provide concise, vivid art direction.',
          generation_config: { thinking_level: 'low' },
          stream: true,
          store: false,
        });

        for await (const event of stream) {
          if (clientClosed) break;
          if (
            event.event_type === 'step.delta' &&
            event.delta.type === 'text' &&
            event.delta.text
          ) {
            sendSseEvent(res, 'delta', { text: event.delta.text });
          }
        }

        if (!clientClosed) {
          sendSseEvent(res, 'done', {});
          res.end();
        }
        return;
      }

      sendSseEvent(res, 'meta', { engineLabel: prepared.engineLabel });

      const stream = await ai.interactions.create({
        model: DEFAULT_MODEL,
        input: prepared.input,
        system_instruction: prepared.systemInstruction,
        ...(prepared.useSearch
          ? { tools: [{ type: 'google_search' as const }] }
          : {}),
        generation_config: {
          thinking_level: prepared.thinkMode ? 'high' : 'low',
        },
        stream: true,
        store: false,
      });

      let fullText = '';
      let thoughtText = '';
      let completedSteps: unknown = null;

      for await (const event of stream) {
        if (clientClosed) break;

        if (event.event_type === 'step.delta') {
          if (event.delta.type === 'text' && event.delta.text) {
            fullText += event.delta.text;
            sendSseEvent(res, 'delta', { text: event.delta.text });
          } else if (
            prepared.thinkMode &&
            (event.delta as { type?: string }).type === 'thought_summary'
          ) {
            const summaryContent = (
              event.delta as {
                content?: { type?: string; text?: string } | string;
              }
            ).content;
            const piece =
              typeof summaryContent === 'string'
                ? summaryContent
                : summaryContent?.type === 'text' && summaryContent.text
                  ? summaryContent.text
                  : '';
            if (piece) {
              thoughtText += piece;
              sendSseEvent(res, 'thought', { text: piece });
            }
          }
        } else if (event.event_type === 'interaction.completed') {
          completedSteps = event.interaction?.steps ?? null;
        }
      }

      if (!clientClosed) {
        const cleanedText = await sanitizeUrduOutput(
          fullText,
          prepared.latestUserMessage
        );
        const sources = prepared.useSearch
          ? extractSources(completedSteps)
          : [];
        const finalThought =
          thoughtText.trim() ||
          (prepared.thinkMode ? extractThoughtText(completedSteps) : '');

        sendSseEvent(res, 'meta', {
          engineLabel: prepared.engineLabel,
          sources,
          reasoning: finalThought,
          ...(cleanedText !== fullText ? { cleanedText } : {}),
        });
        sendSseEvent(res, 'done', {});
        res.end();
      }
    } catch (err) {
      if (!clientClosed) {
        const { message } = getFriendlyErrorMessage(err);
        sendSseEvent(res, 'error', { message });
        res.end();
      }
    }
  });

  app.post('/api/vela/enhance-prompt', async (req: Request, res: Response) => {
    try {
      const prompt =
        typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      if (!prompt) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: DEFAULT_MODEL,
          input: `Transform this rough visual idea into a rich, production-grade image generation prompt (subject, composition, lighting, materials, camera/style, mood). Return ONLY the enhanced prompt text without quotes or intro:\n\n${prompt}`,
          system_instruction:
            'You are an expert visual director crafting crisp, detailed image generation prompts.',
          generation_config: { thinking_level: 'low' },
          store: false,
        })
      );

      res.json({
        enhancedPrompt: (interaction.output_text || prompt).trim(),
      });
    } catch (err) {
      const { status, message } = getFriendlyErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/vela/places', async (req: Request, res: Response) => {
    try {
      const query =
        typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      const lat = Number(req.body?.lat);
      const lng = Number(req.body?.lng);
      const label =
        typeof req.body?.label === 'string'
          ? req.body.label.trim()
          : 'the area';

      if (!query) {
        res.status(400).json({ error: 'Search query is required.' });
        return;
      }
      const safeLat = Number.isFinite(lat) ? lat : 10.9167;
      const safeLng = Number.isFinite(lng) ? lng : 75.9245;

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: DEFAULT_MODEL,
          input: `User is near latitude ${safeLat}, longitude ${safeLng} (${label}).
Recommend 4 real or well-known places matching: "${query}".
Keep coordinates realistic and close to (${safeLat}, ${safeLng}).`,
          system_instruction:
            'Return accurate, concise local place recommendations tailored to the coordinates.',
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  category: { type: 'string' },
                  rating: { type: 'string' },
                  description: { type: 'string' },
                  lat: { type: 'number' },
                  lng: { type: 'number' },
                },
                required: [
                  'name',
                  'category',
                  'rating',
                  'description',
                  'lat',
                  'lng',
                ],
              },
            },
          },
          store: false,
        })
      );

      const jsonStr = (interaction.output_text || '[]').trim();
      const parsed = JSON.parse(jsonStr);
      res.json({ places: Array.isArray(parsed) ? parsed.slice(0, 6) : [] });
    } catch (err) {
      const { status, message } = getFriendlyErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VELA server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start VELA server:', err);
  process.exit(1);
});
