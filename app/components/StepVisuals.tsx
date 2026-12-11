import Image from "next/image";
import { type ReactNode } from "react";
import { DietTag } from "@/app/components/DietTag";
import { DIET_COLORS } from "@/app/lib/uiStyle";

// Drawn in the page instead of the old PNG hints (public/Hints), so the words
// ("programme"), the colours and the tone match the rest of the adult version.

export const STEP_NAMES = [
  "Étiquetage des données",
  "Préparation des données",
  "Entraînement du programme",
  "Évaluation du programme",
] as const;

export type StepNumber = 1 | 2 | 3 | 4;

// The four steps of the activity, the current one outlined.
export function StepStrip({ current }: { current?: StepNumber }) {
  return (
    <ol className="grid w-full grid-cols-4 gap-[8px]" aria-label="Étapes de l'activité">
      {STEP_NAMES.map((name, index) => {
        const number = index + 1;
        const isCurrent = number === current;
        const isDone = current !== undefined && number < current;

        return (
          <li
            key={name}
            aria-current={isCurrent ? "step" : undefined}
            className={`flex items-center gap-[10px] rounded-[10px] border px-[12px] py-[10px] text-[14px] leading-[1.3] ${
              isCurrent
                ? "border-[#18181b] bg-white font-semibold text-[#18181b]"
                : "border-[#dedee0] bg-[#f5f5f5] text-[#71717a]"
            }`}
          >
            <span
              className={`flex size-[24px] shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                isCurrent ? "bg-[#18181b] text-white" : "bg-[#e4e4e7] text-[#52525b]"
              }`}
            >
              {isDone ? "✓" : number}
            </span>
            {name}
          </li>
        );
      })}
    </ol>
  );
}

function Arrow() {
  return (
    <svg aria-hidden="true" className="h-[16px] w-[32px] shrink-0 text-[#71717a]" fill="none" viewBox="0 0 32 16">
      <path d="M1 8h28M22 2l7 6-7 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function ProgramBox({ caption }: { caption?: string }) {
  return (
    <div className="flex shrink-0 flex-col items-center gap-[6px]">
      {caption && <span className="text-[12px] font-semibold uppercase tracking-wide text-[#52525b]">{caption}</span>}
      <div className="flex h-[64px] w-[120px] items-center justify-center rounded-[10px] bg-[#18181b] text-[16px] font-semibold text-white">
        Programme
      </div>
    </div>
  );
}

function DinoDrawing({ name, caption }: { name: string; caption: ReactNode }) {
  return (
    <figure className="flex shrink-0 flex-col items-center gap-[6px]">
      <Image alt="" className="h-[56px] w-[104px] object-contain" height={56} src={`/dinos/${name}.png`} width={104} />
      <figcaption className="text-center text-[13px] leading-[1.3] text-[#52525b]">{caption}</figcaption>
    </figure>
  );
}

function DiagramFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-[10px] rounded-[14px] border border-[#e4e4e7] bg-[#fafafa] px-[14px] py-[16px]">
      {children}
    </div>
  );
}

// Data labelling: each sheet ends up in one of the two groups.
export function ClassifyDiagram() {
  return (
    <DiagramFrame>
      <DinoDrawing name="Stegosaurus" caption="Une fiche de dinosaure" />
      <Arrow />
      <div className="flex flex-col items-center gap-[8px]">
        <span className="text-[13px] text-[#52525b]">Son régime alimentaire :</span>
        <div className="flex items-center gap-[8px]">
          <DietTag diet="herbivore" />
          <span className="text-[13px] text-[#71717a]">ou</span>
          <DietTag diet="carnivore" />
        </div>
      </div>
    </DiagramFrame>
  );
}

// Training: the prepared data goes into the program.
export function TrainingDiagram() {
  return (
    <DiagramFrame>
      <DinoDrawing name="Stegosaurus" caption={<>Données d&apos;entraînement<br />(10 dinosaures)</>} />
      <Arrow />
      <ProgramBox caption="Entraînement" />
      <Arrow />
      <div className="flex flex-col items-center gap-[6px]">
        <DietTag diet="herbivore" />
        <DietTag diet="carnivore" />
      </div>
    </DiagramFrame>
  );
}

