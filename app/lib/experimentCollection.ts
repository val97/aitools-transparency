"use client";

import { readDinoLabels, type DinoLabelMap } from "@/app/lib/dinoLabels";
import { isModelOpen, readExperimentCondition, type ExperimentCondition } from "@/app/lib/experimentCondition";
import { readSelectedFeatures } from "@/app/lib/featureSelectionState";
import { type IdentificationGroup, type IdentificationKey } from "@/app/components/key";

export type FeatureTypeAttempts = Record<number, Record<string, string>>;
// One line per screen reached and per key click, to see where groups get
// stuck (scripts/timings.mjs turns it into minutes per screen). The action
// names are listed in the README ("What the session data logs").
export type TimeLogEntry = { at: string; type: "screen" | "action"; name: string };
// C4 to C7: the features ticked on the guess page and the one picked as the
// most important, as they were when the group left the page.
export type FeatureGuessAnswer = { features: string[]; mostImportant: string };
export type TrainedTreeNode = string | Record<string, { yes: TrainedTreeNode; no: TrainedTreeNode }>;

export type Run1Card = { nom: string; programAnswer: string; correctGroup: string };

// Run1* fields: the black-box warm-up, identical for every condition. Every
// other step field belongs to Run 2 (the activity itself).
export type ExperimentCollection = {
  StartTime: string | null;
  UserIDs: string[];
  GroupNb: number | null;
  Condition: ExperimentCondition | null;
  Run1StartTime: string | null;
  Run1Features: string[] | null;
  Run1Cards: Run1Card[] | null;
  Run1EndTime: string | null;
  Run2StartTime: string | null;
  DLStartTime: string | null;
  DataLabels: DinoLabelMap | null;
  DataLabellingNotes: string;
  DLEndTime: string | null;
  FSStartTime: string | null;
  SelectedFeatures: string[] | null;
  FeatureTypes: FeatureTypeAttempts | null;
  FeatureSelectionReason: string;
  FeatureImportanceOrder: string;
  FSEndTime: string | null;
  ModelStartTime: string | null;
  TrainedTree: TrainedTreeNode | null;
  BBModellingAnswers: string | null;
  FeatureGuess: FeatureGuessAnswer | null;
  ModelTrainingAccuracyPercent: number | null;
  ModelEndTime: string | null;
  EvalStartTime: string | null;
  AccuracyAttempts: number;
  ModelTestingAccuracyPercent: number | null;
  PerfSatisfactionAnswer: string;
  ImprovementsAnswer: string;
  EvalEndTime: string | null;
  TimeLog: TimeLogEntry[];
};

const EXPERIMENT_COLLECTION_STORAGE_KEY = "mobots:experiment-collection";
const EXPERIMENT_COLLECTION_CHANGE_EVENT = "mobots:experiment-collection-change";

function now() {
  return new Date().toISOString();
}

function emptyCollection(): ExperimentCollection {
  return {
    StartTime: null,
    UserIDs: [],
    GroupNb: null,
    Condition: null,
    Run1StartTime: null,
    Run1Features: null,
    Run1Cards: null,
    Run1EndTime: null,
    Run2StartTime: null,
    DLStartTime: null,
    DataLabels: null,
    DataLabellingNotes: "",
    DLEndTime: null,
    FSStartTime: null,
    SelectedFeatures: null,
    FeatureTypes: null,
    FeatureSelectionReason: "",
    FeatureImportanceOrder: "",
    FSEndTime: null,
    ModelStartTime: null,
    TrainedTree: null,
    BBModellingAnswers: null,
    FeatureGuess: null,
    ModelTrainingAccuracyPercent: null,
    ModelEndTime: null,
    EvalStartTime: null,
    AccuracyAttempts: 0,
    ModelTestingAccuracyPercent: null,
    PerfSatisfactionAnswer: "",
    ImprovementsAnswer: "",
    EvalEndTime: null,
    TimeLog: [],
  };
}

function groupToNumber(group: IdentificationGroup) {
  return typeof group === "number" ? group : 0;
}

