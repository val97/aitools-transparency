"use client";

import { Button } from "@heroui/react";
import { type ReactNode } from "react";
import Image from "next/image";
import { logAction } from "@/app/lib/experimentCollection";
import {
  ClassifyDiagram,
  EvaluationDiagram,
  GiniDiagram,
  StepStrip,
  type StepNumber,
  TrainingDiagram,
} from "./StepVisuals";

type ActivityInstructionsOverlayProps = {
  title: string;
  children: ReactNode;
  onClose: () => void;
  // Which of the 4 steps this is, shown as a strip at the top.
  step?: StepNumber;
};

type ActivityInstructionsButtonProps = {
  onPress: () => void;
};

export function ActivityInstructionsOverlay({
  title,
  children,
  onClose,
  step,
}: ActivityInstructionsOverlayProps) {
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

export function ActivityInstructionsButton({ onPress }: ActivityInstructionsButtonProps) {
  return (
    <Button
      className="fixed left-[16px] top-[16px] z-40 min-h-[32px] rounded-full border border-[#c9c9cf] bg-white px-[12px] text-[13px] font-medium text-[#18181b] shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition hover:bg-[#f5f5f5]"
      onPress={() => {
        logAction("help_opened");
        onPress();
      }}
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
