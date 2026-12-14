"use client";

import { useEffect, useState } from "react";
import { ActivityInstructionsOverlay, FeatureSelectionInstructionsContent } from "@/app/components";
import { type FeatureSelectionTutorialStep } from "@/app/components/FeatureSelectionHints";
import { logScreen, markCollectionStepStart } from "@/app/lib/experimentCollection";
import {
  conditionForStep,
  dataExposure,
  readExperimentCondition,
  useExperimentCondition,
} from "@/app/lib/experimentCondition";
import BlackBox from "./pageBB";
import PreparedData from "./pagePrepared";
import WhiteBox from "./pageWB";

export default function FeatureSelectionInstructions() {
  const experimentCondition = useExperimentCondition();
  const condition = conditionForStep(experimentCondition, "feature_selection");
  const exposure = dataExposure(experimentCondition);
  const [isInstructionsOpen, setIsInstructionsOpen] = useState(true);
  // C4 to C7: the page says it all, so the instructions only open when asked for.
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState<FeatureSelectionTutorialStep>(null);
  const [hasStartedTutorial, setHasStartedTutorial] = useState(false);
  const openInstructions = () => {
    setTutorialStep(null);
    setHasStartedTutorial(false);
    setIsInstructionsOpen(true);
  };
  const closeInstructions = () => {
    setIsInstructionsOpen(false);

    if (!hasStartedTutorial) {
      setTutorialStep(1);
      setHasStartedTutorial(true);
    }
  };
  const advanceTutorial = () => {
    setTutorialStep((currentStep) => {
      if (currentStep === 1) {
        return 2;
      }

      if (currentStep === 2 && condition === "WB") {
        return 3;
      }

      return null;
    });
  };
  const visibleTutorialStep = isInstructionsOpen ? null : tutorialStep;

  useEffect(() => {
    markCollectionStepStart("FS");
    // Read directly: the hook still returns null on the first render.
    logScreen(dataExposure(readExperimentCondition()) ? "data_preparation" : "feature_selection");
  }, []);

  if (exposure) {
    return (
      <>
        <PreparedData
          exposure={exposure}
          isBehindInstructions={isHelpOpen}
          onShowInstructions={() => setIsHelpOpen(true)}
        />
        {isHelpOpen && (
          <ActivityInstructionsOverlay
            title="Consignes"
            onClose={() => setIsHelpOpen(false)}
            step={2}
          >
            <p>
              {exposure === "exposed"
                ? "Avant l'entraînement du programme, il faut préparer les données : attribuer un régime alimentaire à chaque dinosaure et choisir les caractéristiques à prendre en compte. L'équipe d'archéologues l'a fait pour vous. Voici ce qu'elle a préparé."
                : "Les données ont été préparées pour le programme."}
            </p>
          </ActivityInstructionsOverlay>
        )}
      </>
    );
  }

  if (condition === "WB") {
    return (
      <>
        <WhiteBox
          onShowInstructions={openInstructions}
          tutorialStep={visibleTutorialStep}
          onTutorialDismiss={advanceTutorial}
        />
        {isInstructionsOpen && (
          <ActivityInstructionsOverlay title="Consignes" onClose={closeInstructions} step={2}>
            <FeatureSelectionInstructionsContent condition="WB" />
          </ActivityInstructionsOverlay>
        )}
      </>
    );
  }

  if (condition === "BB") {
    return (
      <>
        <BlackBox
          onShowInstructions={openInstructions}
          tutorialStep={visibleTutorialStep}
          onTutorialDismiss={advanceTutorial}
        />
        {isInstructionsOpen && (
          <ActivityInstructionsOverlay title="Consignes" onClose={closeInstructions} step={2}>
            <FeatureSelectionInstructionsContent condition="BB" />
          </ActivityInstructionsOverlay>
        )}
      </>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-zinc-50 text-zinc-900">
      <p className="rounded-3xl bg-white p-8 text-lg shadow-lg">
        Choisissez d&apos;abord une condition sur la page d&apos;accueil.
      </p>
    </div>
  );
}
