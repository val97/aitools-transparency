// How one fact sheet became one row of the prepared data (C4 and C6, who see
// the table at step 2). Spinosaurus, because its sheet states all 4 values in
// words and matches the table; it was sorted by the team, so it is neither the
// mislabelled dinosaur nor the "mystery" card of the paper sheets. Used by the
// step 2 page and by the 2 -> 3 transition.

export const EXAMPLE_DINO = "Spinosaurus";
export const EXAMPLE_SHEET = "/dino_sheets/Spinosaurus.png";
export const SHEET_SIZE = { width: 1409, height: 2000 };

// C4 to C7 read another Styracosaurus sheet: the original says that it was a
// plant eater, so the team's wrong label could not be an honest mistake. This
// one only describes it (horns whose use is debated, a sharp beak), so either
// diet is possible. C1 to C3 keep the original.
const STUDY_SHEETS: Record<string, string> = { Styracosaurus: "/dino_sheets/Styracosaurus-ambigu.png" };

export const studySheetSrc = (name: string) => STUDY_SHEETS[name] ?? `/dino_sheets/${name}.png`;

export type Box = { x: number; y: number; width: number; height: number };

// The colour of each characteristic, the same on the example sheet and in the
// table, and where its value is written on the sheet, in pixels of the
// 1409 × 2000 image. No violet or ochre: those two only ever mean a diet.
export const FEATURE_SOURCES: Record<string, { color: string; fill: string; boxes: Box[] }> = {
  bipède: {
    color: "#0b4fa3",
    fill: "rgba(11,79,163,0.16)",
    boxes: [{ x: 554, y: 1174, width: 106, height: 42 }],
  },
  "longueur (m)": {
    color: "#2f7d32",
    fill: "rgba(47,125,50,0.16)",
    boxes: [{ x: 776, y: 1089, width: 151, height: 42 }],
  },
  "poids (kg)": {
    color: "#b0246a",
    fill: "rgba(176,36,106,0.14)",
    boxes: [
      { x: 1138, y: 1089, width: 86, height: 42 },
      { x: 101, y: 1132, width: 36, height: 42 },
    ],
  },
  période: {
    color: "#0b6b80",
    fill: "rgba(11,107,128,0.16)",
    boxes: [
      { x: 928, y: 640, width: 146, height: 52 },
      { x: 1068, y: 698, width: 112, height: 72 },
    ],
  },
};

export const percent = (value: number, total: number) => `${(value / total) * 100}%`;

// Step 1, C4 and C6: the words on each sheet the team relied on. They are
// highlighted on the sheet and quoted, word for word, beside it, above the
// team's reason. All 5 sheets to read have one, so a sheet without highlight
// is never a clue about the wrong label (Styracosaurus). Same pixels as above,
// one box per line of text. saysDiet: the words already say what it ate, so the
// team's reason is left out. Two other sheets keep theirs besides
// Styracosaurus, so having a reason is not a clue either.
export const SHEET_QUOTES: Record<string, { quote: string; saysDiet?: boolean; boxes: Box[] }> = {
  Tyrannosaurus: {
    quote: "peu de gens pouvaient rivaliser avec elle en combat rapproché",
    boxes: [
      { x: 556, y: 1137, width: 679, height: 44 },
      { x: 99, y: 1183, width: 291, height: 44 },
    ],
  },
  Stegosaurus: {
    quote: "dents spécialisées, alignées en rangées serrées, idéales pour le broyage",
    boxes: [
      { x: 1096, y: 1130, width: 95, height: 42 },
      { x: 99, y: 1173, width: 966, height: 42 },
    ],
  },
  Styracosaurus: {
    quote: "de longues cornes et un bec tranchant",
    boxes: [{ x: 433, y: 1046, width: 562, height: 42 }],
  },
  Utahraptor: {
    quote: "dinosaure carnivore",
    saysDiet: true,
    boxes: [{ x: 431, y: 1046, width: 320, height: 42 }],
  },
  Brachiosaurus: {
    quote: "son long cou pour atteindre des feuilles",
    saysDiet: true,
    boxes: [{ x: 447, y: 1088, width: 585, height: 42 }],
  },
};
