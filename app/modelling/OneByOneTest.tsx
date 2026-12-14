"use client";

import { useEffect, useState } from "react";
import { logAction } from "@/app/lib/experimentCollection";
import { asDiet, DIET_COLORS, DIET_LABELS, RIGHT_COLOR, WRONG_COLOR } from "@/app/lib/uiStyle";

// Testing the program on dinosaurs one after the other in the evaluation (C4
// to C7): the program answers, then the card turns over and shows the real diet.
// The group turns the first card itself, to learn what is on the back; the
// others then follow by themselves, until the group pauses to talk about one.
export function useOneByOneTest({
  index,
  setIndex,
  count,
  startCount = 0,
  isAnswered,
  isPaused = false,
  answerMs,
  verdictMs,
  endLabel,
  onComplete,
}: {
  // The dinosaur shown; starts on the last one already turned over.
  index: number;
  setIndex: (index: number) => void;
  // How many dinosaurs there are.
  count: number;
  // How many are already turned over (back from the next page, or a reload).
  startCount?: number;
  // Whether the program has answered for the dinosaur shown.
  isAnswered: boolean;
  // The instructions are open over the page: the dinosaurs wait.
  isPaused?: boolean;
  // How long the answer, then the turned card, stay before going on.
  answerMs: number;
  verdictMs: number;
  endLabel: string;
  onComplete: () => void;
}) {
  const [testedCount, setTestedCount] = useState(Math.max(1, startCount));
  // How many real diets have been revealed: testedCount, or one less.
  const [revealedCount, setRevealedCount] = useState(startCount);
  const [isPlaying, setIsPlaying] = useState(false);
  const latest = testedCount - 1;
  const isRevealed = index < revealedCount;
  const isFinished = revealedCount === count;

  useEffect(() => {
    if (!isPlaying || isPaused || isFinished || !isAnswered) {
      return;
    }

    const timer = window.setTimeout(
      () => {
        if (isRevealed) {
          setIndex(index + 1);
          setTestedCount((tested) => Math.max(tested, index + 2));
        } else {
          setRevealedCount(index + 1);
        }
      },
      isRevealed ? verdictMs : answerMs,
    );

    return () => window.clearTimeout(timer);
  }, [answerMs, index, isAnswered, isFinished, isPaused, isPlaying, isRevealed, setIndex, verdictMs]);

  // Going back to a dinosaur stops the others, so the group can look at it.
  const pick = (picked: number) => {
    setIsPlaying(false);
    setIndex(picked);
  };
  // One button, always in the same place, for the next thing to do.
  const nextAction = isFinished
    ? { label: endLabel, isMain: true, onPress: onComplete }
    : isPlaying
      ? {
          label: "Pause",
          isMain: false,
          onPress: () => {
            logAction("eval_paused");
            setIsPlaying(false);
          },
        }
      : revealedCount === 0
        ? { label: "Retourner la carte", isMain: true, onPress: () => setRevealedCount(1) }
        : {
            label: revealedCount === 1 && testedCount === 1 ? `Voir les ${count - 1} autres` : "Reprendre",
            isMain: true,
            onPress: () => {
              setIndex(latest);
              setIsPlaying(true);
            },
          };

  return { pick, testedCount, revealedCount, isRevealed, nextAction };
}

// Where the group is in the 10 dinosaurs: small dots, not boxes, so they are not
// mistaken for what to click next. A tested one shows ✓ or ✗ and can be reopened.
export function TestProgress({
  names,
  index,
  testedCount,
  verdicts = [],
  onPick,
}: {
  names: string[];
  index: number;
  testedCount: number;
  // Whether the program was right, for the dinosaurs already revealed (the
  // evaluation only).
  verdicts?: boolean[];
  onPick: (index: number) => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-center gap-[18px]">
      <p className="text-[16px] font-semibold text-[#18181b]">
        Dinosaure {index + 1} sur {names.length}
      </p>
      <ol aria-label="Dinosaures" className="flex items-center gap-[6px]">
        {names.map((name, dinoIndex) => {
          const verdict = verdicts[dinoIndex];
          const color = verdict === undefined ? undefined : verdict ? RIGHT_COLOR : WRONG_COLOR;
          const isTested = dinoIndex < testedCount;
          const result = verdict === undefined ? "" : verdict ? ", réponse juste" : ", réponse fausse";

          return (
            <li key={name}>
              <button
                aria-current={dinoIndex === index ? "step" : undefined}
                aria-label={isTested ? `${name}${result}` : `Dinosaure ${dinoIndex + 1}, pas encore testé`}
                className={`grid size-[26px] place-items-center rounded-full text-[13px] font-bold ${
                  isTested ? "cursor-pointer border-[1.5px] border-[#9cc3f5] hover:border-[#006fee]" : "cursor-default"
                } ${dinoIndex === index ? "outline-[2.5px] outline-offset-[2px] outline-[#006fee]" : ""}`}
                disabled={!isTested}
                onClick={() => onPick(dinoIndex)}
                style={{
                  backgroundColor: color?.tint ?? (isTested ? "#ffffff" : "#efe8dc"),
                  color: color?.text ?? "#6b5d50",
                }}
                title={isTested ? name : undefined}
                type="button"
              >
                {verdict === undefined ? dinoIndex + 1 : verdict ? "✓" : "✗"}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// The back of a dinosaur's card: its real diet, from the palaeontologists.
export function RealDietBack({ name, realDiet }: { name: string; realDiet: string }) {
  const diet = asDiet(realDiet);

  return (
    <div className="flex flex-col items-center gap-[10px] text-center">
      <p className="max-w-full truncate text-[clamp(17px,1.5vw,28px)] font-bold">{name}</p>
      <p className="text-balance text-[14px] leading-[1.3] text-[#52525b]">
        Vrai régime, selon les paléontologues&nbsp;:
      </p>
      <p
        className="rounded-[14px] px-[22px] py-[8px] text-[clamp(22px,2.2vw,42px)] font-bold"
        style={{ backgroundColor: DIET_COLORS[diet].tint, color: DIET_COLORS[diet].text }}
      >
        {DIET_LABELS[diet]}
      </p>
    </div>
  );
}

// Training, last page: the dinosaurs go through the program by themselves, one
// after the other, so « Suite » is the only button. Picking a dot goes back to a
// dinosaur; the next ones follow again, until all of them have passed once.
export function useDinoParade({
  index,
  setIndex,
  count,
  isAnswered,
  isPaused = false,
  pauseMs,
  startsFinished = false,
  onFinish,
}: {
  index: number;
  setIndex: (index: number) => void;
  count: number;
  // Whether the dinosaur shown has its answer.
  isAnswered: boolean;
  // The instructions are open over the page: the dinosaurs wait.
  isPaused?: boolean;
  // Time to read the answer before the next dinosaur.
  pauseMs: number;
  startsFinished?: boolean;
  onFinish?: () => void;
}) {
  const [isFinished, setIsFinished] = useState(startsFinished);
  const [testedCount, setTestedCount] = useState(startsFinished ? count : 1);

  useEffect(() => {
    if (isPaused || isFinished || !isAnswered) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (index + 1 < count) {
        setIndex(index + 1);
        setTestedCount((tested) => Math.max(tested, index + 2));
      } else {
        setIsFinished(true);
        onFinish?.();
      }
    }, pauseMs);

    return () => window.clearTimeout(timer);
  }, [count, index, isAnswered, isFinished, isPaused, onFinish, pauseMs, setIndex]);

  return { testedCount };
}
