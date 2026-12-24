import Image from "next/image";

// Pixel sizes of the files in public/leaderboard.
const SIZE = {
  airship: [229, 200], "airship-flag": [229, 200],
 "butterfly-1": [65, 60],
  cloud: [291, 235], "frame-1": [224, 230], "frame-2": [193, 202], "frame-3": [192, 202],
  "island-1": [328, 302], "island-2": [264, 250], "island-3": [215, 207],
  "mascot-1": [207, 205], "mascot-1-cape-l": [207, 205], "mascot-1-cape-r": [207, 205], "mascot-2": [164, 186],
  "mascot-2-tail": [164, 186], "mascot-3": [164, 208], "mascot-3-ear-l": [164, 208],
  "mascot-3-ear-r": [164, 208], "sign-1": [166, 106], "sign-2": [148, 94], "sign-3": [140, 92],
 islet: [109, 124], sky: [1400, 788], sparkle: [46, 55], star: [40, 40],
} as const;

export type ArtName = keyof typeof SIZE;

/** One layer of the illustration. Decorative and already compressed, so it skips the image optimizer. */
export default function Art({ name, className }: { name: ArtName; className?: string }) {
  const [width, height] = SIZE[name];
  return (
    <Image
      src={`/leaderboard/${name}.webp`}
      alt=""
      width={width}
      height={height}
      unoptimized
      loading="eager"
      draggable={false}
      className={className}
    />
  );
}
