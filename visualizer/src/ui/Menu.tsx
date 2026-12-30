import { useEffect, useRef, useState, type ReactNode } from 'react';

/** A button that opens a small panel under itself. Escape, or a click anywhere else, closes it. */
export function Menu({ label, name, className = '', children }: { label: ReactNode; name: string; className?: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={root} className={`menu ${className}`}>
      <button ref={button} type="button" className="quiet" aria-expanded={open} aria-label={name} onClick={() => setOpen(!open)}>
        {label} <span aria-hidden="true">▾</span>
      </button>
      {open && <div className="menu-panel">{children(() => setOpen(false))}</div>}
    </div>
  );
}
