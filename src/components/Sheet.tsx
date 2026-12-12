import { useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export function Sheet({
  open,
  onClose,
  title,
  children,
  side = 'right',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  side?: 'right' | 'bottom';
}) {
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return;
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, handleKey]);

  if (!open) return null;

  const panelPos =
    side === 'right'
      ? 'inset-y-0 right-0 w-full max-w-sm'
      : 'inset-x-0 bottom-0 max-h-[85vh] rounded-t-[1.75rem]';

  const closedPos = side === 'right' ? 'translate-x-full' : 'translate-y-full';

  return (
    <div className="fixed inset-0 z-[90]">
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-navy-950/60 backdrop-blur-sm transition-opacity duration-300 ease-out ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        className={`absolute ${panelPos} flex flex-col bg-white shadow-2xl transition-all duration-300 ease-out ${
          open ? 'opacity-100 translate-x-0 translate-y-0' : `opacity-0 ${closedPos}`
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="font-display text-[16px] font-extrabold text-navy-900">{title}</h3>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition active:scale-[0.98]"
          >
            <X size={17} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
