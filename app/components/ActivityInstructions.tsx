"use client";

import { Button } from "@heroui/react";
import { motion } from "framer-motion";
import { type ReactNode, useState } from "react";
import Image from "next/image";
import { logAction } from "@/app/lib/experimentCollection";
import { dataExposure, type ExperimentCondition, useExperimentCondition } from "@/app/lib/experimentCondition";
import { InstructionBoard, TeamSheets } from "./InstructionBoards";
import { MentorScene, type SceneLine } from "./MentorScene";
import { StudyNavBar } from "./StudyNavBar";
import { useBridgeScene } from "./BridgeScene";
import { type BridgeStep, hasSeenGuidance, isGuidedCondition, markGuidanceSeen } from "./StepBridge";
import {
  ClassifyDiagram,
  EvaluationDiagram,
  GiniDiagram,
  StepStrip,
  type StepNumber,
  STEP_NAMES,
  TrainingDiagram,
} from "./StepVisuals";

type ActivityInstructionsOverlayProps = {
  title: string;
  children: ReactNode;
  onClose: () => void;
  // Which of the 4 steps this is, shown as a strip at the top.
  step?: StepNumber;
  // C4 to C7: the first time, Prof. Morel's transition from the previous step
  // plays instead of the instructions (step 4; steps 2 and 3 open on their page).
  bridgeStep?: BridgeStep;
};

type ActivityInstructionsButtonProps = {
  onPress: () => void;
  // The step of the page, shown on Prof. Morel's chip (C4 to C7).
  step?: StepNumber;
  // Where the group is within the step, e.g. "Fiche 2/5" (chip only).
  progress?: string;
};

// C4 to C7: Prof. Morel gives the instructions. C1 to C3: the plain dialog.
export function ActivityInstructionsOverlay(props: ActivityInstructionsOverlayProps) {
  const experimentCondition = useExperimentCondition();

  if (isGuidedCondition(experimentCondition)) {
    return <GuidedInstructions {...props} condition={experimentCondition} />;
  }

  return <InstructionsDialog {...props} />;
}

// Prof. Morel introduces themself before the warm-up (GuidedRun1.tsx). These
// lines are only for a group that reaches step 1 without it (a direct link).
const GREETING_LINES: SceneLine[] = [
  {
    mood: "happy",
    text: "Bonjour, je suis Prof. Morel. Je dirige l'équipe d'archéologues qui a étudié ces fossiles.",
    action: "Bonjour",
  },
  {
    mood: "point",
    text: "Je vous accompagne pendant les 4 étapes. Avant chacune, je vous montre ce qu'il y a à faire.",
    action: "Voir la première étape",
  },
];

// The instructions, said by Prof. Morel: the plain dialog's, in short lines.
// saidByBridge: the transition just before already says it, so the line is only
// there when the instructions are reopened. Step 2 has no picture: what the
// group may see of the data depends on the condition.
type InstructionLine = { text: string; saidByBridge?: boolean };

function instructionsFor(step: StepNumber | undefined, condition: ExperimentCondition): InstructionLine[] {
  if (step === 1) {
    return [
      // The team did all the labelling; the group looks closer at a few. How
      // many to read is on the page (« Fiche 1 sur 5 »).
      {
        text: "Voici les 10 dinosaures de la fouille. Mon équipe a lu leurs fiches et noté leur régime alimentaire : c'est l'étiquetage. Lisez quelques fiches, et notez les indices qui pourraient aider le programme.",
      },
    ];
  }

  if (step === 2) {
    return [
      {
        text:
          dataExposure(condition) === "exposed"
            ? "Mon équipe a noté le régime alimentaire de chaque dinosaure et choisi les caractéristiques à prendre en compte. Voici le résultat."
            : "Mon équipe a préparé les données pour le programme.",
      },
    ];
  }

  if (step === 3) {
    return [
      {
        text: "Les données préparées sont maintenant données au programme : c'est l'entraînement.",
      },
      { text: "Lancez l'entraînement, puis regardez ce que le programme répond." },
    ];
  }

  if (step === 4) {
    return [
      {
        text: "Le programme répond maintenant pour 10 nouveaux dinosaures, qui n'étaient pas dans l'entraînement.",
        saidByBridge: true,
      },
      {
        text: "Comparez ses réponses avec le vrai régime alimentaire, puis calculez son score.",
        saidByBridge: true,
      },
    ];
  }

  // Gini (C5 and C6). What the number measures, not how the questions were chosen.
  return [
    {
      text: "Chaque question de l'arbre sépare les dinosaures d'entraînement en deux groupes : ceux qui répondent oui et ceux qui répondent non.",
    },
    {
      text: "L'impureté de Gini mesure le mélange dans ces groupes : 0 quand chaque groupe ne contient que des carnivores ou que des herbivores.",
    },
  ];
}

