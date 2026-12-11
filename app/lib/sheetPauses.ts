import { type DinoDiet } from "@/app/lib/dinoLabels";

// The pauses for the paper sheets, and the dinosaurs of the prediction
// questions shown on them. Each person writes the answers on their own sheet;
// the app only records when a pause starts ("sheet_mid", "sheet_post"), when
// the dinosaurs are shown and when the researcher lets the group go on.

export type SheetPauseId = "mid" | "post";

// Typed by the researcher to leave a pause (also shown on the Vérification tab).
export const RESEARCHER_CODE = "2468";

export const SHEET_PAUSES: Record<SheetPauseId, { screen: string; sheet: string }> = {
  // After Run 1, before the activity.
  mid: { screen: "sheet_mid", sheet: "feuille 2" },
  // After the evaluation, before the thank-you page and the interview.
  post: { screen: "sheet_post", sheet: "feuille 3" },
};

export type ProbeId = "mystery" | "trex_jurassic" | "styracosaurus" | "parasaurolophus";

export type ProbeCard = {
  id: ProbeId;
  title: string;
  subtitle?: string;
  // The 4 features the program receives, written as in the CSV files.
  values: Record<string, string>;
  // A value changed on purpose: shown highlighted, with the real one.
  changed?: { feature: string; realValue: string };
  // What the program answers; the Vérification tab checks it with the tree.
  programAnswer: DinoDiet;
};

// Each card separates two ideas of how the program works.
export const PROBE_CARDS: Record<ProbeId, ProbeCard> = {
  // Does the program need to know the dinosaur, or does it use the values?
  // (Stegosaurus's values, without its name.)
  mystery: {
    id: "mystery",
    title: "Dinosaure mystère",
    subtitle: "Son nom n'est pas indiqué.",
    values: { bipède: "False", "longueur (m)": "9.0", "poids (kg)": "3000", période: "Jurassique supérieur" },
    programAnswer: "herbivore",
  },
  // What is known about T. rex, or its values? One value changed.
  trex_jurassic: {
    id: "trex_jurassic",
    title: "Tyrannosaurus",
    subtitle: "Imaginons qu'il ait vécu au Jurassique supérieur.",
    values: { bipède: "True", "longueur (m)": "12.0", "poids (kg)": "7000", période: "Jurassique supérieur" },
    changed: { feature: "période", realValue: "Crétacé supérieur" },
    programAnswer: "herbivore",
  },
  // Marked carnivore by mistake in the training data (really herbivore):
  // does the program follow the data, or "know" the truth?
  styracosaurus: {
    id: "styracosaurus",
    title: "Styracosaurus",
    values: { bipède: "False", "longueur (m)": "5.5", "poids (kg)": "2700", période: "Crétacé supérieur" },
    programAnswer: "carnivore",
  },
  // A new, well-known herbivore that the program calls carnivore: own
  // knowledge, or the program's questions? (Values like Lambeosaurus in df_test.)
  parasaurolophus: {
    id: "parasaurolophus",
    title: "Parasaurolophus",
    values: { bipède: "True", "longueur (m)": "9.5", "poids (kg)": "2500", période: "Crétacé supérieur" },
    programAnswer: "carnivore",
  },
};

// Same 4 dinosaurs at both pauses, in a different order (no card keeps its
// place). The sheets list them in this order.
export const PROBE_ORDER: Record<SheetPauseId, ProbeId[]> = {
  mid: ["mystery", "trex_jurassic", "styracosaurus", "parasaurolophus"],
  post: ["styracosaurus", "mystery", "parasaurolophus", "trex_jurassic"],
};
