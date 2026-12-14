"use client";

import { AnimatePresence, motion } from "framer-motion";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { GoGear } from "react-icons/go";
import { SheetPause } from "@/app/components/SheetPause";
import { StudyPanel } from "@/app/components/StudyFrame";
import { DietBadge } from "@/app/evaluation/TestCardWalkthrough";
import {
  logAction,
  logScreen,
  markRun1Start,
  saveRun1End,
  type Run1Card,
} from "@/app/lib/experimentCollection";
import { ARCHAEOLOGIST_DIETS, PREPARED_FEATURES } from "@/app/lib/fixedData";
import { MODEL_CONFIG } from "@/app/modelling/modelConfig";
import { loadCsvTable, type Run1DataFile, type TrainingTableRow } from "@/app/modelling/tableRows";
import { buildGreedyGiniTree, predictRowWithWhiteBoxTree } from "@/app/modelling/whiteBoxTree";
import { GuidedCardWalkthrough, GuidedOpening } from "./GuidedRun1";
import { MentalModelQuestions } from "./MentalModelQuestions";
import { RunCard } from "./RunCard";

// Run 1: a short black-box warm-up, with the same program in every condition
// (C4 to C7 see 3 of the 6 dinosaurs, told as another team's program and in the
// activity's own look, GuidedRun1.tsx), before the
// activity itself (Run 2), on each group's computer. Students
// only see what the program answers, which gives a baseline of what they think
// it does before any transparency (they write it on the paper sheet). The
// program is the C4-C7 activity's model, built exactly as the modelling page
// builds it (same data, archaeologists' labels and prepared features); nothing
// of the data, the tree or the accuracy is shown.
//
// The dinosaurs shown are the rows of public/data/run1/df_test.csv (same
// format as public/data/), in file order: edit that file to change them. Each
// is shown as its card: public/data/run1/cards/<nom>.png, else the activity's
// own sheet in public/dino_sheets/, else a plain card.
// Screens avoid the words learn, train, data, model, tree, rule, accuracy, AI.

const CARDS_FILE: Run1DataFile = "run1/df_test.csv";
const LABEL_COLUMN = "régime_alimentaire";
const CARD_COUNT = 6;
// C4 to C7: the first 3 only, an example with both answers.
const GUIDED_CARD_COUNT = 3;

// "sheet": the pause for the mid paper sheet, before the activity starts.
// "discussion" (C4 to C7): the same questions asked aloud by Prof. Morel.
type Stage = "intro" | "cards" | "sheet" | "discussion" | "transition";
type ShownCard = Run1Card & { row: TrainingTableRow };
type Run1Program = { features: string[]; cards: ShownCard[] };

const PRIMARY_BUTTON_CLASS_NAME =
  "rounded-full bg-[#006fee] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#0059c9] disabled:cursor-not-allowed disabled:bg-zinc-300";

async function runProgram(cardCount: number): Promise<Run1Program> {
  const features = PREPARED_FEATURES;
  const [cardsTable, nodes] = await Promise.all([
    loadCsvTable(CARDS_FILE),
    buildGreedyGiniTree({ features, labels: ARCHAEOLOGIST_DIETS, dataFile: MODEL_CONFIG.data }),
  ]);
  const cards = cardsTable.rows.slice(0, cardCount).map<ShownCard>((row) => ({
    nom: row.nom,
    programAnswer: predictRowWithWhiteBoxTree(row, nodes),
    correctGroup: row[LABEL_COLUMN],
    row,
  }));

  return { features, cards };
}

// The program's answer, stamped on the card like the labels in the activity.
function ProgramStamp({ diet }: { diet: string }) {
  const isCarnivore = diet === "carnivore";

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <motion.span
        animate={{ opacity: 1, rotate: -14, scale: 1 }}
        className={`rounded-xl border-[5px] bg-white/85 px-4 py-1 text-[28px] font-black uppercase tracking-wider shadow-lg ${
          isCarnivore ? "border-[#6d3fc0] text-[#6d3fc0]" : "border-[#b5650d] text-[#b5650d]"
        }`}
        initial={{ opacity: 0, rotate: -30, scale: 2.2 }}
        transition={{ delay: 0.45, type: "spring", stiffness: 260, damping: 16 }}
      >
        {isCarnivore ? "Carnivore" : "Herbivore"}
      </motion.span>
    </div>
  );
}

const FAN_ANGLES = [-14, 0, 14];

function Intro({ cardNames, onNext }: { cardNames: string[]; onNext: () => void }) {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="relative h-[230px] w-[340px]">
        {cardNames.slice(0, FAN_ANGLES.length).map((name, index) => (
          <motion.div
            animate={{ opacity: 1, rotate: FAN_ANGLES[index], x: (index - 1) * 90, y: index === 1 ? -8 : 6 }}
            className="absolute left-1/2 top-0 -ml-[75px] w-[150px]"
            initial={{ opacity: 0, rotate: 0, x: 0, y: 30 }}
            key={name}
            transition={{ delay: 0.1 * index, type: "spring", stiffness: 140, damping: 16 }}
            style={{ zIndex: index === 1 ? 2 : 1 }}
          >
            <RunCard name={name} />
          </motion.div>
        ))}
      </div>
      <p className="text-2xl font-semibold">Un programme informatique classe des dinosaures en groupes.</p>
      <div className="flex items-center gap-3 text-zinc-600">
        Les groupes : <DietBadge diet="carnivore" /> <DietBadge diet="herbivore" />
      </div>
      <button className={PRIMARY_BUTTON_CLASS_NAME} onClick={onNext} type="button">
        Continuer
      </button>
    </div>
  );
}

