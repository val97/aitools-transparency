"use client";

import Image from "next/image";
import { useState } from "react";
import { GoGear } from "react-icons/go";
import { DietTag } from "@/app/components/DietTag";
import { logAction } from "@/app/lib/experimentCollection";
import { dinoPictureSrc } from "@/app/lib/dinoPictures";
import { DinoPicker, displayFeatureValue, type FeatureGuess, splitFeatureName, StepLabel } from "./ModelReveal";
import { type PredictionTableRow } from "./tableRows";

// C4 and C7, page 2 of 2 of the model phase: the match for C5/C6's tree page,
// with the program still closed. Same layout and clicks (their guess on the
// left, the training dinosaurs on the right), but the middle shows a dinosaur
// going through the closed program instead of the tree: nothing they could
// not already read in the table of answers.

const PANEL_SHADOW = "shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]";

// Their own guess, without saying whether it is right (that would open the program).
function GuessSummary({ features, guess }: { features: string[]; guess: FeatureGuess }) {
  return (
    <aside className={`flex w-[290px] shrink-0 flex-col gap-[10px] overflow-auto rounded-[20px] bg-white p-[16px] ${PANEL_SHADOW}`}>
      <StepLabel number={1}>Votre estimation</StepLabel>
      <table className="w-full border-collapse text-left text-[13px] text-[#18181b]">
        <thead>
          <tr className="text-[#52525b]">
            <th className="px-[6px] py-[4px] font-medium">caractéristique</th>
            <th className="px-[6px] py-[4px] text-center font-medium">vous</th>
          </tr>
        </thead>
        <tbody>
          {features.map((feature) => (
            <tr key={feature} className="border-b border-[#f0f0f0]">
              <td className="px-[6px] py-[3px] font-medium">{feature}</td>
              <td className="px-[6px] py-[3px] text-center">{guess.features.includes(feature) ? "cochée" : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-col gap-[4px] rounded-[16px] bg-[#f5f5f5] p-[10px] text-[13px]">
        <p className="font-semibold text-[#18181b]">★ La plus importante selon vous</p>
        <p className="text-[#18181b]">{guess.mostImportant || "—"}</p>
      </div>
    </aside>
  );
}

function DownArrow() {
  return (
    <svg aria-hidden="true" className="h-[28px] w-[16px] shrink-0 text-[#71717a]" fill="none" viewBox="0 0 16 28">
      <path d="M8 1v24M2 19l6 7 6-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

// The selected dinosaur, the closed program and its answer, top to bottom.
function ClosedProgramView({ row, features }: { row: PredictionTableRow; features: string[] }) {
  const name = String(row.nom ?? "");
  const picture = dinoPictureSrc(name);
  const answer = String(row.régime_alimentaire_prédit ?? "");

  return (
    <section
      aria-label="Le programme fermé"
      className="flex min-w-0 flex-1 flex-col items-center justify-center gap-[10px] rounded-[20px] bg-white/70 p-[16px]"
    >
      <div className={`flex flex-col items-center gap-[6px] rounded-[20px] bg-white px-[24px] py-[14px] ${PANEL_SHADOW}`}>
        {picture ? <Image alt="" className="h-[64px] w-[120px] object-contain" height={64} src={picture} width={120} /> : null}
        <p className="text-[20px] font-bold text-[#18181b]">{name}</p>
        <dl className="flex flex-wrap justify-center gap-x-[16px] gap-y-[2px] text-[14px]">
          {features.map((feature) => (
            <div key={feature} className="flex gap-[6px]">
              <dt className="text-[#52525b]">{splitFeatureName(feature).name} :</dt>
              <dd className="font-semibold text-[#18181b]">{displayFeatureValue(feature, row[feature])}</dd>
            </div>
          ))}
        </dl>
      </div>
      <DownArrow />
      <article className={`relative flex h-[150px] w-[260px] flex-col items-center justify-center rounded-[20px] bg-white ${PANEL_SHADOW}`}>
        <GoGear aria-hidden="true" className="absolute left-[10px] top-[10px] size-[20px]" />
        <GoGear aria-hidden="true" className="absolute right-[10px] top-[10px] size-[20px]" />
        <GoGear aria-hidden="true" className="absolute bottom-[10px] left-[10px] size-[20px]" />
        <GoGear aria-hidden="true" className="absolute bottom-[10px] right-[10px] size-[20px]" />
        <h2 className="text-[24px] font-bold text-black">Programme</h2>
      </article>
      <DownArrow />
      <p className="flex items-center gap-[8px] text-[16px] text-[#18181b]">
        Le programme répond : <DietTag diet={answer} />
      </p>
    </section>
  );
}

export function ClosedProgramAnswers({
  rows,
  features,
  studentGuess,
  onOtherDinoPicked,
}: {
  rows: PredictionTableRow[];
  features: string[];
  studentGuess: FeatureGuess;
  // Called once a dinosaur other than the first one is picked ("Suite" waits for it).
  onOtherDinoPicked: () => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hasPickedDino, setHasPickedDino] = useState(false);
  const selectedRow = rows[selectedIndex];

  // Logged like the tree page's "tree_dino:" clicks, so both can be compared.
  const pickDino = (index: number) => {
    if (index !== selectedIndex) {
      setHasPickedDino(true);
      onOtherDinoPicked();
      logAction(`answers_dino:${String(rows[index]?.nom ?? "")}`);
    }

    setSelectedIndex(index);
  };

  return (
    <div className="flex min-h-0 w-full flex-1 gap-[20px]">
      <GuessSummary features={features} guess={studentGuess} />
      {selectedRow ? <ClosedProgramView row={selectedRow} features={features} /> : <div className="flex-1" />}
      <DinoPicker
        rows={rows}
        features={features}
        selectedIndex={selectedIndex}
        prediction={selectedRow ? String(selectedRow.régime_alimentaire_prédit ?? "") : undefined}
        showsHint={!hasPickedDino}
        onPick={pickDino}
        label="Cliquez sur un dinosaure : il passe dans le programme."
      />
    </div>
  );
}
