/**
 * feel.tsx: the behaviour half of feel.css (copy both). Rules in docs/ui/craft.md (Motion: feedback that keeps the eye; the laws).
 *
 *   useFeedback()  an action's state on the button that started it: nothing for an instant answer, "busy" once it passes the Doherty
 *                  threshold (400 ms), "done" (the same element grows, a ring spreads) when it succeeds, back to idle on failure (the
 *                  caller reports the error). Keyboard-started actions and `quiet` buttons (things used all day) get no "done" flourish.
 *   <Swap>         two or more icons in one place, crossfading with a blur; never a hard swap.
 *   nudge()        rubber-banding: a move past the first or last item gives a little and comes back, instead of doing nothing.
 *   nudgeList()    the same for whatever j and k move through: the topmost open sheet or dialog, else the list pane.
 *   reducedMotion() true when the person asked for less motion.
 *
 * Wire useFeedback into the kit's Button once (see docs/ui/kits.md, "Feel"), so every button in the app behaves the same:
 *
 *   const fb = useFeedback({ quiet });
 *   <ButtonPrimitive data-feel={fb.state === 'idle' ? undefined : fb.state} data-feel-icon={isIcon || undefined}
 *     aria-busy={fb.state === 'busy' || undefined} onClick={fb.wrap(onClick)}>
 *     {isIcon ? <Swap value={fb.state} items={{ idle: children, busy: <Loader2 className="animate-spin motion-reduce:animate-none" />, done: <Check /> }} /> : children}
 *   </ButtonPrimitive>
 *
 * A handler that returns a promise gets the full cycle; one that returns nothing gets "done" only when the button asks for it
 * (`confirm`), for an action whose result is otherwise invisible (copy, save in place).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';

export type FeelState = 'idle' | 'busy' | 'done';
export const DOHERTY_MS = 400;
const DONE_MS = 900;

export const reducedMotion = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isThenable = (x: unknown): x is PromiseLike<unknown> => !!x && typeof (x as { then?: unknown }).then === 'function';

export function useFeedback(opts: { quiet?: boolean; confirm?: boolean } = {}) {
  const [state, setState] = useState<FeelState>('idle');
  const live = useRef(true);
  const timers = useRef<number[]>([]);
  useEffect(() => { live.current = true; return () => { live.current = false; timers.current.forEach(t => window.clearTimeout(t)); }; }, []); // set on mount: StrictMode mounts twice
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(() => { if (live.current) fn(); }, ms)); };
  const done = (byKeyboard: boolean) => {
    if (byKeyboard || opts.quiet) { setState('idle'); return; }
    setState('done'); later(() => setState('idle'), DONE_MS);
  };
  function wrap<E extends { detail?: number }>(handler?: (e: E) => unknown) {
    if (!handler) return undefined;
    return (e: E) => {
      const byKeyboard = e && e.detail === 0; // a click from Enter or Space carries detail 0
      const r = handler(e);
      if (isThenable(r)) {
        let answered = false;
        later(() => { if (!answered) setState('busy'); }, DOHERTY_MS);
        r.then(() => { answered = true; done(byKeyboard); }, () => { answered = true; setState('idle'); });
      } else if (opts.confirm) done(byKeyboard);
    };
  }
  return { state, wrap };
}

/** Icons in one place that crossfade with a blur. `value` picks the one shown; the others stay mounted, faded and blurred out. */
export function Swap({ value, items, className }: { value: string; items: Record<string, ReactNode>; className?: string }) {
  return (
    <span className={'feel-swap' + (className ? ' ' + className : '')}>
      {Object.entries(items).map(([k, node]) => <span key={k} data-on={k === value ? 'true' : 'false'} aria-hidden={k === value ? undefined : true}>{node}</span>)}
    </span>
  );
}

/**
 * Rubber-banding at an edge: the element moves a few pixels in the direction asked and springs back, so "there is no more" is felt,
 * not a dead key. `dir` 1 is down or right, -1 up or left.
 */
export function nudge(el: Element | null | undefined, dir: 1 | -1, axis: 'x' | 'y' = 'y') {
  if (!el || reducedMotion() || typeof (el as HTMLElement).animate !== 'function') return;
  const t = (px: number) => (axis === 'y' ? `translateY(${px}px)` : `translateX(${px}px)`);
  (el as HTMLElement).animate(
    [{ transform: t(0) }, { transform: t(dir * 7), offset: 0.28 }, { transform: t(dir * -1.5), offset: 0.7 }, { transform: t(0) }],
    { duration: 360, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  );
}

/**
 * Rubber-band whatever j and k are moving through: the topmost open sheet or dialog, else the list pane on screen (marked
 * feel-focus-target). Call it when a move has nowhere to go.
 */
export function nudgeList(dir: number) {
  const shown = (sel: string) => Array.from(document.querySelectorAll(sel)).filter(el => (el as HTMLElement).getClientRects().length > 0);
  const overlays = shown('[data-slot="sheet-content"], [data-slot="dialog-content"], [role="dialog"]');
  const lists = shown('.feel-focus-target');
  nudge(overlays[overlays.length - 1] || lists[lists.length - 1], dir > 0 ? 1 : -1);
}