type Intro = "greeting" | "bridge" | null;

// One scene with Prof. Morel. The first time, the greeting (step 1) or the
// transition from the previous step (steps 2 to 4); then the step's
// instructions on the board. Reopened later, only the instructions, with a
// way back to the transition. Prof. Morel says the instructions; the board only
// has a picture. Everything is the same in C4 to C7 except the words of steps 1
// and 2, the labels on step 1's board and what the transition's board may show (see BridgeScene.tsx).
function GuidedInstructions({
  title,
  onClose,
  step,
  bridgeStep,
  condition,
}: Omit<ActivityInstructionsOverlayProps, "children"> & { condition: ExperimentCondition }) {
  const [intro, setIntro] = useState<Intro>(() =>
    step === 1 && !hasSeenGuidance("greeting")
      ? "greeting"
      : bridgeStep && !hasSeenGuidance(bridgeStep)
        ? "bridge"
        : null,
  );
  const [replays, setReplays] = useState(0);
  const bridge = useBridgeScene(intro === "bridge");
  // If the transition's data cannot be loaded, the instructions come straight away.
  const bridgeFailed = intro === "bridge" && bridge.status?.kind === "error";
  const stepName = step ? STEP_NAMES[step - 1] : null;
  const heading = step ? `Étape ${step} sur 4 · ${stepName}` : title;
  const introLines = intro === "greeting" ? GREETING_LINES : intro === "bridge" && !bridgeFailed ? bridge.lines : [];
  const allInstructions = instructionsFor(step, condition);
  const instructions = allInstructions.filter((line) => !(line.saidByBridge && intro === "bridge" && !bridgeFailed));
  const lines = [
    ...introLines,
    ...instructions.map<SceneLine>(({ text }) => ({ mood: step === 2 ? "happy" : "point", text, heading })),
  ];

  const renderScreen = (lineIndex: number) => {
    const instruction = instructions[lineIndex - introLines.length];

    if (instruction) {
      return step === 2
        ? null
        : {
            title: stepName ?? title,
            note: step ? "Les consignes" : undefined,
            content:
              step === 1 ? (
                <TeamSheets
                  showsDiets={dataExposure(condition) === "exposed"}
                />
              ) : (
                <InstructionBoard line={allInstructions.indexOf(instruction)} step={step} />
              ),
          };
    }

    if (intro === "greeting") {
      return {
        title: "Bienvenue sur le chantier de fouilles !",
        content: <GreetingBoard highlightFirst={lineIndex === 1} />,
      };
    }

    return bridge.renderScreen();
  };

  const finish = () => {
    if (intro === "greeting") {
      markGuidanceSeen("greeting");
    }

    if (intro === "bridge" && bridgeStep) {
      markGuidanceSeen(bridgeStep);
    }

    // Reading time: from the screen (or "help_opened") to here.
    logAction("instructions_closed");
    onClose();
  };

  return (
    <MentorScene
      finishLabel="Compris"
      key={`${intro}-${replays}`}
      lines={lines}
      onFinish={finish}
      progressStep={step ?? 3}
      renderScreen={renderScreen}
      revealsPageOnLastLine
      screenName={intro === "greeting" ? "mentor_greeting" : `bridge_${bridgeStep ?? 0}`}
      secondaryAction={
        intro === null && bridgeStep
          ? {
              label: `← Revoir l'étape ${bridgeStep - 1}`,
              onPress: () => {
                setIntro("bridge");
                setReplays((count) => count + 1);
              },
            }
          : undefined
      }
      status={intro === "bridge" && bridge.status?.kind === "loading" ? bridge.status : undefined}
      timedLines={introLines.length}
      title={
        intro === "greeting"
          ? "Bienvenue sur le chantier de fouilles !"
          : intro === "bridge" && bridgeStep
            ? `Étape ${bridgeStep - 1} terminée`
            : heading
      }
    />
  );
}

const STEPS: StepNumber[] = [1, 2, 3, 4];

