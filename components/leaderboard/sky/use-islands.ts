import { useEffect, useState } from "react";
import { LeaderboardEntry } from "@/types/level";

export type Slot = 1 | 2 | 3;

export interface Island {
  /** userId: an island belongs to one participant for as long as they stay on the podium. */
  id: string;
  entry: LeaderboardEntry;
  slot: Slot;
  /** Picks the island's drift rhythm. Fixed for life so a rank change never makes it jump. */
  rhythm: number;
  leaving: boolean;
}

const MOVE_MS = 1900;

function arrange(current: Island[], entries: LeaderboardEntry[]): Island[] {
  const slotOf = new Map(entries.slice(0, 3).map((entry, i) => [entry.userId, i]));

  // Existing islands keep their array position: reordering the DOM would restart their animations.
  const next = current.map((island) => {
    const i = slotOf.get(island.id);
    if (i === undefined) return { ...island, leaving: true };
    slotOf.delete(island.id);
    return { ...island, entry: entries[i], slot: (i + 1) as Slot, leaving: false };
  });

  for (const [id, i] of slotOf) {
    next.push({ id, entry: entries[i], slot: (i + 1) as Slot, rhythm: i, leaving: false });
  }
  return next;
}

/**
 * Maps ranked entries to islands with stable identities, and keeps an island
 * mounted while it sinks out of view after its owner drops off the podium.
 */
export function useIslands(entries: LeaderboardEntry[]) {
  const [seen, setSeen] = useState(entries);
  const [islands, setIslands] = useState(() => arrange([], entries));
  const [moves, setMoves] = useState(0);
  const [settled, setSettled] = useState(0);

  if (entries !== seen) {
    const next = arrange(islands, entries);
    const moved = islands.some((a) => {
      const b = next.find((n) => n.id === a.id);
      return !b || b.slot !== a.slot || b.leaving !== a.leaving;
    });
    setSeen(entries);
    setIslands(next);
    if (moved) setMoves(moves + 1);
  }

  const moving = moves !== settled;

  useEffect(() => {
    if (!moving) return;
    const id = setTimeout(() => {
      setIslands((list) => list.filter((island) => !island.leaving));
      setSettled(moves);
    }, MOVE_MS);
    return () => clearTimeout(id);
  }, [moving, moves]);

  return { islands, moving };
}
