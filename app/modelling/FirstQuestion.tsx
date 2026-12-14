"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { type Shape } from "@/app/components/StepVisuals";
import { logAction } from "@/app/lib/experimentCollection";
import { CLICKABLE_CARD_CLASS, DIET_COLORS, SELECTED_CARD_CLASS, STATIC_CARD_CLASS } from "@/app/lib/uiStyle";
import { displayQuestion, formatGini, groupShapes } from "./ModelReveal";
import { type WhiteBoxGiniResult, type WhiteBoxTreeNode } from "./trainingState";

// C5 and C6, page 2 of the model phase, before the tree: the group has the
// program's problem (which question to ask first?) and judges the mix of the
// groups by eye. Then the same mix comes back as a number, and its name, Gini,
// comes last. The page says why there is a number, but not that the lowest one
// wins (see the README).

// « Pas bipède ? » answered yes is hard to read: ask « Bipède ? » instead, with
// the two groups swapped. Same question, same Gini.
function withoutNegation(split: WhiteBoxGiniResult): WhiteBoxGiniResult {
  return String(split.value).toLowerCase() === "false"
    ? { ...split, value: true, yes: split.no, no: split.yes }
    : split;
}

// One mark per dinosaur, in one line and as large as the box allows. `slots` is
// the largest group on the page, so every box has marks of the same size.
function GroupMarks({ shapes, slots }: { shapes: Shape[]; slots: number }) {
  return (
    <span className="@container block w-full">
      <span className="flex gap-[6px]">
        {shapes.map((shape, index) => (
          <span
            className={`aspect-square shrink-0 ${shape === "c" ? "rounded-full" : "rounded-[4px]"}`}
            key={index}
            style={{
              backgroundColor: DIET_COLORS[shape === "c" ? "carnivore" : "herbivore"].solid,
              width: `min(30px, calc((100cqw - ${(slots - 1) * 6}px) / ${slots}))`,
            }}
          />
        ))}
      </span>
    </span>
  );
}

function Legend() {
  return (
    <p className="flex items-center justify-center gap-[18px] text-[16px] text-[#3f3f46]">
      <span className="flex items-center gap-[7px]">
        <span className="size-[14px] rounded-full" style={{ backgroundColor: DIET_COLORS.carnivore.solid }} /> carnivore
      </span>
      <span className="flex items-center gap-[7px]">
        <span className="size-[14px] rounded-[3px]" style={{ backgroundColor: DIET_COLORS.herbivore.solid }} />{" "}
        herbivore
      </span>
    </p>
  );
}

export function FirstQuestion({
  root,
  features,
  choice,
  onChoose,
  back,
  next,
}: {
  root: WhiteBoxTreeNode;
  features: string[];
  // The feature of the question the group picked.
  choice: string | null;
  onChoose: (feature: string) => void;
  back: ReactNode;
  next: ReactNode;
}) {
  const candidates = [...(root.candidateSplits ?? (root.selectedSplit ? [root.selectedSplit] : []))]
    .sort((first, second) => features.indexOf(first.feature) - features.indexOf(second.feature))
    .map(withoutNegation);
  const hasChosen = choice !== null;
  const slots = Math.max(
    1,
    ...candidates.flatMap((split) => [groupShapes(split.yes).length, groupShapes(split.no).length]),
  );

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col justify-between gap-[clamp(8px,1.6dvh,18px)]">
      <Legend />
      <ul className="grid min-h-0 flex-1 grid-cols-2 gap-[clamp(10px,1.6dvh,18px)]">
        {candidates.map((split) => {
          const isProgramChoice = hasChosen && split.feature === root.selectedSplit?.feature;
          const isOwnChoice = split.feature === choice;

          return (
            <li key={split.feature} className="min-h-0">
              <button
                aria-pressed={isOwnChoice}
                className={`flex h-full w-full flex-col justify-center gap-[clamp(6px,1.2dvh,14px)] rounded-[18px] px-[20px] py-[10px] text-left ${
                  !hasChosen
                    ? `bg-white ${CLICKABLE_CARD_CLASS}`
                    : isProgramChoice
                      ? SELECTED_CARD_CLASS
                      : `bg-white ${STATIC_CARD_CLASS}`
                }`}
                disabled={hasChosen}
                onClick={() => {
                  logAction(`first_question:${split.feature}`);
                  onChoose(split.feature);
                }}
                type="button"
              >
                <span className="flex min-h-[30px] w-full items-center justify-between gap-[10px]">
                  <span className="text-[clamp(18px,1.6vw,24px)] font-bold">{displayQuestion(split)}</span>
                  {hasChosen && (
                    <motion.span
                      animate={{ opacity: 1, scale: 1 }}
                      className="shrink-0 text-[16px] text-[#52525b]"
                      initial={{ opacity: 0, scale: 0.8 }}
                    >
                      mélange <strong className="text-[20px] text-[#18181b]">{formatGini(split.gini)}</strong>
                    </motion.span>
                  )}
                </span>
                <span className="grid w-full grid-cols-2 gap-[12px]">
                  {(["yes", "no"] as const).map((branch) => (
                    <span
                      className="flex flex-col gap-[6px] rounded-[10px] bg-[#f6f1e7] px-[12px] py-[clamp(6px,1.2dvh,12px)]"
                      key={branch}
                    >
                      <span className="text-[15px] font-semibold text-[#52525b]">
                        {branch === "yes" ? "OUI" : "NON"}
                      </span>
                      <GroupMarks shapes={groupShapes(split[branch])} slots={slots} />
                    </span>
                  ))}
                </span>
                {/* The line keeps its height, so the cards do not jump. */}
                <span className="flex min-h-[22px] gap-[14px] text-[15px] font-semibold">
                  {isProgramChoice && <span className="text-[#0059c9]">Choix du programme</span>}
                  {hasChosen && isOwnChoice && <span className="text-[#3f3f46]">Votre choix</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex min-h-[64px] shrink-0 items-center justify-between gap-[20px]">
        {back}
        {hasChosen && (
          <p aria-live="polite" className="text-pretty text-center text-[16px] leading-[1.45] text-[#18181b]">
            Vous avez jugé le mélange à l&apos;œil. Le programme, lui, le calcule (0 = aucun mélange).
            <br />
            Ce calcul s&apos;appelle <strong>l&apos;impureté de Gini</strong>.
          </p>
        )}
        {next}
      </div>
    </div>
  );
}
