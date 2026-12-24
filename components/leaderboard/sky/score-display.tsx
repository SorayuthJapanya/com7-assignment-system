"use client";

import { useEffect, useRef } from "react";
import Art from "./art";
import { useReducedMotion } from "./use-scene-motion";
import styles from "./sky-leaderboard.module.css";

const COUNT_MS = 1400;

/** Counts from the last shown value to the new one, writing text directly to avoid re-renders. */
export default function ScoreDisplay({ value, delay }: { value: number; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const firstDelay = useRef(delay);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const write = (n: number) => {
      shown.current = n;
      el.textContent = Math.round(n).toLocaleString();
    };
    if (reduced) {
      write(value);
      return;
    }

    const from = shown.current;
    const wait = from === 0 ? firstDelay.current : 0;
    let start = 0;
    let frame = 0;
    const tick = (time: number) => {
      start ||= time + wait;
      const t = Math.min(1, Math.max(0, (time - start) / COUNT_MS));
      write(t === 1 ? value : from + (value - from) * (1 - Math.pow(1 - t, 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  return (
    <p className={styles.score}>
      <Art name="star" className={styles.star} />
      <span ref={ref} aria-hidden />
      <span className="sr-only">{value.toLocaleString()} คะแนน</span>
    </p>
  );
}
