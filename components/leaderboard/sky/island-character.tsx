"use client";

import { ReactNode, useState } from "react";
import { cn } from "@/lib/utils";
import Art from "./art";
import { Slot } from "./use-islands";
import styles from "./sky-leaderboard.module.css";

/** Eyelids for the lion, drawn in the pixel coordinates of its picture. */
function Blink() {
  return (
    <svg viewBox="0 0 276 273" className={cn(styles.part, styles.blink)}>
      <path d="M78.5 132a10.5 12 0 1 0 21 0 10.5 12 0 1 0-21 0M153 130.5a10.5 12 0 1 0 21 0 10.5 12 0 1 0-21 0" fill="#fffdfb" />
      <path d="M81 133q8 6.5 16 0M155.5 131.5q8 6.5 16 0" fill="none" stroke="#2b2030" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** The dragon's eyes, shut in a smile like in the scene picture. */
function HappyEyes() {
  return (
    <svg viewBox="0 0 223 210" className={styles.part}>
      <ellipse cx="59.5" cy="85.5" rx="8.5" ry="9.5" fill="#b4dac5" />
      <ellipse cx="120" cy="86" rx="9.5" ry="10" fill="#b6dac4" />
      <path d="M52 89q7.5-10 15 0M112 89.5q8-10 16 0" fill="none" stroke="#27403f" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

const CHARACTERS: Record<Slot, ReactNode> = {
  1: (
    <>
      <Art name="mascot-1-cape-l" className={cn(styles.part, styles.capeLeft)} />
      <Art name="mascot-1-cape-r" className={cn(styles.part, styles.capeRight)} />
      <Art name="mascot-1" className={styles.part} />
      <Blink />
      <Art name="wand" className={styles.wand} />
    </>
  ),
  2: (
    <>
      <Art name="mascot-2-tail" className={cn(styles.part, styles.tail)} />
      <Art name="mascot-2" className={styles.part} />
    </>
  ),
  3: (
    <>
      <Art name="mascot-3-wing-l" className={cn(styles.part, styles.wingLeft)} />
      <Art name="mascot-3-wing-r" className={cn(styles.part, styles.wingRight)} />
      <Art name="mascot-3-tail" className={cn(styles.part, styles.dragonTail)} />
      <Art name="mascot-3" className={styles.part} />
      <HappyEyes />
    </>
  ),
};

/** Mascots belong to the rank, not the player, so they swap when an island changes place. */
export default function IslandCharacter({ slot }: { slot: Slot }) {
  const [current, setCurrent] = useState(slot);
  const [previous, setPrevious] = useState<Slot | null>(null);

  if (slot !== current) {
    setPrevious(current);
    setCurrent(slot);
  }

  return (
    <div className={styles.character}>
      {previous && previous !== current && (
        <div
          key={`out-${previous}`}
          className={cn(styles.mascot, styles.mascotOut)}
          data-character={previous}
          onAnimationEnd={(e) => e.target === e.currentTarget && setPrevious(null)}
        >
          {CHARACTERS[previous]}
        </div>
      )}
      <div
        key={current}
        className={cn(styles.mascot, styles.mascotIn, previous && styles.mascotSwap)}
        data-character={current}
      >
        <div className={styles.cheer} data-cheer>
          <div className={styles.hop}>
            <div className={styles.breathe}>{CHARACTERS[current]}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