// Evaluation: the program answers for new dinosaurs, and its answers are
// compared with the real diet to give the program's score.
export function EvaluationDiagram() {
  return (
    <DiagramFrame>
      <DinoDrawing name="Utahraptor" caption={<>Un nouveau dinosaure<br />(pas dans l&apos;entraînement)</>} />
      <Arrow />
      <ProgramBox />
      <Arrow />
      <p className="w-[120px] text-center text-[13px] leading-[1.35] text-[#52525b]">
        Sa réponse, comparée au vrai régime
      </p>
      <Arrow />
      <div className="flex flex-col items-center gap-[2px] rounded-[10px] border border-[#dedee0] bg-white px-[12px] py-[8px] text-center">
        <span className="text-[12px] text-[#52525b]">Score du programme</span>
        <span className="text-[15px] font-semibold text-[#18181b]">? bonnes réponses sur 10</span>
      </div>
    </DiagramFrame>
  );
}

// Carnivores as violet circles, herbivores as ochre squares. Also used on the
// Gini page for the two groups each possible question makes ("sm").
export type Shape = "c" | "h";

export function ShapeRow({
  shapes,
  size = "md",
  className = "justify-center px-[8px] py-[8px]",
}: {
  shapes: Shape[];
  size?: "md" | "sm";
  className?: string;
}) {
  const shapeSize = size === "sm" ? "size-[12px]" : "size-[16px]";

  return (
    <div className={`flex flex-wrap ${size === "sm" ? "gap-[4px]" : "gap-[6px]"} ${className}`}>
      {shapes.map((shape, index) =>
        shape === "c" ? (
          <span key={index} className={`${shapeSize} rounded-full`} style={{ backgroundColor: DIET_COLORS.carnivore.solid }} />
        ) : (
          <span key={index} className={`${shapeSize} rounded-[3px]`} style={{ backgroundColor: DIET_COLORS.herbivore.solid }} />
        ),
      )}
    </div>
  );
}

const GINI_EXAMPLES: { title: string; top: Shape[]; bottom: Shape[]; gini: string }[] = [
  { title: "Groupes séparés", top: ["c", "c", "c", "c", "c", "c"], bottom: ["h", "h", "h", "h", "h", "h"], gini: "Gini = 0" },
  { title: "Presque séparés", top: ["c", "h", "c", "c", "c", "c"], bottom: ["h", "c", "h", "h", "h", "h"], gini: "Gini bas" },
  { title: "Mélangés", top: ["h", "h", "h", "c", "c", "c"], bottom: ["c", "c", "c", "h", "h", "h"], gini: "Gini haut" },
];

// Gini impurity: the more mixed the two groups after a question, the higher.
export function GiniDiagram() {
  return (
    <div className="flex w-full flex-col gap-[10px]">
      <div className="grid w-full grid-cols-3 gap-[12px]">
        {GINI_EXAMPLES.map((example) => (
          <figure key={example.title} className="flex flex-col items-center gap-[6px]">
            <figcaption className="text-[13px] font-semibold text-[#18181b]">{example.title}</figcaption>
            <div className="w-full divide-y divide-[#a1a1aa] rounded-[8px] border border-[#a1a1aa] bg-white">
              <ShapeRow shapes={example.top} />
              <ShapeRow shapes={example.bottom} />
            </div>
            <span className="text-[13px] font-semibold text-[#3f3f46]">{example.gini}</span>
          </figure>
        ))}
      </div>
      <p className="flex flex-wrap items-center justify-center gap-[14px] text-[12px] text-[#52525b]">
        <span className="flex items-center gap-[6px]">
          <span className="size-[12px] rounded-full" style={{ backgroundColor: DIET_COLORS.carnivore.solid }} /> carnivore
        </span>
        <span className="flex items-center gap-[6px]">
          <span className="size-[12px] rounded-[2px]" style={{ backgroundColor: DIET_COLORS.herbivore.solid }} /> herbivore
        </span>
        <span>Chaque ligne : un groupe après la question.</span>
      </p>
    </div>
  );
}
