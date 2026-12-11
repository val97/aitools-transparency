"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/react";
import { GoGear } from "react-icons/go";
import { DietTag } from "@/app/components/DietTag";
import { logAction } from "@/app/lib/experimentCollection";
import { RIGHT_COLOR, WRONG_COLOR } from "@/app/lib/uiStyle";
import { ModelTreeView } from "@/app/modelling/ModelReveal";
import { type TrainingTableRow } from "@/app/modelling/tableRows";
import { type WhiteBoxTreeNode } from "@/app/modelling/trainingState";
import { whiteBoxPathForRow } from "@/app/modelling/whiteBoxTree";

export type TestRow = Record<string, string | number | boolean | undefined>;

const LABEL_COLUMN = "régime_alimentaire";
const PREDICTION_COLUMN = "régime_alimentaire_prédit";
const PANEL_CLASS_NAME = "flex flex-col gap-[12px] rounded-[20px] bg-white p-[20px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]";

function formatValue(value: string | number | boolean | undefined) {
  const text = String(value ?? "");

  if (text.toLowerCase() === "true") {
    return "vrai";
  }

  if (text.toLowerCase() === "false") {
    return "faux";
  }

  return text;
}

export function DietBadge({ diet, small = false }: { diet: string; small?: boolean }) {
  return <DietTag diet={diet} size={small ? "sm" : "md"} />;
}

// Whether the program's answer was right, in words as well as colour.
function Verdict({ isCorrect, long = false }: { isCorrect: boolean; long?: boolean }) {
  return (
    <span className="font-semibold" style={{ color: isCorrect ? RIGHT_COLOR.text : WRONG_COLOR.text }}>
      {isCorrect ? "✓ " : "✗ "}
      {long ? (isCorrect ? "Le programme a juste" : "Le programme se trompe") : isCorrect ? "Juste" : "Faux"}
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

function HiddenModelCard({ prediction }: { prediction: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center rounded-[20px] bg-white/70 p-[12px]">
      <article className="relative flex h-[200px] w-[275px] flex-col items-center justify-center gap-[12px] rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]">
        <GoGear aria-hidden="true" className="absolute left-[10px] top-[10px] size-[20px]" />
        <GoGear aria-hidden="true" className="absolute right-[10px] top-[10px] size-[20px]" />
        <GoGear aria-hidden="true" className="absolute bottom-[10px] left-[10px] size-[20px]" />
        <GoGear aria-hidden="true" className="absolute bottom-[10px] right-[10px] size-[20px]" />
        <h2 className="text-[24px] font-bold text-black">Programme</h2>
        <p className="text-[14px] text-[#52525b]">Réponse du programme :</p>
        <DietBadge diet={prediction} />
      </article>
    </div>
  );
}

// C4 to C7 evaluation: the new dinosaurs arrive one card at a time. Each
// card shows the dinosaur's data, the program's answer and the real diet.
// C5 and C6 also see the dinosaur's path down the tree, with its own value
// next to each question; C4 and C7 only the closed program.
export function TestCardWalkthrough({
  rows,
  features,
  treeNodes,
  onComplete,
}: {
  rows: TestRow[];
  features: string[];
  treeNodes?: WhiteBoxTreeNode[];
  onComplete: () => void;
}) {
  const [index, setIndex] = useState(0);
  const row = rows[index];
  const seenRows = rows.slice(0, index + 1);
  const paths = useMemo(
    () => (treeNodes ? rows.map((testRow) => whiteBoxPathForRow(testRow as TrainingTableRow, treeNodes)) : []),
    [rows, treeNodes],
  );
  const dinosaursByLeaf = useMemo(() => {
    const byLeaf = new Map<string, string[]>();

    paths.slice(0, index + 1).forEach((path, rowIndex) => {
      const leaf = path[path.length - 1];

      if (leaf) {
        byLeaf.set(leaf.id, [...(byLeaf.get(leaf.id) ?? []), String(rows[rowIndex]?.nom ?? "")]);
      }
    });

    return byLeaf;
  }, [index, paths, rows]);
  const highlightedIds = useMemo(
    () => new Set((paths[index] ?? []).map((node) => node.id)),
    [index, paths],
  );
  const rowName = row ? String(row.nom ?? "") : "";

  // One entry per dinosaur shown: its time runs until the next entry.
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
  const isLastRow = index === rows.length - 1;

  return (
    <div className="flex min-h-0 w-full flex-1 gap-[20px]">
      <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
        <section className={PANEL_CLASS_NAME} aria-label="Nouveau dinosaure">
          <div className="flex items-baseline justify-between gap-[16px]">
            <h2 className="text-[20px] font-bold leading-[1.3] text-black">
              Nouveau dinosaure : {String(row.nom ?? "")}
            </h2>
            <p className="text-[14px] font-medium text-[#71717a]">
              Dinosaure {index + 1}/{rows.length}
            </p>
          </div>
          <dl className="flex flex-wrap gap-x-[22px] gap-y-[4px] text-[14px]">
            {features.map((feature) => (
              <div key={feature} className="flex gap-[6px]">
                <dt className="text-[#52525b]">{feature} :</dt>
                <dd className="font-semibold text-[#18181b]">{formatValue(row[feature])}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-[10px] text-[15px] text-black">
            <span>Réponse du programme :</span>
            <DietBadge diet={prediction} />
            <span className="ml-[12px]">Vrai régime :</span>
            <DietBadge diet={realDiet} />
            <span className="ml-[6px]"><Verdict isCorrect={prediction === realDiet} long /></span>
          </div>
        </section>
        {treeNodes ? (
          <ModelTreeView
            nodes={treeNodes}
            highlightedIds={highlightedIds}
            dinosaursByLeaf={dinosaursByLeaf}
            showsCounts={false}
            focus={{ name: String(row.nom ?? ""), row }}
          />
        ) : (
          <HiddenModelCard prediction={prediction} />
        )}
      </div>

      <aside className={`${PANEL_CLASS_NAME} w-[360px] shrink-0`}>
        <p className="text-[16px] font-semibold text-black">Réponses du programme</p>
        <div className="min-h-0 flex-1 overflow-auto">
          <TestResultsTable rows={seenRows} showsMarks={false} />
        </div>
        <Button
          className="min-h-[40px] rounded-[22px] bg-[#006fee] px-[18px] text-[15px] font-medium text-white"
          onPress={() => (isLastRow ? onComplete() : setIndex((current) => current + 1))}
        >
          {isLastRow ? "Calculer le score du programme" : "Dinosaure suivant"}
        </Button>
      </aside>
    </div>
  );
}
