"use client";

import { useEffect, useState } from "react";
import BlackBox from "./pageBB";
import WhiteBox from "./pageWB";
import {
  ActivityInstructionsOverlay,
  DataLabellingInstructionsContent,
  type DataLabellingTutorialStep,
} from "@/app/components";
import { logScreen, markCollectionStepStart } from "@/app/lib/experimentCollection";
import { readPlace } from "@/app/lib/studyPlace";
import { conditionForStep, dataExposure, useExperimentCondition } from "@/app/lib/experimentCondition";

export default function DataLabellingInstructions() {
  const experimentCondition = useExperimentCondition();
  const condition = conditionForStep(experimentCondition, "data_labelling");
  const exposure = dataExposure(experimentCondition);
  const labellingMode = exposure === "exposed" ? "attributed" : exposure === "hidden" ? "hidden" : "stamped";
  // After a reload in the middle of the sheets (C4 to C7), straight back to them.
  const [isInstructionsOpen, setIsInstructionsOpen] = useState(() => readPlace("sheetsRead") === undefined);
  const [tutorialStep, setTutorialStep] = useState<DataLabellingTutorialStep>(null);
  const [hasStartedTutorial, setHasStartedTutorial] = useState(false);
  const openInstructions = () => {
    setTutorialStep(null);
    setHasStartedTutorial(false);
    setIsInstructionsOpen(true);
  };
  const closeInstructions = () => {
    setIsInstructionsOpen(false);

    // C1 to C3 only: in C4 to C7 Prof. Morel has just said it, and the page shows it.
    if (!hasStartedTutorial && labellingMode === "stamped") {
      setTutorialStep(1);
      setHasStartedTutorial(true);
    }
  };
  const advanceTutorial = () => {
    setTutorialStep((currentStep) => {
      if (currentStep === 1) {
        return 2;
      }

      if (currentStep === 2) {
        return 3;
      }

      return null;
    });
  };
  const visibleTutorialStep = isInstructionsOpen ? null : tutorialStep;

  useEffect(() => {
    markCollectionStepStart("DL");
    logScreen("data_labelling");
  }, []);

  if (condition === "WB") {
    return (
      <>
        <WhiteBox
          onShowInstructions={openInstructions}
          tutorialStep={visibleTutorialStep}
          onTutorialDismiss={advanceTutorial}
        />
        {isInstructionsOpen && (
          <ActivityInstructionsOverlay
            title="Consignes"
            onClose={closeInstructions}
            step={1}
          >
            <DataLabellingInstructionsContent condition="WB" />
          </ActivityInstructionsOverlay>
        )}
      </>
    );
  }

  if (condition === "BB") {
    return (
      <>
        <BlackBox
          mode={labellingMode}
          onShowInstructions={openInstructions}
          tutorialStep={visibleTutorialStep}
          onTutorialDismiss={advanceTutorial}
        />
        {isInstructionsOpen && (
          <ActivityInstructionsOverlay
            title="Consignes"
            onClose={closeInstructions}
            step={1}
          >
            <DataLabellingInstructionsContent condition="BB" />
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
