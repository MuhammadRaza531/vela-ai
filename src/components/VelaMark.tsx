interface VelaMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

export function VelaMark({ size = 'md' }: VelaMarkProps) {
  const boxClass =
    size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : size === 'sm'
        ? 'w-7 h-7 rounded-lg'
        : 'w-8 h-8 rounded-xl';
  const iconClass = size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';

  return (
    <div
      className={`${boxClass} bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg
        className={iconClass}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 5l8 14L20 5" />
        <circle cx="12" cy="9" r="1.5" fill="currentColor" />
      </svg>
    </div>
  );
}
