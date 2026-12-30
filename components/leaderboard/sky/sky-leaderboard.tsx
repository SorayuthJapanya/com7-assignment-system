"use client";

import { Noto_Sans_Thai } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { LeaderboardEntry } from "@/types/level";
import AmbientParticles, { ButterflyAnimation } from "./ambient-particles";
import BirdAnimation from "./bird-animation";
import FloatingIsland from "./floating-island";
import PlayerInformation from "./player-information";
import SkyBackground from "./sky-background";
import { useIslands } from "./use-islands";
import { useCheer, useOnScreen, useParallax, useReducedMotion } from "./use-scene-motion";
import styles from "./sky-leaderboard.module.css";

const noto = Noto_Sans_Thai({ subsets: ["latin", "thai"], axes: ["wdth"], display: "swap" });

/** The full introduction plays once per visit; coming back to the page gets the short one. */
let introSeen = false;

export default function SkyLeaderboard({
  entries,
  isLoading = false,
}: {
  entries: LeaderboardEntry[];
  isLoading?: boolean;
}) {
  const scene = useRef<HTMLElement>(null);
  const [quick] = useState(() => introSeen);
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(scene);
  const { islands, moving } = useIslands(entries);
  useParallax(scene, !reduced);
  useCheer(scene, !reduced);

  const hasIslands = islands.length > 0;
  useEffect(() => {
    if (hasIslands) introSeen = true;
  }, [hasIslands]);

  return (
    <div className={cn(styles.stage, noto.className)}>
      <section
        ref={scene}
        className={styles.scene}
        aria-label="ผู้นำคะแนนสูงสุด 3 อันดับแรก"
        aria-busy={isLoading}
        data-intro={quick ? "quick" : "full"}
        data-moving={moving || undefined}
        data-paused={!onScreen || undefined}
      >
        <SkyBackground />
        <BirdAnimation sceneRef={scene} active={onScreen} still={reduced} />
        {/* Sideways only, so a mascot never slides up under its player card. */}
        <div className={styles.islands} data-depth="5" data-level aria-hidden>
          {islands.map((island) => <FloatingIsland key={island.id} island={island} />)}
        </div>
        <AmbientParticles />
        <ButterflyAnimation />
        <ul className={styles.players}>
          {islands.map((island) => (
            <PlayerInformation key={island.id} island={island} scoreDelay={quick ? 200 : 1300} />
          ))}
        </ul>
      </section>
    </div>
  );
}
