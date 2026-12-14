"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { ResearcherCodeForm, SheetPause } from "@/app/components/SheetPause";
import { MentorStage } from "@/app/components/MentorStage";
import { ink } from "@/app/components/sceneStyle";
import { isGuidedCondition } from "@/app/components/StepBridge";
import { STUDY_PAGE_CLASS } from "@/app/components/StudyFrame";
import { StudyNavBar } from "@/app/components/StudyNavBar";
import { readEvaluationResponses } from "@/app/lib/evaluationResponses";
import {
  finishExperiment,
  hasExperimentEnded,
  logAction,
  submitExperimentCollection,
} from "@/app/lib/experimentCollection";
import { HiddenPartsReveal } from "../HiddenPartsReveal";
import { useExperimentCondition } from "@/app/lib/experimentCondition";
import { readPlace, savePlace } from "@/app/lib/studyPlace";
import { clearSessionData } from "@/app/lib/sessionReset";
import { PAGE_BACKGROUND_CLASS } from "@/app/lib/uiStyle";

// After the evaluation: the pause for the last paper sheet, then the final
// save (the one added to collections.jsonl) and the thank-you message.
type Stage = "missing" | "sheet" | "saving" | "error" | "done";

const MESSAGES: Record<Exclude<Stage, "sheet">, string> = {
  done: "Vos réponses ont été enregistrées. Vous pouvez fermer cette page.",
  missing: "Aucun enregistrement trouvé. Revenez à l'évaluation pour enregistrer vos réponses.",
  error: "L'enregistrement n'a pas abouti. Vérifiez que le serveur tourne, puis réessayez.",
  saving: "Enregistrement…",
};

// C4 to C7, once the session is saved: the interview, then "Ce qui était
// caché", then the goodbye. The reveal comes last so that the interview is
// still about what each condition showed.
type Closing = "interview" | "reveal" | "goodbye";

const subscribeToStorage = () => () => {};
const GOODBYE =
  "Merci beaucoup pour votre aide ! D'autres groupes vont peut-être participer : ne leur racontez pas ce que vous avez vu, s'il vous plaît.";

// Where the session stands when the page opens (read once, in the browser).
const getOpeningStage = (): Stage =>
  readEvaluationResponses() === null ? "missing" : hasExperimentEnded() ? "done" : "sheet";
const getServerOpeningStage = () => null;

export default function EvaluationFinishedPage() {
  const router = useRouter();
  const openingStage = useSyncExternalStore(subscribeToStorage, getOpeningStage, getServerOpeningStage);
  const [stage, setStage] = useState<Stage | null>(null);
  const [closing, setClosing] = useState<Closing>(() => readPlace("closing") ?? "interview");
  // A reload brings the group back to the same part.
  const goToClosing = (part: Closing) => {
    setClosing(part);
    savePlace("closing", part);
  };
  const currentStage = stage ?? openingStage;
  const isGuided = isGuidedCondition(useExperimentCondition());

  const finish = async () => {
    setStage("saving");
    finishExperiment();

    try {
      await submitExperimentCollection();
      setStage("done");
    } catch {
      setStage("error");
    }
  };
  // The time log is closed ("end"): the reveal only adds two actions to it,
  // saved in the session's own file.
  const logReveal = (moment: "start" | "end") => {
    logAction(`debrief:${moment}`);
    void submitExperimentCollection({ partial: true }).catch(() => {});
  };
  const startNewSession = () => {
    clearSessionData();
    router.push("/");
  };

  const content =
    currentStage === "sheet" ? (
      <SheetPause pause="post" onUnlock={finish} />
    ) : (
      <>
        <p className="text-[16px] font-medium text-[#52525b]">Activité terminée</p>
        <h1 className="text-[36px] font-bold leading-[1.1] text-[#18181b]">Merci pour votre participation</h1>
        <p className="max-w-[540px] text-[18px] leading-[1.45] text-[#3f3f46]">
          {currentStage === null ? "Un instant…" : MESSAGES[currentStage]}
        </p>
        {currentStage === "missing" && (
          <Button
            className="mt-[8px] min-h-[40px] rounded-[22px] bg-[#006fee] px-[18px] text-[15px] font-medium text-white"
            onPress={() => router.push("/evaluation")}
          >
            Retour à l&apos;évaluation
          </Button>
        )}
        {currentStage === "error" && (
          <Button
            className="mt-[8px] min-h-[40px] rounded-[22px] bg-[#006fee] px-[18px] text-[15px] font-medium text-white"
            onPress={finish}
          >
            Réessayer
          </Button>
        )}
        {/* For the researcher, once the session is saved. */}
        {currentStage === "done" && (
          <button
            className="mt-[28px] text-[13px] font-medium text-[#71717a] underline underline-offset-4 hover:text-[#3f3f46]"
            onClick={startNewSession}
            type="button"
          >
            Nouvelle session : effacer ce navigateur pour le groupe suivant
          </button>
        )}
      </>
    );

  // C4 to C7: Prof. Morel ends the story as they began it.
  if (isGuided) {
    const action =
      currentStage === "missing"
        ? { label: "Retour à l'évaluation", onClick: () => router.push("/evaluation") }
        : currentStage === "error"
          ? { label: "Réessayer", onClick: finish }
          : null;

    if (currentStage === "done" && closing === "reveal") {
      return (
        <HiddenPartsReveal
          onDone={() => {
            logReveal("end");
            goToClosing("goodbye");
          }}
          topBar={<StudyNavBar current={5} />}
        />
      );
    }

    return (
      <div className={STUDY_PAGE_CLASS}>
        <StudyNavBar current={5} />
        {currentStage === "sheet" ? (
          <SheetPause isGuided pause="post" onUnlock={finish} />
        ) : currentStage === "done" && closing === "interview" ? (
          <MentorStage
            actions={
              <ResearcherCodeForm
                onUnlock={() => {
                  logReveal("start");
                  goToClosing("reveal");
                }}
              />
            }
            key="interview"
            mood="happy"
            text="Merci ! Vos réponses sont enregistrées. Le chercheur va maintenant vous poser quelques questions. Ensuite, je vous montrerai les parties qui étaient cachées."
            title="Quelques questions pour finir"
          />
        ) : (
          <MentorStage
            actions={
              action ? (
                <button className={`${ink.button} ${ink.focus}`} onClick={action.onClick} type="button">
                  {action.label}
                </button>
              ) : currentStage === "done" ? (
                // For the researcher, once the session is saved.
                <button
                  className="text-[13px] font-medium text-[#5c4a3c] underline underline-offset-4"
                  onClick={startNewSession}
                  type="button"
                >
                  Nouvelle session : effacer ce navigateur pour le groupe suivant
                </button>
              ) : null
            }
            mood="happy"
            text={currentStage === null ? "Un instant…" : currentStage === "done" ? GOODBYE : MESSAGES[currentStage]}
            title={currentStage === "done" ? "Merci pour votre participation !" : "Activité terminée"}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex min-h-dvh w-full items-center justify-center overflow-hidden p-[40px] text-[#18181b] ${PAGE_BACKGROUND_CLASS}`}
    >
      <main
        className={`relative flex w-full ${
          currentStage === "sheet" ? "max-w-[960px]" : "max-w-[720px] items-center text-center"
        } flex-col gap-[18px] rounded-[24px] border border-[#dedee0] bg-white p-[44px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]`}
      >
        {content}
      </main>
    </div>
  );
}
