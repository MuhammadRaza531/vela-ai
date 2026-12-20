import { Download, X } from 'lucide-react';

interface LightboxProps {
  image: { url: string; caption: string } | null;
  onClose: () => void;
}

export function Lightbox({ image, onClose }: LightboxProps) {
  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
    >
      <div className="max-w-3xl w-full bg-white dark:bg-[#191919] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-neutral-100 dark:border-neutral-800">
          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
            {image.caption || 'VELA Image'}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={image.url}
              download="vela-image.png"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="bg-neutral-100 dark:bg-black flex items-center justify-center max-h-[72vh] overflow-hidden">
          <img
            src={image.url}
            alt={image.caption || 'Preview'}
            referrerPolicy="no-referrer"
            className="max-h-[72vh] w-auto object-contain"
          />
        </div>
      </div>
    </div>
  );
}
