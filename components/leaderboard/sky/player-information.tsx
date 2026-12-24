"use client";

import { Aura, SparkleBurst } from "./ambient-particles";
import { Place } from "./floating-island";
import ProfileBadge from "./profile-badge";
import ScoreDisplay from "./score-display";
import { Island } from "./use-islands";
import styles from "./sky-leaderboard.module.css";

export default function PlayerInformation({ island, scoreDelay }: { island: Island; scoreDelay: number }) {
  const { entry, slot } = island;
  const name = entry.nickname || entry.username;

  return (
    <li aria-hidden={island.leaving || undefined}>
      <Place island={island}>
        <div className={styles.info} data-player={slot}>
          <div className={styles.card}>
            {/* The visible number is painted on the island's sign. */}
            <p className="sr-only" data-rank={entry.rank}>อันดับ {entry.rank}</p>
            {slot === 1 && <Aura />}
            <ProfileBadge entry={entry} slot={slot} />
            {slot === 1 && <SparkleBurst />}
            <div className={styles.nameplate}>
              <p className={styles.name} title={name}>{name}</p>
              <p className={styles.username} title={entry.username}>@{entry.username}</p>
            </div>
            {entry.level && (
              <p className={styles.badge} title={entry.level.name}>
                <span>{entry.level.emoji}</span>
                {/* Levels are stored as "LV14_Elite Performer". */}
                <span className={styles.level}>{entry.level.name.replace(/_/g, " ")}</span>
              </p>
            )}
            <ScoreDisplay value={entry.totalScore} delay={scoreDelay} />
          </div>
        </div>
      </Place>
    </li>
  );
}
