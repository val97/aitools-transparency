"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { logAction } from "@/app/lib/experimentCollection";
import { displayFeatureValue, ModelTreeView, splitFeatureName } from "./ModelReveal";
import { TestProgress, useDinoParade } from "./OneByOneTest";
import { type PredictionTableRow, type TrainingTableRow } from "./tableRows";
import { type WhiteBoxTreeNode } from "./trainingState";
import { whiteBoxPathForRow } from "./whiteBoxTree";

// C5 and C6, page 3 of the model phase: the tree fills the page, and a training
// dinosaur goes down it, question by question, with the one value each question
// asks about, until it stops on its answer. Then the next one goes by itself.

const STEP_MS = 1300;
const ANSWER_READING_MS = 1800;

// What the dinosaur shows at a question: "7 400 kg", or "bipède : oui".
function valueAt(node: WhiteBoxTreeNode, row: PredictionTableRow) {
  const feature = node.selectedSplit?.feature;

  if (!feature || !node.leftId || !node.rightId) {
    return "";
  }

  const value = displayFeatureValue(feature, (row as Record<string, string | number | boolean | undefined>)[feature]);

  return value === "oui" || value === "non" ? `${splitFeatureName(feature).name.toLowerCase()} : ${value}` : value;
}

export function TreeWalk({
  rows,
  nodes,
  isPaused,
  back,
  next,
}: {
  rows: PredictionTableRow[];
  nodes: WhiteBoxTreeNode[];
  // The instructions are open over the page: the dinosaur waits.
  isPaused: boolean;
  back: ReactNode;
  next: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [stepsTaken, setStepsTaken] = useState(0);
  const row = rows[selectedIndex];
  const path = useMemo(() => (row ? whiteBoxPathForRow(row as TrainingTableRow, nodes) : []), [nodes, row]);
  const lastStep = path.length - 1;
  const step = reduceMotion ? lastStep : Math.min(stepsTaken, lastStep);
  const highlightedIds = useMemo(() => new Set(path.slice(0, step + 1).map((node) => node.id)), [path, step]);

  useEffect(() => {
    if (isPaused || step >= lastStep) {
      return;
    }

    const timer = window.setTimeout(() => setStepsTaken(step + 1), STEP_MS);

    return () => window.clearTimeout(timer);
  }, [isPaused, lastStep, selectedIndex, step]);

  const showDino = useCallback((index: number) => {
    setSelectedIndex(index);
    setStepsTaken(0);
  }, []);
  const { testedCount } = useDinoParade({
    index: selectedIndex,
    setIndex: showDino,
    count: rows.length,
    isAnswered: step >= lastStep,
    isPaused,
    pauseMs: ANSWER_READING_MS,
  });

  const node = path[step];

  if (!row || !node) {
    return null;
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-[clamp(8px,1.6dvh,18px)]">
      <ModelTreeView
        highlightedIds={highlightedIds}
        maxScale={1.7}
        nodes={nodes}
        traveller={{ name: String(row.nom ?? ""), nodeId: node.id, value: valueAt(node, row) }}
      />
      <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-[16px] max-[799px]:grid-cols-2">
        <div>{back}</div>
        <div className="max-[799px]:order-first max-[799px]:col-span-2">
        <TestProgress
          index={selectedIndex}
          names={rows.map((dino) => String(dino.nom ?? ""))}
          onPick={(index) => {
            logAction(`tree_dino:${String(rows[index]?.nom ?? "")}`);
            showDino(index);
          }}
          testedCount={testedCount}
        />
        </div>
        <div className="flex justify-end">{next}</div>
      </div>
    </div>
  );
}
