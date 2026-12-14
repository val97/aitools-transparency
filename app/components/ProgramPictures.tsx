import { GoGear } from "react-icons/go";

// The closed program, what goes in and the arrow between them, drawn the same
// way everywhere in C4 to C7: the opening, the warm-up, the instructions,
// training part 2 and the evaluation.

export function FlowArrow({ isOn, className = "" }: { isOn: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`h-[26px] w-[18px] shrink-0 transition-colors ${className} ${isOn ? "text-[#006fee]" : "text-[#8a7a6c]"}`}
      fill="none"
      viewBox="0 0 16 28"
    >
      <path
        d="M8 1v24M2 19l6 7 6-7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  );
}

const GEAR_PLACES = [
  "left-[10px] top-[10px]",
  "right-[10px] top-[10px]",
  "bottom-[10px] left-[10px]",
  "bottom-[10px] right-[10px]",
];

// The closed program; its gears turn while it works on a dinosaur.
export function ProgramBox({ isRunning, large = false }: { isRunning: boolean; large?: boolean }) {
  return (
    <article
      className={`relative flex ${large ? "h-[clamp(156px,29dvh,320px)] w-full" : "h-[104px] w-[250px]"} shrink-0 flex-col items-center justify-center rounded-[20px] border-[2px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)] transition-colors ${
        isRunning ? "border-[#006fee]" : "border-transparent"
      }`}
    >
      {GEAR_PLACES.map((place) => (
        <GoGear
          key={place}
          aria-hidden="true"
          className={`absolute ${large ? "size-[28px]" : "size-[20px]"} ${place} ${isRunning ? "animate-spin text-[#006fee]" : "text-[#18181b]"}`}
        />
      ))}
      <h2 className={`${large ? "text-[clamp(28px,2.3vw,42px)]" : "text-[22px]"} font-bold text-black`}>Programme</h2>
    </article>
  );
}

// A dinosaur's sheet, recognisable from the real ones in step 1 (title band,
// periods, text) but unreadable: the real text says what the dinosaur ate.
export function BlankSheet({ name }: { name: string }) {
  return (
    <div className="@container -mx-[clamp(14px,1.5vw,24px)] flex h-full flex-col justify-between bg-[#f7f5f1] py-[clamp(14px,2.4dvh,26px)]">
      <p className="mr-[7%] truncate rounded-r-full bg-[#b3aaa4] py-[clamp(6px,1.2dvh,14px)] pl-[clamp(14px,1.5vw,24px)] pr-[10px] text-[clamp(15px,7.8cqw,34px)] font-bold">
        {name}
      </p>
      <div aria-hidden="true" className="flex flex-col gap-[clamp(8px,1.5dvh,16px)] px-[clamp(14px,1.5vw,24px)]">
        <div className="grid grid-cols-3 gap-[10px]">
          {["#c98a86", "#d3a655", "#a8c66a"].map((color) => (
            <span className="h-[6px] rounded-full" key={color} style={{ backgroundColor: color }} />
          ))}
        </div>
        {["w-full", "w-[94%]", "w-[60%]"].map((width) => (
          <span className={`h-[6px] rounded-full bg-[#d5cfc7] ${width}`} key={width} />
        ))}
      </div>
    </div>
  );
}
