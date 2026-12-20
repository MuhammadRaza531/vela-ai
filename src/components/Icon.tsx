import {
  AudioWaveform,
  BedDouble,
  BookOpen,
  Building2,
  Calendar,
  CalendarDays,
  Camera,
  Cloud,
  Code2,
  Coffee,
  Feather,
  FileText,
  Film,
  Gauge,
  Gem,
  Github,
  HardDrive,
  HeartPulse,
  Inbox,
  Languages,
  MessageCircle,
  Palette,
  PenTool,
  Plane,
  Puzzle,
  ShoppingBag,
  Youtube,
} from 'lucide-react';

interface IconProps {
  name: string;
  className?: string;
}

export function Icon({ name, className = 'w-5 h-5' }: IconProps) {
  switch (name) {
    case 'hard-drive':
      return <HardDrive className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'github':
      return <Github className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'inbox':
      return <Inbox className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'file-text':
      return <FileText className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'bed-double':
      return <BedDouble className={className} />;
    case 'cloud':
      return <Cloud className={className} />;
    case 'calendar-days':
      return <CalendarDays className={className} />;
    case 'audio-waveform':
      return <AudioWaveform className={className} />;
    case 'code-2':
      return <Code2 className={className} />;
    case 'languages':
      return <Languages className={className} />;
    case 'message-circle':
      return <MessageCircle className={className} />;
    case 'feather':
      return <Feather className={className} />;
    case 'building-2':
      return <Building2 className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'pen-tool':
      return <PenTool className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'gauge':
      return <Gauge className={className} />;
    case 'gem':
      return <Gem className={className} />;
    default:
      return <Puzzle className={className} />;
  }
}
