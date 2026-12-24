import { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import Art from "./art";
import styles from "./sky-leaderboard.module.css";

const STAR = "M12 0c1 7.5 4.5 11 12 12-7.5 1-11 4.5-12 12-1-7.5-4.5-11-12-12C7.5 11 11 7.5 12 0Z";

// left %, top %, size px, seconds, delay
const SPARKLES = [
  [36.5, 9, 12, 4.2, 0.4], [62.5, 13, 13, 5.1, 1.9], [90, 62, 10, 5.6, 0.9],
];

// top %, size px, seconds, delay: a petal carried across on the wind
const PETALS = [[42, 7, 29, -14]];

/** The champion's glow. */
export function Aura() {
  return (
    <span className={styles.aura} aria-hidden>
      <span className={styles.halo} />
    </span>
  );
}

export function SparkleBurst() {
  return (
    <span className={styles.burst} aria-hidden>
      {Array.from({ length: 10 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" style={{ "--angle": `${i * 36 + 12}deg`, "--reach": i % 2 ? 1 : 0.72 } as CSSProperties}>
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

export function ButterflyAnimation() {
  return (
    <span className={styles.butterfly} aria-hidden>
      <span>
        <Art name="butterfly-1" className={cn(styles.fill, styles.flutter)} />
      </span>
    </span>
  );
}

export default function AmbientParticles() {
  return (
    <div className={styles.particles} aria-hidden>
      {SPARKLES.map(([left, top, size, seconds, delay]) => (
        <span
          key={`${left}-${top}`}
          className={styles.sparkle}
          style={{ left: `${left}%`, top: `${top}%`, width: size, animationDuration: `${seconds}s`, animationDelay: `${delay}s` }}
        >
          <Art name="sparkle" className={styles.fill} />
        </span>
      ))}
      {PETALS.map(([top, size, seconds, delay]) => (
        <span
          key={top}
          className={styles.petal}
          style={{ top: `${top}%`, width: size, height: size * 0.75, animationDuration: `${seconds}s`, animationDelay: `${delay}s` }}
        />
      ))}
    </div>
  );
}
