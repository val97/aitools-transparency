"use client";

import { useEffect, useState } from "react";
import { DietTag } from "@/app/components/DietTag";
import { MentorStage } from "@/app/components/MentorStage";
import { ink } from "@/app/components/sceneStyle";
import { logAction, type Run1Card } from "@/app/lib/experimentCollection";

// C4 to C7, after the closed program: how the group imagines it works, before
// they see anything of it. Prof. Morel asks, they answer aloud (the session is
// recorded). The board keeps what they have just seen: the program's answers.
//
// One question at a time, from the most open to the most specific, so a later
// one cannot suggest an answer to an earlier one. The words avoid data, learn,
// train, model, rule and AI: those should come from the participants.
const QUESTIONS = [
  "J'aimerais savoir comment vous imaginez ce programme. Répondez à voix haute : il n'y a pas de mauvaise réponse.\nÀ votre avis, comment choisit-il sa réponse ?",
  "Et à votre avis, comment ce programme a-t-il été fabriqué ?",
  "Est-ce qu'il peut se tromper ? Pourquoi ?",
];

export function MentalModelQuestions({ cards, onDone }: { cards: Run1Card[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const isLast = index === QUESTIONS.length - 1;

  // To find each answer in the recording: its time runs until the next entry.
  useEffect(() => {
    logAction(`run1_question:${index + 1}`, { skipRepeat: true });
  }, [index]);

  return (
    <MentorStage
      actions={
        <button
          className={`${ink.button} ${ink.focus}`}
          onClick={() => (isLast ? onDone() : setIndex(index + 1))}
          type="button"
        >
          {isLast ? "Continuer" : "Question suivante"}
        </button>
      }
      board={<AnswersBoard cards={cards} />}
      mood="think"
      text={QUESTIONS[index]}
      title="Comment imaginez-vous ce programme ?"
    />
  );
}

function AnswersBoard({ cards }: { cards: Run1Card[] }) {
  return (
    <section className="flex flex-col gap-[clamp(10px,2dvh,20px)] text-[#2b1d14]">
      <h2 className="text-[clamp(17px,1.4vw,22px)] font-semibold">Le programme a répondu :</h2>
      <ul className="grid grid-cols-3 gap-[clamp(10px,1.2vw,18px)]">
        {cards.map((card) => (
          <li
            className="flex min-h-[clamp(76px,12dvh,124px)] flex-col items-center justify-center gap-[8px] rounded-[18px] border-[3px] border-[#2b1d14] bg-white px-[10px] text-[clamp(17px,1.4vw,24px)] font-semibold"
            key={card.nom}
          >
            {card.nom}
            <DietTag diet={card.programAnswer} />
          </li>
        ))}
      </ul>
    </section>
  );
}
