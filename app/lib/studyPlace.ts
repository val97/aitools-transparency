import { readExperimentCollection } from "./experimentCollection";

// Where a group is inside a step (C4 to C7), so that a reload brings them back to
// the same sheet, page or dinosaur. Kept for the current run only; the key starts
// with "mobots:", so sessionReset.ts clears it for the next group.
const PLACE_STORAGE_KEY = "mobots:study-place";

type PlaceValues = {
  // Step 1: how many sheets are read, and the notes.
  sheetsRead: number;
  sheetNotes: string;
  // Step 3: set once the answers are open.
  modelPage: "guess" | "gini" | "rules" | "answers";
  firstQuestion: string;
  hasSeenAllAnswers: boolean;
  // What they are typing about the inside of the program, until they send it.
  insideDraft: string;
  // Step 4: the page, and how many real diets are turned over.
  evalPage: "cards" | "accuracy" | "reflection";
  evalRevealed: number;
  // Step 4: the numbers of their last check, and how many checks they made.
  evalInputs: Record<"correct" | "wrong" | "total" | "accuracy", string>;
  evalAttempts: number;
  // After the session is saved: the interview, the reveal or the goodbye.
  closing: "interview" | "reveal" | "goodbye";
};

function readAll(): Partial<PlaceValues> {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const stored = JSON.parse(window.sessionStorage.getItem(PLACE_STORAGE_KEY) ?? "null") as {
      run?: string;
      values?: Partial<PlaceValues>;
    } | null;

    return stored?.values && stored.run === (readExperimentCollection().StartTime ?? "") ? stored.values : {};
  } catch {
    return {};
  }
}

export function readPlace<Key extends keyof PlaceValues>(key: Key): PlaceValues[Key] | undefined {
  return readAll()[key];
}

export function savePlace<Key extends keyof PlaceValues>(key: Key, value: PlaceValues[Key]) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      PLACE_STORAGE_KEY,
      JSON.stringify({ run: readExperimentCollection().StartTime ?? "", values: { ...readAll(), [key]: value } }),
    );
  } catch {
    // Storage full or blocked: only the place after a reload is lost.
  }
}
