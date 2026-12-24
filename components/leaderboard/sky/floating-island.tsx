"use client";

import { ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import Art from "./art";
import IslandCharacter from "./island-character";
import { Island } from "./use-islands";
import styles from "./sky-leaderboard.module.css";

const SLOTS = [1, 2, 3] as const;

/**
 * Positions its children on a podium place. Horizontal and vertical travel use
 * different easing, and a small hump sends a climber over the island it passes.
 */
export function Place({
  island,
  className,
  children,
}: {
  island: Island;
  className?: string;
  children: ReactNode;
}) {
  const hump = useRef<HTMLDivElement>(null);
  const lastSlot = useRef(island.slot);

  useEffect(() => {
    const climbing = island.slot < lastSlot.current;
    if (island.slot === lastSlot.current) return;
    lastSlot.current = island.slot;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    hump.current?.animate(
      [{ translate: "0 0" }, { translate: `0 ${climbing ? -9 : 9}cqh`, offset: 0.45 }, { translate: "0 0" }],
      { duration: 1700, easing: "ease-in-out" },
    );
  }, [island.slot]);

  return (
    <div
      className={cn(styles.placeX, className)}
      data-slot={island.slot}
      data-rhythm={island.rhythm}
      data-leaving={island.leaving || undefined}
    >
      <div className={styles.placeY}>
        <div ref={hump}>{children}</div>
      </div>
    </div>
  );
}

export default function FloatingIsland({ island }: { island: Island }) {
  return (
    <Place island={island}>
      <div className={styles.rise}>
        <div className={styles.bob}>
          <div className={styles.island}>
            {SLOTS.map((slot) => (
              <div key={slot} className={styles.land} data-land={slot} data-shown={slot === island.slot || undefined}>
                <Art name={`island-${slot}`} className={styles.ground} />
                <Art name={`sign-${slot}`} className={styles.sign} />
              </div>
            ))}
            <span className={styles.perch} data-perch />
          </div>
          <IslandCharacter slot={island.slot} />
        </div>
      </div>
    </Place>
  );
}
