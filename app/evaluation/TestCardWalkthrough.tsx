"use client";

import { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { ClosedProgramRun, useProgramRun } from "@/app/modelling/ClosedProgramRun";
import { DietTag } from "@/app/components/DietTag";
import { logAction } from "@/app/lib/experimentCollection";
import { readPlace, savePlace } from "@/app/lib/studyPlace";
import { RIGHT_COLOR, WRONG_COLOR } from "@/app/lib/uiStyle";
import { ModelTreeView, useTreePath } from "@/app/modelling/ModelReveal";
import { RealDietBack, TestProgress, useOneByOneTest } from "@/app/modelling/OneByOneTest";
import { type WhiteBoxTreeNode } from "@/app/modelling/trainingState";

export type TestRow = Record<string, string | number | boolean | undefined>;

const LABEL_COLUMN = "régime_alimentaire";
const PREDICTION_COLUMN = "régime_alimentaire_prédit";

export function DietBadge({ diet, small = false }: { diet: string; small?: boolean }) {
  return <DietTag diet={diet} size={small ? "sm" : "md"} />;
}

// Whether the program's answer was right, in words as well as colour.
function Verdict({ isCorrect }: { isCorrect: boolean }) {
  return (
    <span className="font-semibold" style={{ color: isCorrect ? RIGHT_COLOR.text : WRONG_COLOR.text }}>
      {isCorrect ? "✓ Juste" : "✗ Faux"}
    </span>
  );
}

// The program's answers seen so far. Each row is tinted green or red, and on
// the counting page also marked "✓ Juste" or "✗ Faux", so participants only
// have to count the marks. The narrow sidebar next to the cards keeps the tint
// only. Green and red mean right and wrong only (diets have their own colours).
export function TestResultsTable({ rows, showsMarks = true }: { rows: TestRow[]; showsMarks?: boolean }) {
  return (
    <table className="w-full border-collapse text-left text-[13px] text-[#18181b]">
      <thead>
        <tr className="border-b border-[#dedee0] text-[#52525b]">
          <th className="px-[6px] py-[4px] font-medium">Dinosaure</th>
          <th className="px-[6px] py-[4px] font-medium">Réponse du programme</th>
          <th className="px-[6px] py-[4px] font-medium">Vrai régime</th>
          {showsMarks && <th className="px-[6px] py-[4px] text-center font-medium">Le programme a-t-il juste ?</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => {
          const isCorrect = row[PREDICTION_COLUMN] === row[LABEL_COLUMN];

          return (
            <tr
              key={String(row.nom ?? index)}
              className="border-b border-white"
              style={{ backgroundColor: isCorrect ? RIGHT_COLOR.tint : WRONG_COLOR.tint }}
            >
              <td className="px-[6px] py-[2px] font-medium">{String(row.nom ?? "")}</td>
              <td className="px-[6px] py-[2px]"><DietBadge diet={String(row[PREDICTION_COLUMN] ?? "")} small /></td>
              <td className="px-[6px] py-[2px]"><DietBadge diet={String(row[LABEL_COLUMN] ?? "")} small /></td>
              {showsMarks && (
                <td className="px-[6px] py-[2px] text-center text-[14px]">
                  <Verdict isCorrect={isCorrect} />
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// How long the program's answer stays alone before the card turns over, then how
// long the turned card stays. One dinosaur takes as long in every condition:
// the closed program first "works" for about a second (useProgramRun).
const ANSWER_MS = 1700;
const TREE_ANSWER_MS = 2800;
const VERDICT_MS = 1500;

// C4 to C7 evaluation, part 1: one program, tested on 10 new dinosaurs, one
// after the other. The program stays in place, the dinosaurs are a pile of
// cards. For each: the card goes into the program, the program answers, the card
// turns over and shows the real diet. No running total: counting is part 2's
// task. C5 and C6 see the dinosaur's path down the tree, C4 and C7 the closed
// program.
export function TestCardWalkthrough({
  rows,
  features,
  treeNodes,
  isPaused = false,
  startsFinished = false,
  onComplete,
}: {
  rows: TestRow[];
  features: string[];
  treeNodes?: WhiteBoxTreeNode[];
  // The instructions are open over the page: the dinosaurs wait.
  isPaused?: boolean;
  // Back from the score page: every dinosaur is already tested.
  startsFinished?: boolean;
  onComplete: () => void;
}) {
  const [startCount] = useState(() =>
    startsFinished ? rows.length : Math.min(readPlace("evalRevealed") ?? 0, rows.length),
  );
  const [index, setIndex] = useState(Math.max(0, startCount - 1));
  const row = rows[index];
  const rowName = row ? String(row.nom ?? "") : "";
  const isRunning = useProgramRun(rowName, !treeNodes);
  const { pick, testedCount, revealedCount, isRevealed, nextAction } = useOneByOneTest({
    index,
    setIndex,
    count: rows.length,
    startCount,
    isAnswered: !isRunning,
    isPaused,
    answerMs: treeNodes ? TREE_ANSWER_MS : ANSWER_MS,
    verdictMs: VERDICT_MS,
    endLabel: "Calculer le score du programme",
    onComplete,
  });
  // A card already turned over can be turned back, to read its data again.
  const [frontShownFor, setFrontShownFor] = useState<string | null>(null);
  const isFlipped = isRevealed && !isRunning && frontShownFor !== rowName;
  const verdicts = rows
    .slice(0, revealedCount)
    .map((testRow) => testRow[PREDICTION_COLUMN] === testRow[LABEL_COLUMN]);
  const treePath = useTreePath(row, treeNodes);

  useEffect(() => savePlace("evalRevealed", revealedCount), [revealedCount]);

  // One entry per dinosaur looked at: its time runs until the next entry.
  useEffect(() => {
    if (rowName) {
      logAction(`eval_card:${rowName}`, { skipRepeat: true });
    }
  }, [rowName]);

  if (!row) {
    return null;
  }

  const prediction = String(row[PREDICTION_COLUMN] ?? "");
  const realDiet = String(row[LABEL_COLUMN] ?? "");

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col justify-between gap-[clamp(8px,1.6dvh,20px)]">
      <TestProgress
        index={index}
        names={rows.map((testRow) => String(testRow.nom ?? ""))}
        onPick={pick}
        testedCount={testedCount}
        verdicts={verdicts}
      />
      <div className="flex min-h-0 flex-1 items-center">
        <ClosedProgramRun
          answer={prediction}
          features={features}
          isRunning={isRunning}
          openProgram={
            treeNodes && (
              <ModelTreeView nodes={treeNodes} {...treePath} />
            )
          }
          row={row}
          pile={{
            remaining: rows.length - 1 - index,
            back: <RealDietBack name={rowName} realDiet={realDiet} />,
            isFlipped,
            onFlip: isRevealed && !isRunning ? () => setFrontShownFor(isFlipped ? rowName : null) : undefined,
          }}
          verdict={isRevealed ? prediction === realDiet : undefined}
        />
      </div>
      <div className="flex shrink-0 justify-center">
        <Button
          className={`min-h-[50px] min-w-[320px] rounded-full border-2 border-[#006fee] px-[28px] text-[18px] font-semibold disabled:opacity-45 ${
            nextAction.isMain ? "bg-[#006fee] text-white" : "bg-white text-[#0059c9]"
          }`}
          isDisabled={isRunning && nextAction.isMain}
          onPress={nextAction.onPress}
        >
          {nextAction.label}
        </Button>
      </div>
    </div>
  );
}