function normalizeCollection(value: unknown): ExperimentCollection {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return emptyCollection();
  }

  const candidate = value as Partial<ExperimentCollection> & { EvalAnswers?: unknown };
  const collection = {
    ...emptyCollection(),
    ...candidate,
  };
  const legacyEvalAnswers = candidate.EvalAnswers;

  if (
    typeof legacyEvalAnswers === "string" &&
    collection.PerfSatisfactionAnswer === "" &&
    collection.ImprovementsAnswer === ""
  ) {
    const answerSections = legacyEvalAnswers.split(/\n\n+/);

    collection.PerfSatisfactionAnswer = answerSections[0]?.split("\n").slice(1).join("\n") ?? "";
    collection.ImprovementsAnswer = answerSections[1]?.split("\n").slice(1).join("\n") ?? "";
  }

  return {
    ...collection,
  };
}

export function readExperimentCollection(): ExperimentCollection {
  if (typeof window === "undefined") {
    return emptyCollection();
  }

  try {
    return normalizeCollection(
      JSON.parse(window.localStorage.getItem(EXPERIMENT_COLLECTION_STORAGE_KEY) ?? "null"),
    );
  } catch {
    return emptyCollection();
  }
}

export function updateExperimentCollection(
  updater: (currentCollection: ExperimentCollection) => ExperimentCollection,
) {
  if (typeof window === "undefined") {
    return;
  }

  const nextCollection = updater(readExperimentCollection());
  window.localStorage.setItem(EXPERIMENT_COLLECTION_STORAGE_KEY, JSON.stringify(nextCollection));
  window.dispatchEvent(new Event(EXPERIMENT_COLLECTION_CHANGE_EVENT));
}

export function startExperiment({
  condition,
  group,
  keys,
}: {
  condition: ExperimentCondition;
  group: IdentificationGroup;
  keys: IdentificationKey[];
}) {
  updateExperimentCollection(() => ({
    ...emptyCollection(),
    StartTime: now(),
    UserIDs: keys.map(String),
    GroupNb: groupToNumber(group),
    Condition: condition,
  }));
}

function appendTimeLog(type: TimeLogEntry["type"], name: string) {
  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    TimeLog: [...currentCollection.TimeLog, { at: now(), type, name }],
  }));
}

// Sends the collection so far; the server overwrites the session's file, so
// groups that never reach the end still leave their data.
async function saveProgress() {
  const collection = readExperimentCollection();

  if (!collection.Condition) {
    return;
  }

  try {
    await fetch("/api/experiment/collection?partial=1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(collection),
    });
  } catch {
    // The final save at the end of the evaluation retries everything.
  }
}

export function logScreen(name: string) {
  const lastScreen = readExperimentCollection().TimeLog.findLast((entry) => entry.type === "screen");

  // Re-renders and React's double effects would log the same screen twice.
  if (lastScreen?.name === name) {
    return;
  }

  appendTimeLog("screen", name);
  void saveProgress();
}

// skipRepeat drops an entry identical to the previous one: for actions logged
// from an effect, which React runs twice in development.
export function logAction(name: string, { skipRepeat = false } = {}) {
  if (skipRepeat && readExperimentCollection().TimeLog.at(-1)?.name === name) {
    return;
  }

  appendTimeLog("action", name);
}

// A column sorted in a C4-C7 table: "sort:<table>:<column>:ascending|descending".
// Called before the table updates its sort, with the sort it has now.
export function logSort(table: string, column: string, currentSort: { column: string; direction: string } | null) {
  const direction = currentSort?.column === column && currentSort.direction === "ascending" ? "descending" : "ascending";

  logAction(`sort:${table}:${column}:${direction}`);
}

export function markCollectionStepStart(step: "DL" | "FS" | "Model" | "Eval") {
  const key = `${step}StartTime` as keyof ExperimentCollection;

  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    [key]: currentCollection[key] ?? now(),
  }));
}

export function markRun1Start() {
  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    Run1StartTime: currentCollection.Run1StartTime ?? now(),
  }));
}

export function saveRun1End(cards: Run1Card[], features: string[]) {
  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    Run1Features: features,
    Run1Cards: cards,
    Run1EndTime: now(),
  }));
}

export function markRun2Start() {
  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    Run2StartTime: currentCollection.Run2StartTime ?? now(),
  }));
}

export function saveDataLabellingEnd(notes: string, labels: DinoLabelMap = readDinoLabels()) {
  const condition = readExperimentCondition();

  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    Condition: currentCollection.Condition ?? condition,
    DataLabels: condition === "C3" ? null : labels,
    DataLabellingNotes: notes,
    DLEndTime: now(),
  }));
}

