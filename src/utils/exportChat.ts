import type { ChatThread } from '../types/vela';
import { extractLegacyThinkTag, renderSafeMarkdown } from './markdown';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildExportHtml(chat: ChatThread): string {
  const dateStr = new Date().toLocaleString();
  const messageBlocks = chat.messages
    .map((m) => {
      const label = m.role === 'user' ? 'You' : m.engineLabel || 'VELA';
      if (m.role === 'user') {
        const fileNote = m.fileName
          ? `<div class="meta">Attachment: ${escapeHtml(m.fileName)}</div>`
          : '';
        return `
          <div class="msg user">
            <div class="role">${escapeHtml(label)}</div>
            ${fileNote}
            <div class="content" dir="auto">${escapeHtml(m.text).replace(/\n/g, '<br/>')}</div>
          </div>`;
      }

      const parsed = extractLegacyThinkTag(m.text);
      const rendered = renderSafeMarkdown(parsed.body);
      const sourcesHtml =
        m.sources && m.sources.length > 0
          ? `<div class="sources"><strong>Sources:</strong> ${m.sources
              .map(
                (s) =>
                  `<a href="${escapeHtml(s.uri)}">${escapeHtml(s.title)}</a>`
              )
              .join(' · ')}</div>`
          : '';

      return `
        <div class="msg assistant">
          <div class="role">${escapeHtml(label)}</div>
          <div class="content prose" dir="auto">${rendered}</div>
          ${sourcesHtml}
        </div>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(chat.title)} — VELA</title>
  <style>
    body {
      font-family: "DM Sans", "Noto Naskh Arabic", Arial, sans-serif;
      color: #171717;
      max-width: 780px;
      margin: 0 auto;
      padding: 32px 24px;
      line-height: 1.7;
    }
    header {
      border-bottom: 1px solid #e5e5e5;
      padding-bottom: 14px;
      margin-bottom: 24px;
    }
    h1 { font-size: 20px; margin: 0 0 4px 0; }
    .date { font-size: 12px; color: #737373; }
    .msg {
      margin-bottom: 18px;
      padding: 14px 16px;
      border-radius: 10px;
      border: 1px solid #e5e5e5;
      page-break-inside: avoid;
    }
    .msg.user { background: #f5f5f5; }
    .msg.assistant { background: #ffffff; }
    .role { font-size: 12px; font-weight: 700; color: #525252; margin-bottom: 6px; }
    .meta { font-size: 11px; color: #737373; margin-bottom: 6px; }
    .content { font-size: 14px; }
    .prose p { margin: 0 0 8px 0; }
    .prose p:last-child { margin-bottom: 0; }
    .prose pre {
      background: #f4f4f5;
      padding: 10px 12px;
      border-radius: 6px;
      overflow-x: auto;
      font-family: Consolas, monospace;
      font-size: 12px;
      direction: ltr;
      text-align: left;
    }
    .prose code {
      background: #f4f4f5;
      padding: 1px 4px;
      border-radius: 4px;
      font-family: Consolas, monospace;
      font-size: 12.5px;
    }
    .sources {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid #e5e5e5;
      font-size: 12px;
      color: #525252;
    }
    .sources a { color: #2563eb; text-decoration: none; }
    @media print {
      body { padding: 12px; }
    }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(chat.title)}</h1>
    <div class="date">Exported from VELA · ${escapeHtml(dateStr)}</div>
  </header>
  ${messageBlocks}
</body>
</html>`;
}

function safeFileName(title: string, ext: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${cleaned || 'vela-chat'}.${ext}`;
}

export function exportChatToWord(chat: ChatThread): void {
  const html = buildExportHtml(chat);
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeFileName(chat.title, 'doc');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportChatToPdf(chat: ChatThread): void {
  const html = buildExportHtml(chat);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    }, 1500);
  }, 250);
}
