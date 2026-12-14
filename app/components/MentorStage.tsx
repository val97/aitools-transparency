"use client";

import { type ReactNode } from "react";
import { MentorCharacter, type MentorMood } from "./Mentor";
import { frenchSpacing, SpeechBubble } from "./MentorScene";
import { ink, sceneFontClassName } from "./sceneStyle";

// A page Prof. Morel presents without lines to click through (the paper-sheet
// pauses and the thank-you page, C4 to C7): laid out like the scenes, with the
// mentor on the right of the board, or centre stage when there is no board.
export function MentorStage({
  title,
  text,
  mood = "point",
  board,
  actions,
}: {
  title: string;
  // What the mentor says.
  text: string;
  mood?: MentorMood;
  board?: ReactNode;
  // Under the words, in the bubble.
  actions?: ReactNode;
}) {
  const mentor = <MentorCharacter mood={mood} />;
  const bubble = (
    <SpeechBubble
      actions={actions}
      lineCount={0}
      lineIndex={0}
      text={frenchSpacing(text)}
      tail={board ? "right" : "up"}
    />
  );

  return (
    <main className={`flex h-full w-full flex-col gap-[clamp(10px,2vh,18px)] ${sceneFontClassName}`}>
      <h1
        className={`shrink-0 text-balance font-[family-name:var(--font-display)] text-[clamp(28px,2.4vw,36px)] font-extrabold leading-[1.1] text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.5)] ${board ? "" : "text-center"}`}
      >
        {title}
      </h1>
      {board ? (
        <div className="flex min-h-0 flex-1 gap-[clamp(8px,1.5vw,24px)]">
          <div className="flex min-w-0 flex-1 flex-col gap-[clamp(10px,2vh,18px)]">
            <div className={`mb-[6px] flex min-h-0 flex-1 overflow-auto rounded-[26px] bg-[#fffaf0] ${ink.panel}`}>
              <div className="m-auto w-full px-[clamp(16px,2vw,32px)] py-[clamp(12px,2vh,24px)]">{board}</div>
            </div>
            <div className="flex shrink-0 justify-end">{bubble}</div>
          </div>
          <div className="flex w-[clamp(150px,min(21vw,46vh),320px)] shrink-0 items-end">
            <div className="w-full">{mentor}</div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 items-end justify-center">
            <div className="w-[clamp(150px,min(24vw,calc((100dvh-330px)*0.77)),300px)]">{mentor}</div>
          </div>
          <div className="flex shrink-0 justify-center">{bubble}</div>
        </>
      )}
    </main>
  );
}
