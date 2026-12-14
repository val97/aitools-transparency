"use client";

import { readExperimentCollection } from "@/app/lib/experimentCollection";
import { type ExperimentCondition } from "@/app/lib/experimentCondition";

// Prof. Morel's guidance: which conditions get it (the study conditions, C4
// to C7), and the "seen once per run" memory. The scene before step 4 is in
// BridgeScene.tsx.

export type BridgeStep = 2 | 3 | 4;

const GUIDED_CONDITIONS: ExperimentCondition[] = ["C4", "C5", "C6", "C7"];

const SEEN_STORAGE_KEY = "mobots:step-bridge-seen";

// The study conditions (C4 to C7) get the mentor, all four the same way.
export function isGuidedCondition(condition: ExperimentCondition | null): condition is ExperimentCondition {
  return condition !== null && GUIDED_CONDITIONS.includes(condition);
}

// A recap of each step (2 to 4), plus the mentor's first greeting at step 1.
// What a group has already seen this run: the greeting, a step transition,
// or a transition's question (answered).
export type GuidanceMoment = BridgeStep | "greeting" | `choice-${BridgeStep}`;

// Seen moments are remembered per run (keyed by the run's start time), so a
// recap or greeting shows once on arrival and not again when the instructions
// are reopened.
function readSeenSteps(): GuidanceMoment[] {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(SEEN_STORAGE_KEY) ?? "null") as {
      run?: string;
      steps?: GuidanceMoment[];
    } | null;

    return stored?.run === currentRun() && Array.isArray(stored.steps) ? stored.steps : [];
  } catch {
    return [];
  }
}

function currentRun() {
  return readExperimentCollection().StartTime ?? "";
}

export function hasSeenGuidance(step: GuidanceMoment) {
  if (typeof window === "undefined") {
    return true;
  }

  return readSeenSteps().includes(step);
}

export function markGuidanceSeen(step: GuidanceMoment) {
  if (typeof window === "undefined") {
    return;
  }

  const steps = readSeenSteps();

  if (!steps.includes(step)) {
    window.sessionStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify({ run: currentRun(), steps: [...steps, step] }));
  }
}
