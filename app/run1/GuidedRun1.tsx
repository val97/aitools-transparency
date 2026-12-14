"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import { DietTag } from "@/app/components/DietTag";
import { MentorScene, type SceneLine } from "@/app/components/MentorScene";
import { markGuidanceSeen } from "@/app/components/StepBridge";
import { SheetIntoProgram } from "@/app/components/InstructionBoards";
import { StudyFrame } from "@/app/components/StudyFrame";
import { logAction, type Run1Card } from "@/app/lib/experimentCollection";
import { CLICKABLE_CARD_CLASS, PRIMARY_BUTTON_CLASS, SELECTED_CARD_CLASS } from "@/app/lib/uiStyle";
import { ClosedProgramRun, useProgramRun } from "@/app/modelling/ClosedProgramRun";

// Run 1 in C4 to C7: an example. Another team already has such a program; after
// the questions, Prof. Morel's team wants one too, and the group follows how it
// is made. It is drawn like the closed program of the evaluation (and answers
// like it: same tree), so the group sees that it is the same kind of program.
// A sheet with only the dinosaur's name goes in. Left out, to keep the answers
// to the questions right after clean:
// - the 4 features, which would say what the program uses;
// - a picture of the dinosaur, which would suggest that it recognises images;
// - the real diet, so nothing says whether the program is right;
// - how the answer is made, and the steps still to come.

// Decoration only: no names, no answers.
const WAITING_PICTURES = [
  "Apatosaurus",
  "Utahraptor",
  "Styracosaurus",
  "Gallimimus",
  "Spinosaurus",
  "Brachiosaurus",
  "Tyrannosaurus",
  "Plateosaurus",
  "Stegosaurus",
  "Megalosaurus",
];

// Prof. Morel opens the session: the dig, the question the team asks, why
// they need help with it, and only then another team's closed program. Nothing
// hints at how it is made or what it receives (no sheets, labels, features or
// steps), nor that the group will make one: Prof. Morel asks the group for
// their own ideas about that right after.
type OpeningBoardStage = "need" | "program";

const OPENING: (SceneLine & { board?: OpeningBoardStage; boardTitle?: string })[] = [
  {
    mood: "happy",
    text: "Bonjour ! Je suis Prof. Morel. Avec mon équipe d'archéologues, je cherche des fossiles de dinosaures.",
    action: "Bonjour",
  },
  // The question, and why the team wants a program. It does not say whether it works well.
  {
    mood: "think",
    text: "Pour chaque dinosaure, nous voulons savoir s'il mangeait de la viande ou des plantes. Mais nous avons des centaines de fossiles, et mon équipe n'y arrive plus !",
    board: "need",
    boardTitle: "Que mangeaient ces dinosaures ?",
  },
  {
    mood: "point",
    text: "Une autre équipe utilise un programme : il reçoit la fiche d'un dinosaure et répond carnivore ou herbivore. Voici un exemple avec 3 dinosaures.",
    board: "program",
    boardTitle: "Un programme informatique classe des dinosaures",
  },
];

export function GuidedOpening({ topBar, onNext }: { topBar: ReactNode; onNext: () => void }) {
  return (
    <MentorScene
      finishLabel="Voir les réponses"
      lines={OPENING}
      onFinish={onNext}
      renderScreen={(lineIndex) => {
        const { board, boardTitle } = OPENING[lineIndex];

        return board && boardTitle ? { title: boardTitle, content: <OpeningBoard stage={board} /> } : null;
      }}
      screenName="run1_intro"
      // The start page logs this screen itself.
      timedLines={0}
      title="Bienvenue sur le chantier de fouilles !"
      topBar={topBar}
    />
  );
}

function OpeningBoard({ stage }: { stage: OpeningBoardStage }) {
  const reduceMotion = useReducedMotion();
  const appear = {
    animate: { opacity: 1, y: 0 },
    initial: reduceMotion ? (false as const) : { opacity: 0, y: 12 },
    transition: { duration: 0.4 },
  };

  if (stage === "program") {
    return (
      <motion.div key="program" {...appear} className="w-full">
        <SheetIntoProgram />
      </motion.div>
    );
  }

  return (
    <motion.ul
      key="need"
      {...appear}
      aria-hidden="true"
      className="grid w-full max-w-[860px] grid-cols-5 gap-x-[14px] gap-y-[18px]"
    >
      {WAITING_PICTURES.map((name) => (
        <li
          className="relative grid h-[104px] place-items-center rounded-[16px] border-[3px] border-[#2b1d14] bg-white px-[8px]"
          key={name}
        >
          <Image
            alt=""
            className="h-[76px] w-auto max-w-full object-contain"
            height={76}
            src={`/dinos/${name}.png`}
            width={130}
          />
          <span className="absolute -right-[8px] -top-[12px] grid size-[30px] place-items-center rounded-full bg-[#f0b35a] font-[family-name:var(--font-display)] text-[18px] font-extrabold text-[#2b1d14]">
            ?
          </span>
        </li>
      ))}
    </motion.ul>
  );
}

