"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConditionPicker, describeCondition } from "./components/ConditionPicker";
import { HomeIdentificationField } from "./components/HomeIdentificationField";
import { PreSessionCheck } from "./components/PreSessionCheck";
import { SessionsPanel } from "./components/SessionsPanel";
import { type ValidIdentificationKeys } from "./components/key";
import { logScreen, markRun2Start, startExperiment } from "./lib/experimentCollection";
import { type ExperimentCondition, saveExperimentCondition } from "./lib/experimentCondition";
import { clearSessionData } from "./lib/sessionReset";
import { isGuidedCondition } from "./components/StepBridge";
import { StepStrip } from "./components/StepVisuals";
import { STUDY_PAGE_CLASS } from "./components/StudyFrame";
import { StudyStartBar } from "./components/StudyNavBar";
import { HOME_BACKGROUND_CLASS } from "./lib/uiStyle";
import { GuidedPresentation } from "./run1/GuidedRun1";
import { Run1Activity } from "./run1/Run1Activity";

// Shown on the intro screen; change it if the sessions run longer or shorter.
const ESTIMATED_MINUTES = 15;
// C4 to C7, without sheet 3 and the interview. An estimate: check it in a pilot.
const GUIDED_MINUTES = 20;

// Plain introduction (adult version): what the activity is, its steps and its
// length. Neutral wording: no "learn", "know" or "rule", like the paper sheets.
const PRESENTATION_TEXT = (
  <>
    <p>
      Une équipe d&apos;archéologues a étudié des fossiles de dinosaures et a noté, pour chacun, s&apos;il était{" "}
      <strong>carnivore ou herbivore</strong>. Un programme informatique doit ensuite classer
      automatiquement d&apos;autres dinosaures dans l&apos;un de ces deux groupes.
    </p>
    <p>
      Vous allez suivre les 4 étapes qui mènent à ce programme, l&apos;une après l&apos;autre, puis voir comment
      il s&apos;en sort sur de nouveaux dinosaures. Durée : environ {ESTIMATED_MINUTES} minutes.
    </p>
  </>
);

type StartMode = "students" | "check" | "test" | "sessions";
// After identification, Run 1 (black-box warm-up), then Run 2 starts with the mission.
type HomeStage = "identification" | "run1" | "run2";

const START_MODES: { id: StartMode; label: string }[] = [
  { id: "students", label: "Participants" },
  { id: "check", label: "Vérification" },
  { id: "test", label: "Tester une condition" },
  { id: "sessions", label: "Sessions" },
];

export default function Home() {
  const router = useRouter();
  const [stage, setStage] = useState<HomeStage>("identification");
  const [startMode, setStartMode] = useState<StartMode>("students");
  const [isGuided, setIsGuided] = useState(false);
  const [testCondition, setTestCondition] = useState<ExperimentCondition | null>(null);

  const validateIdentification = (validatedKeys: ValidIdentificationKeys) => {
    // Nothing from the previous group carries over, the typed codes included.
    clearSessionData();
    saveExperimentCondition(validatedKeys.condition);
    startExperiment({
      condition: validatedKeys.condition,
      group: validatedKeys.group,
      keys: validatedKeys.keys,
    });
    logScreen("run1_intro");
    setIsGuided(isGuidedCondition(validatedKeys.condition));
    setTestCondition(validatedKeys.group === "dev" ? validatedKeys.condition : null);
    setStage("run1");
  };

  const startRun2 = () => {
    markRun2Start();
    logScreen("mission");
    setStage("run2");
  };

  const backToStart = () => {
    setStage("identification");
    setTestCondition(null);
  };

  // C4 to C7: Prof. Morel tells the story from here on.
  if (isGuided && stage !== "identification") {
    const topBar = (
      <StudyStartBar label="Pour commencer">
        {testCondition && (
          <p className="whitespace-nowrap" title={describeCondition(testCondition)}>
            Mode test : <strong>{testCondition}</strong>
            <button className="ml-[10px] font-semibold underline underline-offset-4" onClick={backToStart} type="button">
              Changer
            </button>
          </p>
        )}
      </StudyStartBar>
    );

    return (
      <div className={STUDY_PAGE_CLASS}>
        {topBar}
        {stage === "run1" ? (
          <Run1Activity guidedTopBar={topBar} onComplete={startRun2} />
        ) : (
          <GuidedPresentation
            minutes={GUIDED_MINUTES}
            onNext={() => router.push("/data_labelling")}
            topBar={topBar}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex min-h-screen items-center justify-center p-6 text-zinc-900 ${HOME_BACKGROUND_CLASS}`}
    >
      <main className={`mx-auto flex w-full ${
        stage === "identification" && startMode === "sessions" ? "max-w-[1400px]" : "max-w-4xl"
      } flex-col items-center justify-center gap-8 rounded-3xl border border-zinc-200 bg-white p-10 shadow-lg`}>
        {stage === "identification" ? <h1 className="text-3xl font-bold">AI Tools</h1> : null}
        {stage === "run2" ? <h1 className="text-3xl font-bold">Comment un programme classe des dinosaures</h1> : null}
        {stage === "identification" ? (
          <>
            <div
              className="flex rounded-full bg-zinc-100 p-1"
              role="tablist"
              aria-label="Comment commencer"
            >
              {START_MODES.map((mode) => (
                <button
                  aria-selected={startMode === mode.id}
                  className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                    startMode === mode.id
                      ? "bg-white text-zinc-900 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-700"
                  }`}
                  data-start-mode={mode.id}
                  key={mode.id}
                  onClick={() => setStartMode(mode.id)}
                  role="tab"
                  type="button"
                >
                  {mode.label}
                </button>
              ))}
            </div>
            {startMode === "students" ? (
              <div className="flex w-full flex-col items-center gap-4">
                <p className="text-center text-lg text-zinc-600">
                  Entrez le code de chaque participant du groupe, puis cliquez sur Valider.
                </p>
                <HomeIdentificationField onValidated={validateIdentification} />
              </div>
            ) : startMode === "check" ? (
              <PreSessionCheck />
            ) : startMode === "sessions" ? (
              <SessionsPanel />
            ) : (
              <div className="flex w-full flex-col gap-4">
                <p className="text-center text-sm text-zinc-500">
                  Pour les chercheurs : un clic lance la condition avec des clés de test. Ces
                  sessions sont enregistrées à part et ne se mélangent pas aux données des participants.
                </p>
                <ConditionPicker onChoose={validateIdentification} />
              </div>
            )}
          </>
        ) : (
          <>
            {testCondition ? (
              <div className="flex items-center gap-3 rounded-full bg-amber-50 px-4 py-2 text-sm text-amber-800">
                <span>
                  Mode test : <strong>{testCondition}</strong> · {describeCondition(testCondition)}
                </span>
                <button className="font-semibold underline underline-offset-4" onClick={backToStart} type="button">
                  Changer
                </button>
              </div>
            ) : null}
            {stage === "run1" ? (
              <Run1Activity onComplete={startRun2} />
            ) : (
              <>
            <div className="flex max-w-4xl flex-col gap-3 text-left text-lg leading-relaxed text-zinc-700">
              {PRESENTATION_TEXT}
            </div>
            <StepStrip />
            <Link
              href="/data_labelling"
              className="rounded-full bg-[#006fee] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#0059c9]"
            >
              Commencer
            </Link>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
