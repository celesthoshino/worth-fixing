import { useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from 'react';

interface TipState {
  x: number;
  y: number;
  content: ReactNode;
}

/** Tooltip body: the value leads, the label follows, keyed by a short stroke of the mark colour. */
export function TipContent({ value, label, detail, swatch }: { value: string; label: string; detail?: string; swatch?: string }) {
  return (
    <>
      <span className="tooltip-value">
        {swatch && <span className={`tooltip-key ${swatch}`} aria-hidden="true" />}
        {value}
      </span>
      <span className="tooltip-label">{label}</span>
      {detail && <span className="tooltip-detail">{detail}</span>}
    </>
  );
}

/**
 * Hover + keyboard-focus tooltips for a chart container. Tooltips only ever repeat information
 * that is also available as text or in the chart's table view.
 */
export function useTooltip<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [tip, setTip] = useState<TipState | null>(null);

  const showAt = (clientX: number, clientY: number, content: ReactNode): void => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setTip({ x: clientX - box.left, y: clientY - box.top, content });
  };

  const bind = (content: ReactNode) => ({
    onPointerMove: (event: PointerEvent<Element>) => showAt(event.clientX, event.clientY, content),
    onPointerLeave: () => setTip(null),
    onFocus: (event: FocusEvent<Element>) => {
      const mark = event.currentTarget.getBoundingClientRect();
      showAt(mark.left + mark.width / 2, mark.top, content);
    },
    onBlur: () => setTip(null),
  });

  const node = tip ? (
    <div className="tooltip" aria-hidden="true" style={{ left: tip.x, top: tip.y }}>
      {tip.content}
    </div>
  ) : null;

  return { ref, bind, node };
}
