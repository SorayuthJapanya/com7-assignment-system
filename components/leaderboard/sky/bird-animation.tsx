"use client";

import { RefObject, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import styles from "./sky-leaderboard.module.css";

type Point = { x: number; y: number };
type Step =
  | { kind: "fly"; path: [Point, Point, Point, Point]; seconds: number; ease: (t: number) => number; land?: HTMLElement }
  | { kind: "spin"; from: Point; push: number; seconds: number }
  | { kind: "perch"; on: HTMLElement; seconds: number };

interface Bird {
  el: HTMLElement;
  steps: Step[];
  time: number;
  rest: number;
  size: number;
  phase: number;
  facing: number;
}

const COUNT = 2;
const linear = (t: number) => t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeIn = (t: number) => t * t * 0.6 + t * 0.4;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function bezier([a, b, c, d]: [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return {
    x: a.x * w[0] + b.x * w[1] + c.x * w[2] + d.x * w[3],
    y: a.y * w[0] + b.y * w[1] + c.y * w[2] + d.y * w[3],
  };
}

/**
 * One loop drives both birds. They meet for a playful bump, one of them also
 * visits an island, and otherwise they simply cross the sky.
 */
function startFlock(scene: HTMLElement, els: HTMLElement[]) {
  let width = scene.clientWidth;
  let height = scene.clientHeight;
  const resize = new ResizeObserver(() => {
    width = scene.clientWidth;
    height = scene.clientHeight;
  });
  resize.observe(scene);

  const birds: Bird[] = els.map((el, i) => ({
    el, steps: [], time: 0, size: 0.8, phase: i * 1.7, facing: 1,
    rest: 0.25 + i * 0.35,
  }));

  let clock = 0;
  let nextMeeting = rand(8, 11);
  let nextVisit = rand(5, 7);
  let frame = 0;
  let last = 0;

  const edge = (side: number, y: number): Point => ({ x: side > 0 ? width + 50 : -50, y });

  const setLane = (bird: Bird, near: boolean) => {
    bird.el.dataset.lane = near ? "near" : "far";
    bird.size = (near ? rand(0.8, 0.95) : rand(0.5, 0.7)) * (width < 600 ? 0.7 : 1);
  };

  const cruise = (bird: Bird) => {
    const from = Math.random() < 0.5 ? -1 : 1;
    const near = Math.random() < 0.4;
    setLane(bird, near);
    // Passers-by stay behind the islands, so they never cross a rank sign or a mascot.
    bird.el.dataset.lane = "far";
    const y = () => height * (near ? rand(0.5, 0.86) : rand(0.05, 0.5));
    const speed = near ? rand(80, 115) : rand(48, 80);
    bird.steps = [{
      kind: "fly", ease: linear, seconds: (width + 100) / speed,
      path: [edge(from, y()), { x: width * (0.5 + from * 0.2), y: y() }, { x: width * (0.5 - from * 0.2), y: y() }, edge(-from, y())],
    }];
  };

  const meet = (a: Bird, b: Bird) => {
    const wide = width >= 600;
    const spot = {
      x: width * (Math.random() < 0.5 ? (wide ? 0.32 : 0.16) : wide ? 0.68 : 0.84),
      y: height * (wide ? rand(0.12, 0.17) : rand(0.05, 0.1)),
    };
    [a, b].forEach((bird, i) => {
      const side = i ? 1 : -1;
      setLane(bird, true);
      const touch = { x: spot.x + side * 15, y: spot.y };
      const thrown = { x: touch.x + side * 34, y: touch.y + 10 };
      bird.steps = [
        { kind: "fly", ease: linear, seconds: 4.6, path: [edge(side, height * rand(0.1, 0.4)), { x: spot.x + side * width * 0.4, y: height * 0.02 }, { x: touch.x + side * 90, y: touch.y + 34 }, touch] },
        { kind: "spin", from: touch, push: side * 34, seconds: 0.95 },
        { kind: "fly", ease: easeIn, seconds: 5, path: [thrown, { x: thrown.x + side * 70, y: thrown.y + 40 }, { x: thrown.x + side * width * 0.25, y: height * 0.02 }, edge(side, height * rand(0.02, 0.2))] },
      ];
    });
  };

  const visit = (bird: Bird) => {
    const perches = scene.querySelectorAll<HTMLElement>("[data-perch]");
    if (!perches.length) return cruise(bird);
    const on = perches[Math.floor(Math.random() * perches.length)];
    const at = locate(on);
    const side = at.x > width / 2 ? 1 : -1;
    setLane(bird, true);
    bird.steps = [
      { kind: "fly", ease: easeOut, seconds: 5, land: on, path: [edge(side, height * 0.34), { x: at.x + side * 150, y: at.y - 80 }, { x: at.x + side * 50, y: at.y - 50 }, at] },
      { kind: "perch", on, seconds: rand(4, 6) },
      { kind: "fly", ease: easeIn, seconds: 4.4, path: [at, { x: at.x + side * 40, y: at.y - 60 }, { x: at.x + side * 150, y: at.y - 50 }, edge(side, height * rand(0.3, 0.6))] },
    ];
  };

  function locate(el: HTMLElement): Point {
    const box = el.getBoundingClientRect();
    const origin = scene.getBoundingClientRect();
    return { x: box.left - origin.left, y: box.top - origin.top };
  }

  const place = (bird: Bird, p: Point, tilt = 0, squash = 1) => {
    const s = bird.size;
    bird.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) scale(${(bird.facing * s).toFixed(3)}, ${(s * squash).toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;
  };

  const advance = (bird: Bird, dt: number) => {
    const step = bird.steps[0];
    if (!step) return;
    bird.time += dt;
    const t = Math.min(1, bird.time / step.seconds);

    if (step.kind === "fly") {
      if (step.land?.isConnected) step.path[3] = locate(step.land);
      const p = bezier(step.path, step.ease(t));
      const ahead = bezier(step.path, Math.min(1, step.ease(t) + 0.01));
      const dx = ahead.x - p.x;
      if (Math.abs(dx) > 0.05) bird.facing = Math.sign(dx);
      const slope = Math.atan2(ahead.y - p.y, Math.abs(dx) + 0.001) * (180 / Math.PI);
      // The bob fades at both ends so steps join without a jump.
      const bob = Math.sin(bird.time * 2.1 + bird.phase) * 7 * Math.sin(Math.PI * t);
      bird.el.dataset.mode = slope > 14 && !step.land ? "glide" : "flap";
      place(bird, { x: p.x, y: p.y + bob }, t === 1 ? 0 : clamp(slope * 0.5, -22, 22));
    } else if (step.kind === "spin") {
      const out = easeOut(t);
      bird.el.dataset.mode = "flap";
      place(
        bird,
        { x: step.from.x + step.push * out, y: step.from.y - Math.sin(Math.PI * t) * 20 + 10 * t },
        -360 * out,
        t < 0.12 ? 0.78 : 1,
      );
    } else {
      const hop = Math.max(0, Math.sin(bird.time * 5.2)) * (bird.time % 3 < 1.2 ? 6 : 0);
      if (bird.time > step.seconds * 0.55 && bird.time - dt <= step.seconds * 0.55) bird.facing *= -1;
      bird.el.dataset.mode = "perch";
      const p = locate(step.on);
      place(bird, { x: p.x, y: p.y - hop });
      const next = bird.steps[1];
      if (next?.kind === "fly") next.path[0] = p;
    }

    if (t === 1) {
      bird.steps.shift();
      bird.time = 0;
      if (!bird.steps.length) bird.rest = rand(5, 12);
    }
  };

  const tick = (now: number) => {
    // Clamp so returning to the tab never teleports a bird.
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    clock += dt;

    const meeting = clock > nextMeeting;
    const visiting = clock > nextVisit;
    if (meeting && !birds[0].steps.length && !birds[1].steps.length) {
      meet(birds[0], birds[1]);
      nextMeeting = clock + rand(22, 34);
    }
    birds.forEach((bird, i) => {
      if (!bird.steps.length) {
        bird.rest -= dt;
        if (i === 1 && visiting) {
          visit(bird);
          nextVisit = clock + rand(24, 38);
        } else if (bird.rest <= 0 && !(meeting && i < 2)) {
          cruise(bird);
        }
      }
      advance(bird, dt);
    });
    frame = requestAnimationFrame(tick);
  };

  return {
    play() {
      last = 0;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    },
    pause: () => cancelAnimationFrame(frame),
    stop() {
      cancelAnimationFrame(frame);
      resize.disconnect();
    },
  };
}

// Traced from the asset pack's bird, which only comes with its wings raised.
// Far wing, then near wing, for each pose of the beat.
const WINGS = {
  up: [
    "M186 42C200 32 214 20 224 17C232 26 228 48 218 62C210 74 198 82 188 84",
    "M113 62C98 44 66 24 30 13C14 9 10 20 16 32C18 40 22 46 28 49C22 58 34 68 44 68C40 80 52 92 66 93C68 106 86 112 100 104",
  ],
  mid: [
    "M184 64C200 56 220 54 234 60C236 72 214 86 188 90",
    "M112 66C86 54 46 48 18 56C4 60 8 74 22 75C16 86 30 92 42 88C42 100 58 104 70 97C78 106 96 102 108 90",
  ],
  down: [
    "M182 86C200 92 216 108 218 128C206 136 186 124 172 110",
    "M112 78C92 78 66 98 50 124C40 140 36 160 48 162C58 164 62 154 64 148C72 158 86 150 84 138C96 144 108 132 104 120C116 112 120 96 116 86",
  ],
  rest: ["", "M112 74C88 74 66 92 48 112C68 122 98 118 114 100"],
} as const;

function BirdSprite() {
  const poses = Object.entries(WINGS);
  return (
    <svg viewBox="0 0 243 173" className={cn(styles.part, styles.birdArt)}>
      {poses.map(([pose, [far]]) => (
        <path key={pose} d={far} className={styles.wing} data-pose={pose} />
      ))}
      <path d="M113 62C122 36 136 21 156 21C178 21 192 42 190 72C188 108 162 138 122 141C112 141 110 150 104 156C96 164 86 158 84 152C72 154 62 146 64 140C52 140 46 130 56 126C70 120 82 118 92 112C100 100 100 76 113 62Z" />
      <path d="M70 134C100 142 150 132 172 108C160 134 130 140 108 140C96 156 84 148 84 142C76 144 68 140 70 134Z" className={styles.shade} />
      {poses.map(([pose, [, near]]) => (
        <g key={pose} className={styles.wing} data-pose={pose}>
          {/* Hides the body outline where a raised wing joins it. */}
          {(pose === "up" || pose === "mid") && <path d="M112 63L124 72L114 98L98 104L97 84Z" stroke="none" />}
          <path d={near} />
        </g>
      ))}
      <path d="M180 48C192 42 208 46 207 52C204 62 194 70 184 68C176 64 176 54 180 48Z" className={styles.beak} />
      <circle cx="158" cy="55" r="7" className={styles.eye} />
      <ellipse cx="148" cy="73" rx="10" ry="6" className={styles.blush} />
    </svg>
  );
}

export default function BirdAnimation({
  sceneRef,
  active,
  still,
}: {
  sceneRef: RefObject<HTMLElement | null>;
  active: boolean;
  still: boolean;
}) {
  const els = useRef<(HTMLSpanElement | null)[]>([]);
  const flock = useRef<ReturnType<typeof startFlock> | null>(null);

  useEffect(() => {
    if (still || !sceneRef.current) return;
    const running = startFlock(sceneRef.current, els.current.filter((el) => el !== null));
    flock.current = running;
    return () => {
      running.stop();
      flock.current = null;
    };
  }, [sceneRef, still]);

  useEffect(() => {
    if (active) flock.current?.play();
    else flock.current?.pause();
  }, [active, still]);

  return Array.from({ length: COUNT }, (_, i) => (
    <span
      key={i}
      ref={(el) => { els.current[i] = el; }}
      className={styles.bird}
      data-kind={i % 2 ? 2 : 1}
      data-lane="far"
      data-mode="flap"
      data-still={still || undefined}
      aria-hidden
    >
      <BirdSprite />
    </span>
  ));
}
