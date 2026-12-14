"use client";

import { type ReactNode } from "react";
import { FiCheck } from "react-icons/fi";
import { MentorPortrait } from "./Mentor";
import { ink, sceneFontClassName } from "./sceneStyle";
import { STEP_NAMES } from "./StepVisuals";

// The bar across the top of every screen in C4 to C7, step pages and Prof.
// Morel's scenes alike, so it never moves between the two. It holds what the
// pages used to repeat above their titles: the 4 steps, the current one, and
// the part of the step ("Partie 2 sur 3"). On the pages it also opens the
// step's instructions again, as the mission chip did.

export const STUDY_NAV_HEIGHT = 52;

export function StudyNavBar({
  current,
  progress,
  onShowInstructions,
}: {
  current: number;
  progress?: string;
  // Left out in the scenes, which are the instructions themselves.
  onShowInstructions?: () => void;
}) {
  return (
    <nav
      aria-label="Progression de l'activité"
      className={`fixed inset-x-0 top-0 z-40 grid grid-cols-[minmax(max-content,1fr)_auto_minmax(0,1fr)] items-center gap-[12px] border-b-[3px] border-[#2b1d14] bg-[#fffaf0] px-[16px] text-[#2b1d14] ${sceneFontClassName}`}
      style={{ height: STUDY_NAV_HEIGHT }}
    >
      <div className="flex items-center">
        {onShowInstructions && (
          <button
            aria-label="Revoir les consignes de l'étape"
            className={`flex h-[36px] items-center gap-[8px] rounded-full border-[2.5px] border-[#2b1d14] bg-white pl-[2px] pr-[12px] text-[14px] font-semibold shadow-[0_3px_0_#2b1d14] transition hover:bg-[#fff3d6] active:translate-y-[2px] active:shadow-[0_1px_0_#2b1d14] ${ink.focus}`}
            onClick={onShowInstructions}
            type="button"
          >
            <MentorPortrait size={28} />
            Consignes
          </button>
        )}
      </div>

      <ol aria-label="Les 4 étapes de l'activité" className="flex items-center gap-[4px]">
        {STEP_NAMES.map((label, index) => {
          const stepNumber = index + 1;
          const isDone = stepNumber < current;
          const isCurrent = stepNumber === current;

          return (
            <li className="flex items-center gap-[4px]" key={label}>
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={`h-[2px] w-[18px] ${isDone || isCurrent ? "bg-[#2b1d14]" : "bg-[#c9bba8]"}`}
                />
              )}
              <span
                aria-current={isCurrent ? "step" : undefined}
                title={label}
                className={`flex items-center gap-[7px] whitespace-nowrap rounded-full py-[4px] pl-[4px] text-[14px] font-medium ${
                  isCurrent ? "pr-[12px]" : "pr-[4px] min-[1400px]:pr-[12px]"
                } ${isCurrent ? "bg-[#2b1d14] text-[#fffaf0]" : isDone ? "text-[#2b1d14]" : "text-[#6b5844]"}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold ${
                    isCurrent
                      ? "border-[#f0b35a] bg-[#f0b35a] text-[#2b1d14]"
                      : isDone
                        ? "border-[#2f7a42] bg-[#2f7a42] text-white"
                        : "border-[#c9bba8] text-[#6b5844]"
                  }`}
                >
                  {isDone ? <FiCheck /> : stepNumber}
                </span>
                <span className="sr-only">
                  {isDone ? "Terminée : " : isCurrent ? "Étape actuelle : " : "À venir : "}
                </span>
                {/* On narrower screens only the current step keeps its name. */}
                <span className={isCurrent ? "" : "sr-only min-[1400px]:not-sr-only"}>{label}</span>
                {isCurrent && progress && <span className="font-semibold text-[#f0b35a] max-[759px]:sr-only">· {progress}</span>}
              </span>
            </li>
          );
        })}
      </ol>

      <div aria-hidden="true" />
    </nav>
  );
}

// The same bar for the screens before step 1 (warm-up, pause, presentation):
// no steps yet, as their names would hint at how the program is made.
export function StudyStartBar({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 grid grid-cols-[1fr_auto_1fr] items-center gap-[12px] border-b-[3px] border-[#2b1d14] bg-[#fffaf0] px-[16px] text-[#2b1d14] ${sceneFontClassName}`}
      style={{ height: STUDY_NAV_HEIGHT }}
    >
      <div aria-hidden="true" />
      <p className="rounded-full bg-[#2b1d14] px-[14px] py-[5px] text-[14px] font-medium text-[#fffaf0]">{label}</p>
      <div className="flex min-w-0 justify-end text-[13px]">{children}</div>
    </header>
  );
}
