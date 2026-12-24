import { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import Art from "./art";
import styles from "./sky-leaderboard.module.css";

// Distant islands that bob in the gaps between the places: left %, top %, relative width.
const ISLETS = [
  [35.5, 41, 1], [63.5, 58, 0.8],
] as const;

function DistantIslands() {
  return (
    <div data-depth="8">
      {ISLETS.map(([left, top, size], i) => (
        <div
          key={left}
          className={styles.islet}
          style={{ "--size": size, left: `${left}%`, top: `${top}%`, animationDuration: `${6.6 + i * 0.9}s`, animationDelay: `${-i * 1.9}s` } as CSSProperties}
        >
          <Art name="islet" className={styles.fill} />
        </div>
      ))}
    </div>
  );
}

function Airship() {
  return (
    <div data-depth="10">
      <div className={styles.voyage}>
        <div className={styles.airship}>
          <Art name="airship-flag" className={cn(styles.part, styles.flag)} />
          <Art name="airship" className={styles.part} />
        </div>
      </div>
    </div>
  );
}

export default function SkyBackground() {
  return (
    <div className={styles.background} aria-hidden>
      <div data-depth="3">
        <Art name="sky" className={styles.sky} />
      </div>
      <div className={styles.sunlight} />
      <DistantIslands />
      {/* Only a few extra clouds: the painted sky already has plenty of its own. */}
      <div data-depth="12">
        <span className={cn(styles.drift, styles.driftA)}><Art name="cloud" className={styles.fill} /></span>
        <span className={cn(styles.drift, styles.driftB)}><Art name="cloud" className={styles.fill} /></span>
        <span className={cn(styles.drift, styles.driftC)}><Art name="cloud" className={styles.fill} /></span>
      </div>
      <Airship />
    </div>
  );
}
