"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/format";

/**
 * Infinite, scroll-snapped carousel.
 * The list is rendered three times; whenever scrolling settles outside the middle copy,
 * the position jumps by exactly one copy width, so the loop never visibly ends.
 * Auto-advances every `interval` ms (paused on hover, touch, focus or when the tab is hidden).
 */
export default function LoopRail({ items, renderItem, getKey, loading, skeleton, itemClass, interval = 3800, className, label = "items" }) {
  const ref = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(true);
  const count = items?.length ?? 0;
  const looped = count > 1 ? [...items, ...items, ...items] : items ?? [];

  const metrics = useCallback(() => {
    const el = ref.current;
    if (!el || count < 2) return null;
    const first = el.children[0];
    const second = el.children[1];
    const step = second ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
    return { el, step, set: step * count };
  }, [count]);

  // start in the middle copy
  useEffect(() => {
    const m = metrics();
    if (m) m.el.scrollLeft = m.set;
  }, [metrics, items]);

  // re-centre into the middle copy once scrolling settles
  useEffect(() => {
    const el = ref.current;
    if (!el || count < 2) return;
    let t;
    const settle = () => {
      const m = metrics();
      if (!m) return;
      const { set, step } = m;
      if (el.scrollLeft < set * 0.5) el.scrollLeft += set;
      else if (el.scrollLeft >= set * 1.5) el.scrollLeft -= set;
      setIndex(((Math.round((el.scrollLeft - set) / step) % count) + count) % count);
    };
    const onScroll = () => { clearTimeout(t); t = setTimeout(settle, 140); };
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", settle);
    return () => { clearTimeout(t); el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", settle); };
  }, [metrics, count]);

  const go = useCallback((dir) => {
    const m = metrics();
    if (m) m.el.scrollBy({ left: dir * m.step, behavior: "smooth" });
  }, [metrics]);

  // autoplay
  useEffect(() => {
    if (!playing || paused || count < 2) return;
    const t = setInterval(() => { if (!document.hidden) go(1); }, interval);
    return () => clearInterval(t);
  }, [playing, paused, count, go, interval]);

  const hold = { onMouseEnter: () => setPaused(true), onMouseLeave: () => setPaused(false), onTouchStart: () => setPaused(true), onTouchEnd: () => setPaused(false), onFocus: () => setPaused(true), onBlur: () => setPaused(false) };

  return (
    <div className={className} {...hold}>
      <div ref={ref} className="scrollbar-none -mr-5 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 pr-5 sm:-mr-8 sm:pr-8 lg:-mr-10 lg:pr-10" aria-roledescription="carousel">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => <div key={i} className={cn("shrink-0 snap-start", itemClass)}>{skeleton}</div>)
          : looped.map((item, i) => (
              <div key={`${getKey(item)}-${i}`} className={cn("shrink-0 snap-start", itemClass)} aria-hidden={count > 1 && (i < count || i >= count * 2)}>
                {renderItem(item, i % Math.max(count, 1))}
              </div>
            ))}
      </div>

      {count > 1 && (
        <div className="mt-8 flex items-center gap-5">
          <span className="w-16 shrink-0 font-display text-lg tabular-nums">
            {String(index + 1).padStart(2, "0")}<span className="text-muted"> / {String(count).padStart(2, "0")}</span>
          </span>
          <div className="relative h-px flex-1 bg-ink/10" aria-hidden>
            <div className="absolute inset-y-0 bg-ink transition-all duration-500 ease-out-expo" style={{ left: `${(index / count) * 100}%`, width: `${100 / count}%` }} />
          </div>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? `Pause ${label}` : `Play ${label}`} className="grid h-12 w-12 place-items-center rounded-full border border-ink/15 transition-all duration-300 hover:border-ink hover:bg-ink hover:text-canvas">
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button onClick={() => go(-1)} aria-label={`Previous ${label}`} className="grid h-12 w-12 place-items-center rounded-full border border-ink/15 transition-all duration-300 hover:border-ink hover:bg-ink hover:text-canvas"><ArrowLeft className="h-4 w-4" /></button>
            <button onClick={() => go(1)} aria-label={`Next ${label}`} className="grid h-12 w-12 place-items-center rounded-full border border-ink/15 transition-all duration-300 hover:border-ink hover:bg-ink hover:text-canvas"><ArrowRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
