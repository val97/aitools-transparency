import { Baloo_2, Lexend } from "next/font/google";

// Prof. Morel's look (C4 to C7), "encre": everything that belongs to the
// mentor has a dark ink outline with a printed drop shadow on warm cream, the
// same frame the step pages get. Fonts are self-hosted by
// next/font.

const lexend = Lexend({ subsets: ["latin"], variable: "--font-scene", display: "swap" });
const baloo = Baloo_2({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display", display: "swap" });

// The font variables alone, for a piece that keeps the page's own text font.
export const sceneFontVariables = `${lexend.variable} ${baloo.variable}`;

// Put on the root of anything drawn in the mentor's style.
export const sceneFontClassName = `${sceneFontVariables} font-[family-name:var(--font-scene)]`;

export const INK = "#2b1d14";

export const ink = {
  // An outlined piece (board, bubble, chip) with its printed drop shadow.
  panel: "border-[3px] border-[#2b1d14] shadow-[0_6px_0_#2b1d14]",
  // The main action: blue, outlined, pressed down on click.
  button:
    "min-h-[48px] rounded-full border-[3px] border-[#2b1d14] bg-[#0b5fc4] px-[22px] text-[17px] font-semibold text-white shadow-[0_4px_0_#2b1d14] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_#2b1d14] data-[disabled=true]:border-[#c9bba8] data-[disabled=true]:bg-[#efe6d8] data-[disabled=true]:text-[#5c4a3c] data-[disabled=true]:opacity-100 data-[disabled=true]:shadow-none",
  secondaryButton:
    "min-h-[48px] rounded-full border-[3px] border-[#2b1d14] bg-white px-[18px] text-[16px] font-semibold text-[#2b1d14] shadow-[0_4px_0_#2b1d14] active:translate-y-[3px] active:shadow-[0_1px_0_#2b1d14]",
  focus: "focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#0b5fc4]",
  // The mentor's name above what he says.
  name: "font-[family-name:var(--font-display)] text-[16px] font-extrabold tracking-[0.04em] text-[#a3541c]",
  // A title on the board.
  title: "font-[family-name:var(--font-display)] font-extrabold text-[#2b1d14]",
  // A note under a title, or a label above a list.
  note: "text-[16px] font-medium text-[#5c4a3c]",
  // Something to tap on the board while a question is open.
  tap: "border-[2.5px] border-dashed border-[#0b5fc4] bg-[#eef5ff] text-[#0b4fa3] hover:bg-[#dcebff]",
};