export function saveFeatureSelectionEnd({
  selectedFeatures,
  featureTypes,
  featureSelectionReason,
  featureImportanceOrder,
}: {
  selectedFeatures?: string[];
  featureTypes?: FeatureTypeAttempts;
  featureSelectionReason?: string;
  featureImportanceOrder?: string;
}) {
  const condition = readExperimentCondition();

  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    Condition: currentCollection.Condition ?? condition,
    SelectedFeatures: condition === "C3" ? null : selectedFeatures ?? readSelectedFeatures(),
    FeatureTypes: condition === "C3" ? featureTypes ?? currentCollection.FeatureTypes : null,
    FeatureSelectionReason: featureSelectionReason ?? currentCollection.FeatureSelectionReason,
    FeatureImportanceOrder: featureImportanceOrder ?? currentCollection.FeatureImportanceOrder,
    FSEndTime: now(),
  }));
}

export function saveFeatureTypeAttempt(attemptNumber: number, selectedTypes: Record<string, string | undefined>) {
  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    FeatureTypes: {
      ...(currentCollection.FeatureTypes ?? {}),
      [attemptNumber]: Object.fromEntries(
        Object.entries(selectedTypes).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
      ),
    },
  }));
}

export function saveTrainedTree(trainedTree: TrainedTreeNode | null) {
  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    TrainedTree: isModelOpen(currentCollection.Condition) ? trainedTree : null,
  }));
}

// C4 to C7: what the group thinks happens inside the program, saved as soon as
// they move on, before they see more of it.
export function saveInsideAnswer(answer: string) {
  updateExperimentCollection((currentCollection) => ({ ...currentCollection, BBModellingAnswers: answer }));
}

export function saveModelEnd(
  blackBoxAnswers: string | null,
  modelTrainingAccuracyPercent: number | null = null,
  featureGuess: FeatureGuessAnswer | null = null,
) {
  const condition = readExperimentCondition();

  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    TrainedTree: isModelOpen(condition) ? currentCollection.TrainedTree : null,
    BBModellingAnswers: blackBoxAnswers,
    FeatureGuess: featureGuess,
    ModelTrainingAccuracyPercent: modelTrainingAccuracyPercent,
    ModelEndTime: now(),
  }));
}

export function saveEvaluationEnd({
  accuracyAttempts,
  modelTrainingAccuracyPercent,
  modelTestingAccuracyPercent,
  perfSatisfactionAnswer,
  improvementsAnswer,
}: {
  accuracyAttempts: number;
  modelTrainingAccuracyPercent?: number | null;
  modelTestingAccuracyPercent: number | null;
  perfSatisfactionAnswer: string;
  improvementsAnswer: string;
}) {
  updateExperimentCollection((currentCollection) => ({
    ...currentCollection,
    AccuracyAttempts: accuracyAttempts,
    ModelTrainingAccuracyPercent:
      currentCollection.ModelTrainingAccuracyPercent ?? modelTrainingAccuracyPercent ?? null,
    ModelTestingAccuracyPercent: modelTestingAccuracyPercent,
    PerfSatisfactionAnswer: perfSatisfactionAnswer,
    ImprovementsAnswer: improvementsAnswer,
    EvalEndTime: now(),
  }));
}

const isEndEntry = (entry: TimeLogEntry) => entry.type === "screen" && entry.name === "end";

// The researcher closed the last sheet pause: the session is over. The "end"
// screen is logged once, even if saving has to be retried.
export function finishExperiment() {
  updateExperimentCollection((currentCollection) =>
    currentCollection.TimeLog.some(isEndEntry)
      ? currentCollection
      : { ...currentCollection, TimeLog: [...currentCollection.TimeLog, { at: now(), type: "screen", name: "end" }] },
  );
}

export function hasExperimentEnded() {
  return readExperimentCollection().TimeLog.some(isEndEntry);
}

// partial: replaces the session's file only. The final save (at the very
// end) also adds the session to collections.jsonl, once.
export async function submitExperimentCollection({ partial = false } = {}) {
  const collection = readExperimentCollection();
  const response = await fetch(`/api/experiment/collection${partial ? "?partial=1" : ""}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(collection),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? "Impossible de sauvegarder les données de l'expérience.");
  }

  return response.json();
}
