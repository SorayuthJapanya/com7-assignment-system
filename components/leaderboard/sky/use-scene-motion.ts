import { RefObject, useEffect, useState, useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** False while the scene is scrolled out of view, so nothing animates off screen. */
export function useOnScreen(ref: RefObject<HTMLElement | null>) {
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return onScreen;
}

/**
 * Eases every `[data-depth]` layer toward the pointer, further for nearer layers.
 * Writes styles directly and stops its loop once the layers have settled.
 */
export function useParallax(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const scene = ref.current;
    if (!scene || !enabled || !window.matchMedia("(hover: hover)").matches) return;

    const layers = Array.from(scene.querySelectorAll<HTMLElement>("[data-depth]"));
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;

    const tick = () => {
      now.x += (target.x - now.x) * 0.06;
      now.y += (target.y - now.y) * 0.06;
      for (const layer of layers) {
        const depth = Number(layer.dataset.depth);
        layer.style.translate = `${(-now.x * depth).toFixed(2)}px ${(layer.dataset.level === undefined ? -now.y * depth * 0.6 : 0).toFixed(2)}px`;
      }
      const rest = Math.abs(target.x - now.x) + Math.abs(target.y - now.y);
      frame = rest > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      const box = scene.getBoundingClientRect();
      target.x = ((e.clientX - box.left) / box.width) * 2 - 1;
      target.y = ((e.clientY - box.top) / box.height) * 2 - 1;
      wake();
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      wake();
    };

    scene.addEventListener("pointermove", onMove);
    scene.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      scene.removeEventListener("pointermove", onMove);
      scene.removeEventListener("pointerleave", onLeave);
    };
  }, [ref, enabled]);
}
