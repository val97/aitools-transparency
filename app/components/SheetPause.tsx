"use client";

import { type FormEvent, useLayoutEffect, useState } from "react";
import { logAction, logScreen } from "@/app/lib/experimentCollection";
import { PREPARED_FEATURES } from "@/app/lib/fixedData";
import {
  PROBE_CARDS,
  PROBE_ORDER,
  RESEARCHER_CODE,
  SHEET_PAUSES,
  type ProbeCard,
  type SheetPauseId,
} from "@/app/lib/sheetPauses";
import { MentorStage } from "@/app/components/MentorStage";
import { ink } from "@/app/components/sceneStyle";
import { displayFeatureValue, splitFeatureName } from "@/app/modelling/ModelReveal";

// A pause for the paper sheet: each person fills in their own sheet, the
// dinosaurs of the prediction questions appear when the sheet asks for them
// (so they do not prime the earlier questions), and only the researcher's code
// lets the group go on. Settings and dinosaurs: app/lib/sheetPauses.ts.

function ProbeCardView({ card, number }: { card: ProbeCard; number: number }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4" data-probe={card.id}>
      <div className="flex items-start gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-bold text-white">
          {number}
        </span>
        <div>
          <h3 className="text-lg font-bold leading-tight text-zinc-900">{card.title}</h3>
          {card.subtitle ? <p className="text-sm text-zinc-600">{card.subtitle}</p> : null}
        </div>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
        {PREPARED_FEATURES.map((feature) => {
          const realValue = card.changed?.feature === feature ? card.changed.realValue : null;

          return (
            <div className="contents" key={feature}>
              <dt className="text-zinc-500">{splitFeatureName(feature).name}</dt>
              <dd className="font-semibold text-zinc-900">
                <span className={realValue === null ? "" : "rounded bg-amber-100 px-1.5"}>
                  {displayFeatureValue(feature, card.values[feature])}
                </span>
                {realValue === null ? null : (
                  <span className="block text-[13px] font-normal text-amber-800">
                    en vrai : {displayFeatureValue(feature, realValue)}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </article>
  );
}

// The same card in Prof. Morel's ink style (C4 to C7).
function GuidedProbeCard({ card, number }: { card: ProbeCard; number: number }) {
  return (
    <article
      className="flex flex-col gap-[4px] rounded-[18px] border-[3px] border-[#2b1d14] bg-white px-[14px] py-[7px] text-[#2b1d14] shadow-[0_5px_0_#2b1d14]"
      data-probe={card.id}
    >
      <div className="flex items-center gap-[10px]">
        <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-[#2b1d14] font-[family-name:var(--font-display)] text-[16px] font-extrabold text-[#fffaf0]">
          {number}
        </span>
        <div className="min-w-0 leading-[1.2]">
          <h2 className="text-[17px] font-semibold">{card.title}</h2>
          {card.subtitle && <p className="text-[13px] text-[#5c4a3c]">{card.subtitle}</p>}
        </div>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-[14px] text-[15px] leading-[1.4]">
        {PREPARED_FEATURES.map((feature) => {
          const realValue = card.changed?.feature === feature ? card.changed.realValue : null;

          return (
            <div className="contents" key={feature}>
              <dt className="text-[#5c4a3c]">{splitFeatureName(feature).name}</dt>
              <dd className="font-semibold">
                <span className={realValue === null ? "" : "whitespace-nowrap rounded bg-[#ffe2a8] px-[6px]"}>
                  {displayFeatureValue(feature, card.values[feature])}
                </span>
                {realValue !== null && (
                  <span className="block text-[13px] font-normal leading-[1.3] text-[#7a4206]">
                    en vrai : {displayFeatureValue(feature, realValue)}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </article>
  );
}

// Only the researcher's code lets the group go on; goes in Prof. Morel's bubble
// (C4 to C7).
export function ResearcherCodeForm({ onUnlock }: { onUnlock: () => void }) {
  const [code, setCode] = useState("");
  const [isCodeWrong, setIsCodeWrong] = useState(false);

  const unlock = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (code.trim() === RESEARCHER_CODE) {
      onUnlock();
      return;
    }

    setIsCodeWrong(true);
    setCode("");
  };

  return (
    <form className="flex flex-wrap items-center gap-[10px] text-[15px] text-[#5c4a3c]" onSubmit={unlock}>
      <span role="status">
        {isCodeWrong ? (
          <strong className="text-[#a3231a]">Code incorrect.</strong>
        ) : (
          "Le chercheur vous dira quand continuer."
        )}
      </span>
      <input
        aria-label="Code du chercheur"
        autoComplete="off"
        className={`h-[44px] w-[92px] rounded-full border-[2.5px] border-[#2b1d14] bg-white px-[16px] text-[#2b1d14] ${ink.focus}`}
        inputMode="numeric"
        onChange={(event) => {
          setCode(event.target.value);
          setIsCodeWrong(false);
        }}
        placeholder="Code"
        type="password"
        value={code}
      />
      <button className={`${ink.secondaryButton} ${ink.focus}`} type="submit">
        Continuer
      </button>
    </form>
  );
}

export function SheetPause({
  pause,
  onUnlock,
  isGuided = false,
}: {
  pause: SheetPauseId;
  onUnlock: () => void;
  // C4 to C7: Prof. Morel asks for the sheet, as in the scenes.
  isGuided?: boolean;
}) {
  const { screen, sheet } = SHEET_PAUSES[pause];
  const [areDinosaursShown, setAreDinosaursShown] = useState(false);
  const [code, setCode] = useState("");
  const [isCodeWrong, setIsCodeWrong] = useState(false);

  // The time on the sheet runs from this screen to "<screen>:unlocked".
  useLayoutEffect(() => {
    logScreen(screen);
  }, [screen]);

  const showDinosaurs = () => {
    logAction(`${screen}:dinosaurs_shown`);
    setAreDinosaursShown(true);
  };
  const unlock = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (code.trim() !== RESEARCHER_CODE) {
      setIsCodeWrong(true);
      setCode("");
      return;
    }

    logAction(`${screen}:unlocked`);
    onUnlock();
  };

  if (isGuided) {
    return (
      <MentorStage
        actions={
          <ResearcherCodeForm
            onUnlock={() => {
              logAction(`${screen}:unlocked`);
              onUnlock();
            }}
          />
        }
        board={
          areDinosaursShown ? (
            <section aria-label="Dinosaures de la feuille" className="grid grid-cols-2 gap-x-[16px] gap-y-[12px]">
              {PROBE_ORDER[pause].map((id, index) => (
                <GuidedProbeCard card={PROBE_CARDS[id]} key={id} number={index + 1} />
              ))}
            </section>
          ) : (
            <div className="flex flex-col items-center gap-[18px] text-center">
              <p className="text-[clamp(18px,1.5vw,22px)] text-[#2b1d14]">
                Quand la feuille vous demande de regarder l&apos;écran, cliquez ici :
              </p>
              <button className={`${ink.button} ${ink.focus}`} onClick={showDinosaurs} type="button">
                Afficher les dinosaures
              </button>
            </div>
          )
        }
        text={
          areDinosaursShown
            ? "Pour chaque dinosaure : que va répondre le programme ? Répondez sur votre feuille."
            : `On fait une pause. Chaque personne remplit maintenant sa propre ${sheet}.`
        }
        title={`Pause : ${sheet}`}
      />
    );
  }

  return (
    <div className="flex w-full flex-col gap-6" data-sheet-pause={pause}>
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Pause</p>
        <h2 className="text-3xl font-bold first-letter:uppercase">{sheet}</h2>
        <p className="text-lg text-zinc-600">Chaque personne remplit maintenant sa propre {sheet}.</p>
      </div>

      {areDinosaursShown ? (
        <section className="flex flex-col gap-3" aria-label="Dinosaures de la feuille">
          <p className="text-center text-lg font-semibold text-zinc-900">
            Pour chaque dinosaure : que va répondre le programme ? Répondez sur votre feuille.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {PROBE_ORDER[pause].map((id, index) => (
              <ProbeCardView card={PROBE_CARDS[id]} key={id} number={index + 1} />
            ))}
          </div>
        </section>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-zinc-50 px-6 py-5 text-center">
          <p className="text-zinc-700">Quand la feuille vous demande de regarder l&apos;écran, cliquez ici :</p>
          <button
            className="rounded-full bg-[#006fee] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0059c9]"
            onClick={showDinosaurs}
            type="button"
          >
            Afficher les dinosaures
          </button>
        </div>
      )}

      <form
        className="flex flex-wrap items-center justify-center gap-3 border-t border-zinc-200 pt-4 text-sm text-zinc-500"
        onSubmit={unlock}
      >
        <span>Le chercheur vous dira quand continuer.</span>
        <label className="flex items-center gap-2">
          <span className="sr-only">Code du chercheur</span>
          <input
            autoComplete="off"
            className="w-24 rounded-lg border border-zinc-300 px-3 py-1.5 text-zinc-900"
            inputMode="numeric"
            onChange={(event) => {
              setCode(event.target.value);
              setIsCodeWrong(false);
            }}
            placeholder="Code"
            type="password"
            value={code}
          />
        </label>
        <button
          className="rounded-full border border-zinc-300 px-4 py-1.5 font-semibold text-zinc-700 transition hover:border-zinc-500"
          type="submit"
        >
          Continuer
        </button>
        {isCodeWrong ? <span className="font-medium text-red-600">Code incorrect.</span> : null}
      </form>
    </div>
  );
}
