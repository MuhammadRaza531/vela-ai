export type ViewName = 'chat' | 'images' | 'library' | 'plugins' | 'scheduled' | 'maps';

export type AiMode = 'auto' | 'chat' | 'research' | 'image';

export interface SourceLink {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  image?: string | null;
  fileName?: string | null;
  sources?: SourceLink[];
  reasoning?: string;
  engineLabel?: string;
  imageGenerationUnavailable?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface ProjectItem {
  id: string;
  name: string;
}

export type PluginCategory = 'popular' | 'new';
export type PluginType = 'plugins' | 'skills';

export interface PluginItem {
  id: string;
  name: string;
  desc: string;
  category: PluginCategory;
  type: PluginType;
  connected: boolean;
  color: string;
  icon: string;
}

export interface ScheduledTask {
  id: string;
  title: string;
  prompt: string;
  nextRun: string;
  schedule: 'Daily' | 'Weekly' | 'Monthly';
  active: boolean;
}

export interface LibraryItem {
  id: string;
  type: 'image' | 'note';
  title: string;
  url?: string;
  content?: string;
  favorite: boolean;
  createdAt: number;
}

export interface ChatAttachment {
  name: string;
  mimeType: string;
  isImage: boolean;
  isPdf?: boolean;
  dataUrl?: string;
  base64?: string;
  textContent?: string;
}

export interface MemoryItem {
  id: string;
  content: string;
  enabled: boolean;
  createdAt: number;
}

export interface CanvasDocument {
  title: string;
  content: string;
  kind: 'html' | 'code' | 'markdown';
  language?: string;
}

export interface UserLocation {
  lat: number;
  lng: number;
  label: string;
}

export interface PlaceResult {
  name: string;
  category: string;
  rating: string;
  description: string;
  lat: number;
  lng: number;
}

export interface ImageTemplate {
  id: string;
  title: string;
  subtitle: string;
  tag: 'trending' | 'templates';
  surface: string;
  accent: string;
  icon: string;
  prompt: string;
}
