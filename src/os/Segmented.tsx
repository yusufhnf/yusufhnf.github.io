import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

interface Props<T extends string> {
  label: string;
  value: T;
  options: readonly { id: T; label: string; icon?: ReactNode }[];
  onChange: (id: T) => void;
}

/** macOS segmented control: the selection pill slides between segments. */
const Segmented = <T extends string>({ label, value, options, onChange }: Props<T>) => {
  const pill = useRef<HTMLElement>(null);

  // Plain CSS rather than framer's layoutId, which keeps a window's exit
  // animation from ever completing.
  useLayoutEffect(() => {
    const active = pill.current?.parentElement?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!pill.current || !active) return;
    pill.current.style.transform = `translateX(${active.offsetLeft}px)`;
    pill.current.style.width = `${active.offsetWidth}px`;
  }, [value]);

  return (
    <div className="segmented" role="group" aria-label={label}>
      <i ref={pill} className="segmented-pill" />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-label={o.icon ? o.label : undefined}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
        >
          {o.icon ?? o.label}
        </button>
      ))}
    </div>
  );
};

export default Segmented;
