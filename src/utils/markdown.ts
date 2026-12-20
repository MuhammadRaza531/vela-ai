import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ breaks: true });

export function renderSafeMarkdown(markdown: string): string {
  const html = marked.parse(markdown || '') as string;
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['target', 'rel'],
  });
}

export function extractLegacyThinkTag(text: string): {
  thought: string;
  body: string;
} {
  const match = (text || '').match(/<think>([\s\S]*?)<\/think>/i);
  if (!match) {
    return { thought: '', body: text || '' };
  }
  return {
    thought: match[1].trim(),
    body: text.replace(match[0], '').trim(),
  };
}