function CardWalkthrough({ cards, onComplete }: { cards: ShownCard[]; onComplete: () => void }) {
  const [index, setIndex] = useState(0);
  const card = cards[index];
  const cardName = card?.nom;

  // One entry per card shown: its time runs until the next entry.
  useEffect(() => {
    if (cardName) {
      logAction(`run1_card:${cardName}`, { skipRepeat: true });
    }
  }, [cardName]);

  if (!card) {
    return null;
  }

  const isLastCard = index === cards.length - 1;
  const isDifferent = card.programAnswer !== card.correctGroup;

  return (
    <div className="flex w-full flex-col gap-5" data-run1-card={card.nom}>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">{card.nom}</h2>
        <div aria-label={`Dinosaure ${index + 1} sur ${cards.length}`} className="flex gap-2">
          {cards.map((shownCard, dotIndex) => (
            <span
              className={`size-[10px] rounded-full transition ${dotIndex <= index ? "bg-[#006fee]" : "bg-zinc-200"}`}
              key={shownCard.nom}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[auto_1fr] items-center gap-10">
        <AnimatePresence mode="wait">
          <motion.div
            animate={{ opacity: 1, rotate: 0, x: 0 }}
            className="relative h-[min(400px,52vh)]"
            exit={{ opacity: 0, rotate: -6, x: -80 }}
            initial={{ opacity: 0, rotate: 6, x: 80 }}
            key={card.nom}
            transition={{ duration: 0.35 }}
          >
            <RunCard className="h-full" name={card.nom} />
            <ProgramStamp diet={card.programAnswer} />
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col gap-4" key={card.nom}>
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200 px-5 py-4">
            <span className="flex items-center gap-2 font-medium text-zinc-600">
              <GoGear aria-hidden="true" className="size-[18px]" /> Réponse du programme
            </span>
            <DietBadge diet={card.programAnswer} />
          </div>
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className={`flex items-center justify-between gap-4 rounded-2xl border px-5 py-4 ${
              isDifferent ? "border-amber-300 bg-amber-50" : "border-zinc-200"
            }`}
            initial={{ opacity: 0, y: 12 }}
            transition={{ delay: 1 }}
          >
            <span className="font-medium text-zinc-600">Le bon groupe</span>
            <DietBadge diet={card.correctGroup} />
          </motion.div>
          <div className="flex justify-end pt-2">
            <button
              className={PRIMARY_BUTTON_CLASS_NAME}
              onClick={() => (isLastCard ? onComplete() : setIndex((current) => current + 1))}
              type="button"
            >
              {isLastCard ? "Continuer" : "Dinosaure suivant"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Run1Activity({
  guidedTopBar,
  onComplete,
}: {
  // C4 to C7: told by Prof. Morel, under this bar. Left out in C1 to C3.
  guidedTopBar?: ReactNode;
  onComplete: () => void;
}) {
  const isGuided = guidedTopBar !== undefined;
  const [stage, setStage] = useState<Stage>("intro");
  const [program, setProgram] = useState<Run1Program | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const loadProgram = useCallback(
    () =>
      runProgram(isGuided ? GUIDED_CARD_COUNT : CARD_COUNT)
        .then(setProgram)
        .catch(() => setHasFailed(true)),
    [isGuided],
  );

  const retry = () => {
    setHasFailed(false);
    loadProgram();
  };

  // The intro is logged by the start page and the sheet pause by itself; the
  // other screens here. A layout effect, so the screen is logged before the
  // first card (children's effects run before their parent's).
  useLayoutEffect(() => {
    if (stage === "cards" || stage === "discussion" || stage === "transition") {
      logScreen(`run1_${stage}`);
    }
  }, [stage]);

  // Starts on the intro screen so the answers are ready by the cards.
  useEffect(() => {
    markRun1Start();
    loadProgram();
  }, [loadProgram]);

  if (hasFailed && stage === "cards") {
    const failure = (
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-zinc-600">Le programme ne répond pas. Le serveur Python est-il lancé ?</p>
        <button className={PRIMARY_BUTTON_CLASS_NAME} onClick={retry} type="button">
          Réessayer
        </button>
      </div>
    );

    return isGuided ? <StudyPanel className="max-w-[760px]">{failure}</StudyPanel> : failure;
  }

  if (stage === "intro") {
    const cardNames = program?.cards.map((card) => card.nom) ?? [];
    const showCards = () => setStage("cards");

    return isGuided ? (
      <GuidedOpening onNext={showCards} topBar={guidedTopBar} />
    ) : (
      <Intro cardNames={cardNames} onNext={showCards} />
    );
  }

  if (stage === "cards" && program) {
    const endCards = () => {
      saveRun1End(
        program.cards.map(({ nom, programAnswer, correctGroup }) => ({ nom, programAnswer, correctGroup })),
        program.features,
      );
      // C4 to C7: Prof. Morel asks the questions, there is no sheet 2.
      setStage(isGuided ? "discussion" : "sheet");
    };

    return isGuided ? (
      <GuidedCardWalkthrough cards={program.cards} onComplete={endCards} />
    ) : (
      <CardWalkthrough cards={program.cards} onComplete={endCards} />
    );
  }

  if (stage === "sheet") {
    return <SheetPause pause="mid" onUnlock={() => setStage("transition")} />;
  }

  if (stage === "discussion" && program) {
    return <MentalModelQuestions cards={program.cards} onDone={onComplete} />;
  }

  if (stage === "transition") {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="text-2xl font-semibold">Maintenant, vous allez découvrir comment ce programme fonctionne.</p>
        <button className={PRIMARY_BUTTON_CLASS_NAME} onClick={onComplete} type="button">
          Continuer
        </button>
      </div>
    );
  }

  return <p className={isGuided ? "text-white" : "text-zinc-500"}>Chargement…</p>;
}
