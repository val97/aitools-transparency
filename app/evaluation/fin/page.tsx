"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { readEvaluationResponses } from "@/app/lib/evaluationResponses";
import { clearSessionData } from "@/app/lib/sessionReset";
import { PAGE_BACKGROUND_CLASS } from "@/app/lib/uiStyle";

const subscribeToStorage = () => () => {};
const getSavedResponsesSnapshot = () => readEvaluationResponses() !== null;
const getServerSavedResponsesSnapshot = () => null;

export default function EvaluationFinishedPage() {
  const router = useRouter();
  const hasSavedResponses = useSyncExternalStore(
    subscribeToStorage,
    getSavedResponsesSnapshot,
    getServerSavedResponsesSnapshot,
  );
  const startNewSession = () => {
    clearSessionData();
    router.push("/");
  };

  return (
    <div
      className={`relative flex min-h-dvh w-full items-center justify-center overflow-hidden p-[40px] text-[#18181b] ${PAGE_BACKGROUND_CLASS}`}
    >
      <main className="relative flex w-full max-w-[720px] flex-col items-center gap-[18px] rounded-[24px] border border-[#dedee0] bg-white p-[44px] text-center shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]">
        <p className="text-[16px] font-medium text-[#52525b]">Activité terminée</p>
        <h1 className="text-[36px] font-bold leading-[1.1] text-[#18181b]">Merci pour votre participation</h1>
        <p className="max-w-[540px] text-[18px] leading-[1.45] text-[#3f3f46]">
          {hasSavedResponses === true
            ? "Vos réponses ont été enregistrées. Vous pouvez fermer cette page."
            : hasSavedResponses === false
              ? "Aucun enregistrement trouvé. Revenez à l'évaluation pour enregistrer vos réponses."
              : "Vérification de la sauvegarde..."}
        </p>
        {hasSavedResponses === false && (
          <Button
            className="mt-[8px] min-h-[40px] rounded-[22px] bg-[#006fee] px-[18px] text-[15px] font-medium text-white"
            onPress={() => router.push("/evaluation")}
          >
            Retour à l&apos;évaluation
          </Button>
        )}
        {/* For the researcher, once the answers are on the server. */}
        {hasSavedResponses === true && (
          <button
            className="mt-[28px] text-[13px] font-medium text-[#71717a] underline underline-offset-4 hover:text-[#3f3f46]"
            onClick={startNewSession}
            type="button"
          >
            Nouvelle session : effacer ce navigateur pour le groupe suivant
          </button>
        )}
      </main>
    </div>
  );
}
