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

const CHEER_MS = 620;
/** How much faster capes, tails and wings move while their owner cheers. */
const EXCITED = 5;
// One hop that starts and ends standing, so it can stop after any repeat without a jolt.
const CHEER: Keyframe[] = [
  { transform: "none", easing: "ease-out" },
  { transform: "scale(1.06, 0.92)", offset: 0.18, easing: "ease-out" },
  { transform: "translateY(-11%) scale(0.97, 1.05)", offset: 0.52, easing: "ease-in" },
  { transform: "scale(1.06, 0.93)", offset: 0.82, easing: "ease-out" },
  { transform: "none" },
];

/**
 * Makes a mascot hop while the pointer is on it or on its player's card. When the
 * pointer leaves, the hop in progress lands first instead of being cut off.
 */
export function useCheer(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const scene = ref.current;
    if (!scene || !enabled) return;

    const hops = new WeakMap<Element, Animation>();
    let cheering: Element | null = null;

    const flap = (mascot: Element, rate: number) => {
      for (const animation of mascot.getAnimations({ subtree: true })) {
        const target = (animation.effect as KeyframeEffect | null)?.target;
        // updatePlaybackRate keeps each part where it is, unlike changing its duration.
        if (target instanceof HTMLImageElement) animation.updatePlaybackRate(rate);
      }
    };

    const cheer = (mascot: Element | null) => {
      if (mascot === cheering) return;

      if (cheering) {
        const hop = hops.get(cheering);
        const done = Number(hop?.currentTime ?? 0);
        hop?.effect?.updateTiming({ iterations: Math.max(1, Math.ceil(done / CHEER_MS)) });
        flap(cheering, 1);
      }

      cheering = mascot;
      const body = mascot?.querySelector("[data-cheer]");
      if (!mascot || !body) return;
      const hop = hops.get(mascot);
      if (hop?.playState === "running") hop.effect?.updateTiming({ iterations: Infinity });
      else hops.set(mascot, body.animate(CHEER, { duration: CHEER_MS, iterations: Infinity }));
      flap(mascot, EXCITED);
    };

    /** The mascot under the pointer, or the one belonging to the card under it. */
    const mascotAt = (node: EventTarget | null) => {
      if (!(node instanceof Element)) return null;
      const mascot = node.closest("[data-character]");
      if (mascot) return mascot;
      const slot = node.closest("[data-player]")?.getAttribute("data-player");
      // The last one is the mascot arriving, if two are trading places.
      return slot ? (Array.from(scene.querySelectorAll(`[data-slot="${slot}"] [data-character]`)).at(-1) ?? null) : null;
    };

    const onOver = (e: PointerEvent) => cheer(mascotAt(e.target));
    const onLeave = () => cheer(null);

    scene.addEventListener("pointerover", onOver);
    scene.addEventListener("pointerleave", onLeave);
    return () => {
      cheer(null);
      scene.removeEventListener("pointerover", onOver);
      scene.removeEventListener("pointerleave", onLeave);
    };
  }, [ref, enabled]);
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
