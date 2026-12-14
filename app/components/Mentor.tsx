"use client";

import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useEffect, useState } from "react";

// Prof. Morel, head of the dig team, guides students between the steps of
// the original activity (C1 to C3). The mentor only frames and links the
// steps; feedback inside each step is unchanged.

export const MENTOR_NAME = "Prof. Morel";

export type MentorMood = "happy" | "think" | "point";

type MouthShape = "closed" | "half" | "open";

// The mentor is drawn as stacked layers of the same canvas size: a pose
// (body and head, no eyes or mouth), then eyes, then a mouth. To swap in
// new drawings, replace the files in public/mentor/ (or change the paths
// and the canvas size here). The current drawings are stand-ins.
export const MENTOR_ART = {
  width: 400,
  height: 520,
  poses: {
    happy: "/mentor/pose-happy.svg",
    think: "/mentor/pose-think.svg",
    point: "/mentor/pose-point.svg",
  } satisfies Record<MentorMood, string>,
  eyes: {
    open: "/mentor/eyes-open.svg",
    closed: "/mentor/eyes-closed.svg",
  },
  mouths: {
    closed: "/mentor/mouth-closed.svg",
    half: "/mentor/mouth-half.svg",
    open: "/mentor/mouth-open.svg",
  } satisfies Record<MouthShape, string>,
  background: "/background.png",
  // The square of the canvas shown in the round portrait: [x, y, size].
  portraitCrop: [64, 4, 272] as const,
};

const TALK_CYCLE: MouthShape[] = ["half", "open", "half", "closed"];

function useBlink() {
  const [isClosed, setIsClosed] = useState(false);

  useEffect(() => {
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(
        () => {
          setIsClosed(true);
          timer = window.setTimeout(() => {
            setIsClosed(false);
            schedule();
          }, 140);
        },
        2500 + Math.random() * 3000,
      );
    };

    schedule();

    return () => window.clearTimeout(timer);
  }, []);

  return isClosed;
}

function useMouth(isTalking: boolean) {
  const reduceMotion = useReducedMotion();
  const [frame, setFrame] = useState(0);
  const animates = isTalking && !reduceMotion;

  useEffect(() => {
    if (!animates) {
      return;
    }

    const timer = window.setInterval(() => setFrame((current) => current + 1), 120);

    return () => window.clearInterval(timer);
  }, [animates]);

  return animates ? TALK_CYCLE[frame % TALK_CYCLE.length] : "closed";
}

// Every layer stays mounted (hidden ones are transparent), so swapping a
// pose, the eyes or the mouth never waits for an image to load.
function Layer({ src, isShown }: { src: string; isShown: boolean }) {
  return (
    <Image
      alt=""
      className={`pointer-events-none absolute inset-0 h-full w-full select-none ${isShown ? "opacity-100" : "opacity-0"}`}
      draggable={false}
      height={MENTOR_ART.height}
      src={src}
      unoptimized
      width={MENTOR_ART.width}
    />
  );
}

function MentorLayers({ mood, eyesClosed, mouth }: { mood: MentorMood; eyesClosed: boolean; mouth: MouthShape }) {
  return (
    <>
      {(Object.keys(MENTOR_ART.poses) as MentorMood[]).map((pose) => (
        <Layer isShown={pose === mood} key={pose} src={MENTOR_ART.poses[pose]} />
      ))}
      <Layer isShown={!eyesClosed} src={MENTOR_ART.eyes.open} />
      <Layer isShown={eyesClosed} src={MENTOR_ART.eyes.closed} />
      {(Object.keys(MENTOR_ART.mouths) as MouthShape[]).map((shape) => (
        <Layer isShown={shape === mouth} key={shape} src={MENTOR_ART.mouths[shape]} />
      ))}
    </>
  );
}

// The full mentor: breathes, blinks, moves the mouth while talking and
// hops a little when the pose changes.
export function MentorCharacter({
  mood = "happy",
  isTalking = false,
  className = "",
}: {
  mood?: MentorMood;
  isTalking?: boolean;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const eyesClosed = useBlink();
  const mouth = useMouth(isTalking);
  const hop = useAnimationControls();

  useEffect(() => {
    if (!reduceMotion) {
      void hop.start({ y: [0, -12, 0], transition: { duration: 0.35, ease: "easeOut" } });
    }
  }, [hop, mood, reduceMotion]);

  return (
    <motion.div animate={hop} aria-hidden="true" className={className}>
      <motion.div
        animate={reduceMotion ? undefined : { scaleY: [1, 1.012, 1] }}
        className="relative w-full origin-bottom"
        style={{ aspectRatio: `${MENTOR_ART.width} / ${MENTOR_ART.height}` }}
        transition={{ duration: 3.2, ease: "easeInOut", repeat: Infinity }}
      >
        <MentorLayers eyesClosed={eyesClosed} mood={mood} mouth={mouth} />
      </motion.div>
    </motion.div>
  );
}

// The mentor's head in a round frame, for the step instructions.
export function MentorPortrait({ size = 64 }: { size?: number }) {
  const eyesClosed = useBlink();
  const [cropX, cropY, cropSize] = MENTOR_ART.portraitCrop;
  const scale = size / cropSize;

  return (
    <div
      aria-hidden="true"
      className="relative shrink-0 overflow-hidden rounded-full bg-[#f4e6cf]"
      style={{ height: size, width: size }}
    >
      <div
        className="absolute"
        style={{
          height: MENTOR_ART.height * scale,
          left: -cropX * scale,
          top: -cropY * scale,
          width: MENTOR_ART.width * scale,
        }}
      >
        <MentorLayers eyesClosed={eyesClosed} mood="happy" mouth="closed" />
      </div>
    </div>
  );
}
