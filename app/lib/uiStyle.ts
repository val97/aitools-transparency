// Shared look for the adult version (adult-version branch).
//
// Two rules from the trial run:
// - Diet colours (carnivore violet, herbivore ochre) stay apart from right and
//   wrong (green and red), so a "Carnivore" label never reads as an error.
// - Anything that can be clicked has a blue outline and a hand cursor; static
//   labels (diet tags, OUI/NON in the tree, feature values) are flat and have
//   neither, so they never look like buttons.

export type Diet = "carnivore" | "herbivore";

export const DIET_COLORS: Record<Diet, { solid: string; text: string; tint: string; ring: string }> = {
  carnivore: { solid: "#6d3fc0", text: "#4c2a8a", tint: "#efe8fb", ring: "#d6c6f3" },
  herbivore: { solid: "#b5650d", text: "#7a4206", tint: "#fbefd9", ring: "#efd2a1" },
};

export const DIET_LABELS: Record<Diet, string> = {
  carnivore: "Carnivore",
  herbivore: "Herbivore",
};

export function asDiet(value: unknown): Diet {
  return String(value).toLowerCase() === "carnivore" ? "carnivore" : "herbivore";
}

// Right and wrong answers only.
export const RIGHT_COLOR = { text: "#0a7f38", tint: "#ecfdf3" };
export const WRONG_COLOR = { text: "#b42318", tint: "#fef0f0" };

// Clickable cards (tree questions on the Gini page, dinosaur cards).
export const CLICKABLE_CARD_CLASS =
  "cursor-pointer border-2 border-[#9cc3f5] transition hover:border-[#006fee] hover:shadow-[0_4px_14px_rgba(0,111,238,0.18)]";
export const SELECTED_CARD_CLASS = "border-2 border-[#006fee] bg-[#eaf3ff]";
export const STATIC_CARD_CLASS = "cursor-default border-2 border-transparent";

// The dig-site picture behind every step page (softened, see globals.css).
export const PAGE_BACKGROUND_CLASS = "page-backdrop";

// The start page's own picture.
export const HOME_BACKGROUND_CLASS = "home-backdrop";

// Navigation buttons.
export const PRIMARY_BUTTON_CLASS =
  "min-h-[40px] rounded-[22px] bg-[#006fee] px-[18px] text-[15px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-45";
export const SECONDARY_BUTTON_CLASS =
  "min-h-[40px] rounded-[22px] border border-[#c9c9cf] bg-white px-[18px] text-[15px] font-medium text-[#18181b]";
