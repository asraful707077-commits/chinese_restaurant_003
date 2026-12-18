import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function ScrollProgressCircle() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(pct);
      setVisible(scrollTop > 320);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const scale = 0.25 + progress * 0.75;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={`Scroll back to top (${Math.round(progress * 100)}% scrolled)`}
      className="hidden sm:flex fixed bottom-6 right-6 z-30 w-13 h-13 rounded-full bg-[var(--ql-elevated)]/95 text-[var(--ql-ink)] items-center justify-center ql-glass-capsule border border-[var(--ql-border)] hover:scale-105 transition-transform cursor-pointer"
    >
      <span
        aria-hidden="true"
        className="absolute inset-1 rounded-full border border-dashed border-[var(--ql-accent)]/45 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="absolute inset-1.5 rounded-full bg-[var(--ql-soft-wash)] transition-transform duration-150 ease-out pointer-events-none"
        style={{ transform: `scale(${scale})` }}
      />
      <ArrowUp className="w-4 h-4 relative z-10 text-[var(--ql-accent)]" />
    </button>
  );
}
