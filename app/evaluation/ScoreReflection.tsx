"use client";

import { type ReactNode } from "react";
import { MentorStage } from "@/app/components/MentorStage";
import { RIGHT_COLOR, WRONG_COLOR } from "@/app/lib/uiStyle";
import { type TestRow } from "./TestCardWalkthrough";

// C4 to C7 evaluation, part 3: Prof. Morel comes back to the question of the
// opening (« Pourrait-il nous aider ? », GuidedRun1.tsx), now with the score. The board only restates facts they have already seen and what an
// evaluation is for. It does not say why the program is wrong or whether the
// score is good: that is the question (and sheet 3 comes next). Answered
// aloud: the session is recorded, nothing is typed.
const QUESTIONS = [
  "Votre calcul est juste ! J'aimerais maintenant votre avis. Discutez-en ensemble, à voix haute :",
  "• Alors, ce programme peut-il aider mon équipe ? Pourquoi ?",
  "• Comment pourrait-on l'améliorer ?",
  "Il n'y a pas de bonne ou de mauvaise réponse.",
].join("\n");

export function ScoreReflection({
  title,
  rows,
  correct,
  accuracy,
  actions,
}: {
  title: string;
  rows: TestRow[];
  correct: number;
  accuracy: number;
  actions: ReactNode;
}) {
  return (
    <MentorStage
      actions={actions}
      board={<ScoreBoard accuracy={accuracy} correct={correct} rows={rows} />}
      mood="think"
      text={QUESTIONS}
      title={title}
    />
  );
}

function ScoreBoard({ rows, correct, accuracy }: { rows: TestRow[]; correct: number; accuracy: number }) {
  return (
    <div className="flex flex-col gap-[clamp(10px,2dvh,20px)] text-[17px] leading-[1.45] text-[#2b1d14]">
      <p className="flex flex-wrap items-baseline gap-x-[14px]">
        <strong className="text-[clamp(34px,3.2vw,46px)] font-extrabold leading-none">
          {accuracy.toLocaleString("fr-FR")}&nbsp;%
        </strong>
        <span className="text-[19px] font-semibold">
          {correct} bonnes réponses sur {rows.length}
        </span>
        <span>Le programme s&apos;est trompé {rows.length - correct} fois.</span>
      </p>
      <ul aria-label="Réponses du programme" className="flex flex-wrap gap-[8px]">
        {rows.map((row) => {
          const isCorrect = row["régime_alimentaire_prédit"] === row["régime_alimentaire"];
          const color = isCorrect ? RIGHT_COLOR : WRONG_COLOR;

          return (
            <li
              key={String(row.nom)}
              className="whitespace-nowrap rounded-[10px] px-[10px] py-[4px] text-[13px] font-medium"
              style={{ backgroundColor: color.tint }}
            >
              <span
                aria-label={isCorrect ? "juste :" : "faux :"}
                className="mr-[4px] font-bold"
                role="img"
                style={{ color: color.text }}
              >
                {isCorrect ? "✓" : "✗"}
              </span>
              {String(row.nom)}
            </li>
          );
        })}
      </ul>
      <p>
        <strong className="mr-[4px]">À quoi sert l&apos;évaluation ?</strong>
        Elle montre comment le programme répond pour des dinosaures qu&apos;il n&apos;a jamais vus, et pas seulement pour
        ceux de son entraînement.
      </p>
    </div>
  );
}
