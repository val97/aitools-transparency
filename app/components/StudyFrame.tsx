"use client";

import { type ReactNode } from "react";
import { PAGE_BACKGROUND_CLASS } from "@/app/lib/uiStyle";
import { ink, sceneFontVariables } from "./sceneStyle";

// The step pages of the study (C4 to C7): the title and its line sit on the
// dig-site backdrop, the content in a cream panel with Prof. Morel's ink
// outline. Steps 2 and 3 share it so they look the same.
export const STUDY_PAGE_CLASS = `relative flex h-dvh w-full items-center justify-center overflow-hidden px-[clamp(20px,3.5vw,50px)] pb-[clamp(16px,4dvh,40px)] pt-[calc(52px+clamp(12px,2.5dvh,22px))] text-[#18181b] ${PAGE_BACKGROUND_CLASS} ${sceneFontVariables}`;

export function StudyFrame({
  children,
  fill = true,
  maxWidth = "max-w-[1351px]",
  panelClassName = "",
  text,
  title,
}: {
  children: ReactNode;
  // Whether the panel takes all the height left under the title.
  fill?: boolean;
  maxWidth?: string;
  panelClassName?: string;
  text?: ReactNode;
  title: string;
}) {
  return (
    <div
      className={`flex h-full max-h-full w-full ${maxWidth} flex-col gap-[clamp(10px,2dvh,18px)] ${fill ? "" : "justify-center"}`}
    >
      <header className="flex shrink-0 flex-col gap-[4px] text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.45)]">
        <h1 className="text-balance font-[family-name:var(--font-display)] text-[clamp(26px,2.4vw,36px)] font-extrabold leading-[1.1]">{title}</h1>
        {text && <p className="text-pretty text-[clamp(16px,1.25vw,18px)] leading-[1.45] text-white/90">{text}</p>}
      </header>
      <main
        className={`relative flex min-h-0 flex-col gap-[clamp(12px,2dvh,18px)] overflow-hidden rounded-[24px] bg-[#fffaf0] p-[clamp(16px,2.2vw,26px)] ${ink.panel} ${
          fill ? "flex-1" : ""
        } ${panelClassName}`}
      >
        {children}
      </main>
    </div>
  );
}

// The same panel alone, for a short message.
export function StudyPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <main
      className={`flex max-h-full w-full flex-col gap-[18px] overflow-auto rounded-[24px] bg-[#fffaf0] p-[clamp(18px,2.4vw,32px)] ${ink.panel} ${className}`}
    >
      {children}
    </main>
  );
}
