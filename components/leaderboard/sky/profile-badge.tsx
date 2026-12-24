import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LeaderboardEntry } from "@/types/level";
import Art from "./art";
import { Slot } from "./use-islands";
import styles from "./sky-leaderboard.module.css";

/** The participant's own photo, seen through the crowned ring of their rank. */
export default function ProfileBadge({ entry, slot }: { entry: LeaderboardEntry; slot: Slot }) {
  const name = entry.nickname || entry.username;
  return (
    <div className={styles.profile}>
      <Avatar className={styles.avatar}>
        <AvatarImage src={entry.profileImage ?? undefined} alt={name} className="object-cover" />
        <AvatarFallback className={styles.initials}>{name.slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <Art name={`frame-${slot}`} className={styles.frame} />
    </div>
  );
}
