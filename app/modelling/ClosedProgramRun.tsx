"use client";

import { type ReactNode, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BlankSheet, FlowArrow, ProgramBox } from "@/app/components/ProgramPictures";
import { asDiet, DIET_COLORS, DIET_LABELS, RIGHT_COLOR, WRONG_COLOR } from "@/app/lib/uiStyle";
import { PileCard, TravellingCard } from "./DinoPile";
import { displayFeatureValue, splitFeatureName } from "./ModelReveal";

// A dinosaur going through the program: its card comes in on the left, the gears
// turn, the answer comes out on the right. Closed, it shows nothing about how
// the program decides; in C5 and C6's evaluation the tree takes its place.

const RUN_MS = 1100;

// True from the moment a dinosaur is picked until its answer comes out.
export function useProgramRun(dinoName: string, isEnabled = true) {
  const reduceMotion = useReducedMotion();
  const [finishedName, setFinishedName] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setFinishedName(dinoName), RUN_MS);

    return () => window.clearTimeout(timer);
  }, [dinoName]);

  return isEnabled && !reduceMotion && finishedName !== dinoName;
}

type DinoRow = Record<string, string | number | boolean | undefined>;

const RUN_BOX_CLASS =
  "flex min-w-0 flex-col justify-center rounded-[20px] border-[2px] bg-white px-[clamp(14px,1.5vw,24px)] text-[#18181b] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]";
const RUN_HEIGHT = "h-[clamp(156px,29dvh,320px)]";

// One run, across the page: the dinosaur goes in, the answer comes out. The
// same picture in the warm-up, training part 2 and the evaluation.
export function ClosedProgramRun({
  row,
  features,
  answer,
  isRunning,
  runningLabel = "Le programme calcule…",
  openProgram,
  pile,
  verdict,
}: {
  row: DinoRow;
  // Left out in the warm-up, before the group knows what the program uses: a
  // sheet with only the name goes in, instead of the values.
  features?: string[];
  answer: string;
  isRunning: boolean;
  runningLabel?: string;
  // C5 and C6: the program's tree, shown in the closed program's place. It
  // needs the room, so the boxes beside it are narrower.
  openProgram?: ReactNode;
  // The dinosaurs come from a pile of cards. In the evaluation the card has a
  // back, with the real diet, and can be turned over.
  pile?: { remaining: number; back?: ReactNode; isFlipped?: boolean; onFlip?: () => void };
  // The evaluation: whether the answer is right; undefined before the card is
  // turned over.
  verdict?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const name = String(row.nom ?? "");
  const diet = asDiet(answer);
  const isNarrow = Boolean(openProgram);
  // The tree stays between the boxes; only on a very narrow window (under 800 px)
  // does it go under them, so they are lower.
  const runHeight = isNarrow ? "h-[clamp(180px,29dvh,320px)] max-[799px]:h-[132px]" : RUN_HEIGHT;
  const verdictColor = verdict === undefined || isRunning ? undefined : verdict ? RIGHT_COLOR : WRONG_COLOR;
  const cardClassName = `${RUN_BOX_CLASS} ${runHeight} gap-[6px] overflow-hidden border-[#006fee]`;
  const cardContent = features ? (
    <>
      <p className={`truncate font-bold ${isNarrow ? "text-[clamp(13px,1.4vw,20px)]" : "text-[clamp(20px,1.8vw,34px)]"}`}>{name}</p>
      <dl
        className={`grid grid-cols-[auto_1fr] leading-[1.45] ${
          isNarrow ? "items-baseline gap-x-[10px] gap-y-[3px] text-[clamp(14px,1.2vw,17px)]" : "gap-x-[16px] text-[clamp(16px,1.25vw,24px)]"
        }`}
      >
        {features.map((feature) => (
          <div className="contents" key={feature}>
            <dt className="text-[#52525b]">{splitFeatureName(feature).name}</dt>
            <dd className={`font-semibold ${isNarrow ? "leading-[1.25]" : "truncate"}`}>{displayFeatureValue(feature, row[feature])}</dd>
          </div>
        ))}
      </dl>
    </>
  ) : (
    <BlankSheet name={name} />
  );

  return (
    <div
      className={`grid w-full items-center ${
        isNarrow
          ? "h-full min-h-0 gap-[clamp(6px,1vw,18px)] max-[799px]:grid-cols-[1fr_auto_1fr] max-[799px]:grid-rows-[auto_minmax(0,1fr)] min-[800px]:grid-cols-[clamp(172px,19vw,290px)_auto_minmax(0,1fr)_auto_clamp(168px,17.5vw,260px)] min-[800px]:grid-rows-[minmax(0,1fr)]"
          : "shrink-0 grid-cols-[1fr_auto_1fr_auto_1fr] gap-[clamp(10px,1.5vw,24px)]"
      }`}
    >
      {pile ? (
        <PileCard name={name} {...pile} className={cardClassName}>
          {cardContent}
        </PileCard>
      ) : (
        <motion.article
          animate={{ opacity: 1, x: 0 }}
          aria-label={features ? `Données de ${name}` : `Fiche de ${name}`}
          className={cardClassName}
          initial={reduceMotion ? false : { opacity: 0, x: -24 }}
          key={name}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          {cardContent}
        </motion.article>
      )}
      <span className="relative flex">
        <FlowArrow className="-rotate-90 scale-150" isOn={isRunning} />
        {pile && <TravellingCard key={name} name={name} />}
      </span>
      {openProgram ? (
        <div className="flex h-full min-h-0 min-w-0 max-[799px]:order-last max-[799px]:col-span-3">{openProgram}</div>
      ) : (
        <ProgramBox isRunning={isRunning} large />
      )}
      <span className={isNarrow ? "flex max-[799px]:hidden" : "flex"}>
        <FlowArrow className="-rotate-90 scale-150" isOn={!isRunning} />
      </span>
      <div
        aria-live="polite"
        className={`${RUN_BOX_CLASS} ${runHeight} items-center gap-[10px] border-transparent text-center`}
        style={verdictColor && { backgroundColor: verdictColor.tint, borderColor: verdictColor.text }}
      >
        {isRunning ? (
          <p className="text-[18px] text-[#52525b]">{runningLabel}</p>
        ) : (
          <>
            <p className={`text-balance ${isNarrow ? "text-[16px]" : "text-[18px]"}`}>Le programme répond&nbsp;:</p>
            <p
              className="rounded-[14px] px-[22px] py-[8px] text-[clamp(22px,2.2vw,42px)] font-bold"
              style={{ backgroundColor: DIET_COLORS[diet].tint, color: DIET_COLORS[diet].text }}
            >
              {DIET_LABELS[diet]}
            </p>
            {verdictColor && (
              <p
                className={`font-semibold ${isNarrow ? "text-balance text-[15px] leading-[1.25]" : "whitespace-nowrap text-[clamp(16px,1.25vw,22px)]"}`}
                style={{ color: verdictColor.text }}
              >
                {verdict ? "✓ Le programme a juste" : "✗ Le programme se trompe"}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