// The welcome board: the 4 steps of the activity, as cards. While Prof.
// Morel says they will come before each step, the first one is highlighted.
function GreetingBoard({ highlightFirst }: { highlightFirst: boolean }) {
  return (
    <div className="flex w-full flex-col text-left">
      <ol className="grid grid-cols-4 gap-[16px] pt-[14px]">
        {STEPS.map((step, index) => {
          const isOn = highlightFirst && step === 1;

          return (
            <motion.li
              animate={{ opacity: 1, y: isOn ? -6 : 0 }}
              className={`relative flex flex-col gap-[10px] rounded-[18px] border-[3px] border-[#2b1d14] px-[14px] pb-[14px] pt-[18px] shadow-[0_5px_0_#2b1d14] transition-colors ${
                isOn ? "bg-[#fff3d6]" : "bg-white"
              }`}
              initial={{ opacity: 0, y: 12 }}
              key={step}
              transition={{ delay: index * 0.08 }}
            >
              <span
                aria-hidden="true"
                className={`absolute -top-[17px] left-[12px] grid h-[34px] w-[34px] place-items-center rounded-full font-[family-name:var(--font-display)] text-[18px] font-extrabold ${
                  isOn ? "bg-[#f0b35a] text-[#2b1d14]" : "bg-[#2b1d14] text-[#fffaf0]"
                }`}
              >
                {step}
              </span>
              <div
                aria-hidden="true"
                className="grid h-[clamp(64px,11vh,90px)] place-items-center rounded-[12px] bg-[#f6eedf]"
              >
                <StepPicture step={step} />
              </div>
              <p className="text-[clamp(16px,1.25vw,18px)] font-semibold leading-[1.25] text-[#2b1d14]">
                <span className="sr-only">Étape {step} : </span>
                {STEP_NAMES[step - 1]}
              </p>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

// A small drawing for each step, in the scenes' ink style. Neutral on
// purpose: nothing hints at whether the program will be shown later.
function StepPicture({ step }: { step: StepNumber }) {
  const stroke = { fill: "none", stroke: "#2b1d14", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  if (step === 1) {
    return (
      <Image
        alt=""
        className="h-[80%] w-auto object-contain mix-blend-multiply"
        height={74}
        src="/dinos/Tyrannosaurus.png"
        width={140}
      />
    );
  }

  if (step === 2) {
    // A table: the sheets become rows and columns.
    return (
      <svg className="h-[70%] w-auto" viewBox="0 0 80 64" {...stroke} strokeWidth={3.5}>
        <rect fill="#fff" height="52" rx="6" width="68" x="6" y="6" />
        <path d="M6 20h68M6 33h68M6 46h68M30 6v52" />
      </svg>
    );
  }

  if (step === 3) {
    // Data goes into the program.
    return (
      <svg className="h-[70%] w-auto" viewBox="0 0 96 64" {...stroke} strokeWidth={3.5}>
        <path d="M8 16h16M8 32h16M8 48h16" />
        <path d="M28 32h12M35 26l6 6-6 6" />
        <rect fill="#fff" height="40" rx="8" width="42" x="46" y="12" />
        <path d="M56 26h22M56 38h14" />
      </svg>
    );
  }

  return (
    <svg className="h-[70%] w-auto" viewBox="0 0 70 70" {...stroke} strokeWidth={4}>
      <rect fill="#fff" height="50" rx="12" width="50" x="10" y="10" />
      <path d="M22 36l9 9 17-20" stroke="#0a7f38" />
    </svg>
  );
}

function InstructionsDialog({ title, children, onClose, step }: ActivityInstructionsOverlayProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-[24px] py-[24px] backdrop-blur-[2px]">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-instructions-title"
        className="flex max-h-full w-full max-w-[860px] flex-col gap-[18px] overflow-auto rounded-[20px] border border-[#dedee0] bg-white p-[28px] text-[#18181b] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_-6px_12px_rgba(0,0,0,0.03),0_14px_28px_rgba(0,0,0,0.08)]"
      >
        {step && <StepStrip current={step} />}
        <div>
          {step && <p className="text-[14px] font-medium text-[#52525b]">Étape {step} sur 4</p>}
          <h2 id="activity-instructions-title" className="mt-[4px] text-[26px] font-bold leading-[1.15]">
            {title}
          </h2>
        </div>
        <div className="flex flex-col gap-[12px] text-[16px] leading-[1.5] text-[#3f3f46]">
          {children}
        </div>
        <div className="flex justify-end">
          <Button
            className="min-h-[40px] rounded-full bg-[#006fee] px-[18px] text-[15px] font-medium text-white"
            onPress={() => {
              // Reading time: from the screen (or "help_opened") to here.
              logAction("instructions_closed");
              onClose();
            }}
          >
            Compris
          </Button>
        </div>
      </section>
    </div>
  );
}

export function ActivityInstructionsButton({ onPress, progress, step }: ActivityInstructionsButtonProps) {
  const experimentCondition = useExperimentCondition();
  const openHelp = () => {
    logAction("help_opened");
    onPress();
  };

  if (isGuidedCondition(experimentCondition)) {
    return <StudyNavBar current={step ?? 3} onShowInstructions={openHelp} progress={progress} />;
  }

  return (
    <Button
      className="fixed left-[16px] top-[16px] z-40 min-h-[32px] rounded-full border border-[#c9c9cf] bg-white px-[12px] text-[13px] font-medium text-[#18181b] shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition hover:bg-[#f5f5f5]"
      onPress={openHelp}
    >
      Revoir les consignes
    </Button>
  );
}

type ActivityCondition = "WB" | "BB";

export function DataLabellingInstructionsContent({ condition }: { condition: ActivityCondition }) {
  if (condition === "WB") {
    return (
      <>
        <p>
          L&apos;équipe d&apos;archéologues a déjà annoté 5 des 10 fiches de dinosaures : elles sont déjà
          rangées. Il reste 5 fiches. Lisez-les attentivement, notez les indices qui pourraient vous
          aider à identifier leur régime alimentaire et classez ces 5 dinosaures.
        </p>
        <ClassifyDiagram />
      </>
    );
  }

  return (
    <>
      <p>
        L&apos;équipe d&apos;archéologues a déjà annoté 5 des 10 fiches de dinosaures : elles sont déjà
        rangées. Il reste 5 fiches. Lisez-les attentivement et notez les indices qui pourraient aider le
        programme à identifier leur régime alimentaire.
      </p>
      <ClassifyDiagram />
    </>
  );
}

export function FeatureSelectionInstructionsContent({ condition }: { condition: ActivityCondition }) {
  if (condition === "WB") {
    return (
      <>
        <p>
          Parmi les nombreuses informations récoltées, seule une partie permet de déterminer si un
          dinosaure est carnivore ou herbivore.
        </p>
        <p>
          Choisissez les 4 caractéristiques qui vous semblent les plus utiles pour déterminer si un
          dinosaure est carnivore ou herbivore.
        </p>
        <Image
        alt="Sélection des caractéristiques"
        className="mt-[4px] h-auto w-full "
        height={621}
        priority
        src="/Hints/TaskFeatures.png"
        width={3720}
      />
      </>
    );
  }

  return (
    <>
      <p>
        Parmi les nombreuses informations récoltées, seule une partie permet de déterminer si un
        dinosaure est carnivore ou herbivore. En voici une première sélection.
      </p>
      <p>
        Indiquez maintenant le type de chaque colonne. <br></br>
        Elle est catégorique quand elle décrit une liste de catégories. <br></br>
        Une colonne est numérique quand elle contient des nombres mesurables. <br></br>
        Elle est booléenne quand elle ne peut prendre que deux valeurs: vrai/faux ou oui/non.
      </p>
      <Image
        alt="Exemples de types de colonnes: numérique, catégorique et booléen"
        className="mt-[4px] h-auto w-full "
        height={621}
        priority
        src="/Hints/FeatureTypes_Inline.png"
        width={3720}
      />
    </>
  );
}

export function ModellingInstructionsContent({}: { condition: ActivityCondition }) {
  return (
    <>
      <p>
        Les données préparées sont maintenant données au programme : c&apos;est l&apos;étape
        d&apos;<strong>entraînement</strong>. Lancez l&apos;entraînement, puis regardez ce que le programme
        répond pour chacun des 10 dinosaures.
      </p>
      <TrainingDiagram />
    </>
  );
}

export function EvaluationInstructionsContent() {
  return (
    <>
      <p>
        Dernière étape. Le programme répond maintenant pour 10 <strong>nouveaux dinosaures</strong>, qui ne
        faisaient pas partie des données d&apos;entraînement. Pour chacun, vous comparez sa réponse avec le
        vrai régime alimentaire, puis vous calculez le <strong>score du programme</strong> : combien de
        bonnes réponses il a données.
      </p>
      <EvaluationDiagram />
    </>
  );
}

export function GiniInstructionsContent() {
  return (
    <>
      {/* What the number measures, not how the questions were chosen: the
          Gini page shows the calculations and leaves that to the participants. */}
      <p>
        Le programme est un <strong>arbre de décision</strong> : une suite de questions oui/non. Une
        question sépare les dinosaures d&apos;entraînement en deux groupes : ceux qui répondent oui et ceux
        qui répondent non. <strong>L&apos;impureté de Gini</strong> est un nombre qui mesure à quel point ces
        groupes sont mélangés : 0 quand chaque groupe ne contient <strong>que des carnivores</strong> ou{" "}
        <strong>que des herbivores</strong>, et plus il y a de mélange, plus il est élevé.
      </p>
      <GiniDiagram />
    </>
  );
}
