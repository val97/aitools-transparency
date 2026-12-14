"use client";

import { type ReactNode, useState } from "react";
import { logAction } from "@/app/lib/experimentCollection";
import { ClosedProgramRun, useProgramRun } from "./ClosedProgramRun";
import { TestProgress, useDinoParade } from "./OneByOneTest";
import { LABEL_COLUMN, PREDICTION_COLUMN, type PredictionTableRow } from "./tableRows";

// C4 and C7, page 2 of 2 of the model phase: the training dinosaurs are a pile
// of cards that go through the closed program by themselves, one at a time, laid
// out like the evaluation. Nothing they could not already read in the table. C5
// and C6 see the tree instead (TreeWalk.tsx).

const ANSWER_READING_MS = 900;

export function TrainingWalkthrough({
  rows,
  features,
  hasFinished,
  isPaused,
  onFinish,
  back,
  next,
}: {
  rows: PredictionTableRow[];
  // Left out in C7, where the data stays hidden: only the dinosaur's name goes in.
  features?: string[];
  // Every dinosaur has passed (also when coming back to the page).
  hasFinished: boolean;
  // The instructions are open over the page: the dinosaurs wait.
  isPaused: boolean;
  onFinish: () => void;
  back: ReactNode;
  // Only shown once every dinosaur has passed.
  next: ReactNode;
}) {
  const [index, setIndex] = useState(hasFinished ? rows.length - 1 : 0);
  const row = rows[index];
  const isRunning = useProgramRun(String(row?.nom ?? ""));
  const { testedCount } = useDinoParade({
    index,
    setIndex,
    count: rows.length,
    isAnswered: !isRunning,
    isPaused,
    pauseMs: ANSWER_READING_MS,
    startsFinished: hasFinished,
    onFinish,
  });
  // A dinosaur's dot shows whether the program was right, once it has answered.
  const answeredCount = hasFinished || !isRunning || index < testedCount - 1 ? testedCount : testedCount - 1;

  if (!row) {
    return null;
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col justify-between gap-[clamp(8px,1.6dvh,20px)]">
      <TestProgress
        index={index}
        names={rows.map((dino) => String(dino.nom ?? ""))}
        onPick={(picked) => {
          logAction(`answers_dino:${String(rows[picked]?.nom ?? "")}`);
          setIndex(picked);
        }}
        testedCount={testedCount}
        verdicts={rows.slice(0, answeredCount).map((dino) => dino[LABEL_COLUMN] === dino[PREDICTION_COLUMN])}
      />
      <section aria-label="Le programme" className="flex min-h-0 flex-1 items-center">
        <ClosedProgramRun
          answer={String(row[PREDICTION_COLUMN] ?? "")}
          features={features}
          isRunning={isRunning}
          pile={{ remaining: rows.length - 1 - index }}
          row={row}
        />
      </section>
      <div className="flex min-h-[44px] shrink-0 items-center justify-between">
        {back}
        {hasFinished && next}
      </div>
    </div>
  );
}
