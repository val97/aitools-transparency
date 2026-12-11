"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { SheetPause } from "@/app/components/SheetPause";
import { readEvaluationResponses } from "@/app/lib/evaluationResponses";
import { finishExperiment, hasExperimentEnded, submitExperimentCollection } from "@/app/lib/experimentCollection";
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

const subscribeToStorage = () => () => {};
// Where the session stands when the page opens (read once, in the browser).
const getOpeningStage = (): Stage =>
  readEvaluationResponses() === null ? "missing" : hasExperimentEnded() ? "done" : "sheet";
const getServerOpeningStage = () => null;

export default function EvaluationFinishedPage() {
  const router = useRouter();
  const openingStage = useSyncExternalStore(subscribeToStorage, getOpeningStage, getServerOpeningStage);
  const [stage, setStage] = useState<Stage | null>(null);
  const currentStage = stage ?? openingStage;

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
  const startNewSession = () => {
    clearSessionData();
    router.push("/");
  };

  return (
    <div
      className={`relative flex min-h-dvh w-full items-center justify-center overflow-hidden p-[40px] text-[#18181b] ${PAGE_BACKGROUND_CLASS}`}
    >
      <main
        className={`relative flex w-full ${
          currentStage === "sheet" ? "max-w-[960px]" : "max-w-[720px] items-center text-center"
        } flex-col gap-[18px] rounded-[24px] border border-[#dedee0] bg-white p-[44px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]`}
      >
        {currentStage === "sheet" ? (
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
        )}
      </main>
    </div>
  );
}