// After the questions: what comes next and how long it takes. The
// steps are not named here; each one is presented when the group reaches it. The
// same words in C4 to C7: some parts stay closed (all but C6), without saying
// which, until the reveal at the very end (HiddenPartsReveal).
export function GuidedPresentation({
  minutes,
  topBar,
  onNext,
}: {
  minutes: number;
  topBar: ReactNode;
  onNext: () => void;
}) {
  const lines: SceneLine[] = [
    {
      mood: "happy",
      text: `Merci ! Nous aussi, nous voulons un programme comme celui-là. Vous allez suivre les 4 étapes de sa création, en ${minutes} minutes environ. Certaines parties resteront peut-être fermées.`,
    },
  ];

  return (
    <MentorScene
      finishLabel="Voir la première étape"
      lines={lines}
      onFinish={() => {
        markGuidanceSeen("greeting");
        onNext();
      }}
      screenName="mission"
      timedLines={0}
      title="Un programme pour nos fossiles"
      topBar={topBar}
    />
  );
}

// How long an answer stays before the next dinosaur comes by itself.
const ANSWER_READING_MS = 1300;

export function GuidedCardWalkthrough({ cards, onComplete }: { cards: Run1Card[]; onComplete: () => void }) {
  const [index, setIndex] = useState(0);
  const [seenCount, setSeenCount] = useState(1);
  const card = cards[index];
  const name = card?.nom ?? "";
  const isRunning = useProgramRun(name);

  const isFinished = seenCount === cards.length && !isRunning;

  // The dinosaurs follow each other by themselves; then the group goes on.
  useEffect(() => {
    if (isRunning || seenCount >= cards.length) {
      return;
    }

    const timer = window.setTimeout(() => {
      setIndex(seenCount);
      setSeenCount(seenCount + 1);
    }, ANSWER_READING_MS);

    return () => window.clearTimeout(timer);
  }, [cards.length, isRunning, seenCount]);

  // One entry per card shown: its time runs until the next entry.
  useEffect(() => {
    if (name) {
      logAction(`run1_card:${name}`, { skipRepeat: true });
    }
  }, [name]);

  if (!card) {
    return null;
  }

  return (
    <StudyFrame
      text="Le programme reçoit la fiche d'un dinosaure, puis donne sa réponse."
      title={`Que répond le programme pour ces ${cards.length} dinosaures ?`}
    >
      <div className="flex min-h-0 w-full flex-1 flex-col gap-[clamp(14px,2.5dvh,24px)]" data-run1-card={name}>
        <div className="flex min-h-0 flex-1 items-center">
          <ClosedProgramRun
            answer={card.programAnswer}
            isRunning={isRunning}
            row={card}
            runningLabel="Réponse en cours…"
          />
        </div>

        {/* Every answer so far, side by side: the group can compare them. */}
        <ol aria-label="Réponses du programme" className="grid shrink-0 grid-cols-3 gap-[12px]">
          {cards.map((shown, cardIndex) => {
            const isCurrent = cardIndex === index;
            const isSeen = cardIndex < seenCount;
            const hasAnswer = isSeen && !(isCurrent && isRunning);

            return (
              <li key={shown.nom}>
                <button
                  aria-pressed={isCurrent}
                  className={`flex h-[clamp(84px,14dvh,112px)] w-full flex-col items-center justify-center gap-[8px] rounded-[16px] text-[clamp(14px,1.15vw,17px)] font-semibold ${
                    isCurrent
                      ? SELECTED_CARD_CLASS
                      : isSeen
                        ? `bg-white ${CLICKABLE_CARD_CLASS}`
                        : "cursor-default border-2 border-dashed border-[#d9cfbd] text-[#75695c]"
                  }`}
                  disabled={!isSeen}
                  onClick={() => setIndex(cardIndex)}
                  type="button"
                >
                  {shown.nom}
                  {hasAnswer ? (
                    <DietTag diet={shown.programAnswer} />
                  ) : (
                    <span aria-hidden="true" className="grid h-[28px] place-items-center text-[18px]">
                      {isSeen ? "…" : "?"}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="flex shrink-0 items-center justify-between">
          <p className="text-[16px] text-[#52525b]">
            Dinosaure {seenCount} sur {cards.length}
          </p>
          <button className={PRIMARY_BUTTON_CLASS} disabled={!isFinished} onClick={onComplete} type="button">
            Continuer
          </button>
        </div>
      </div>
    </StudyFrame>
  );
}
