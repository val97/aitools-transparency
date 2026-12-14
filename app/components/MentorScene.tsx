"use client";

import { Button } from "@heroui/react";
import { motion } from "framer-motion";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { logAction, logScreen, readExperimentCollection } from "@/app/lib/experimentCollection";
import { MENTOR_ART, MENTOR_NAME, MentorCharacter, type MentorMood } from "./Mentor";
import { ink, sceneFontClassName } from "./sceneStyle";
import { type BridgeStep, hasSeenGuidance, markGuidanceSeen } from "./StepBridge";
import { STUDY_NAV_HEIGHT, StudyNavBar } from "./StudyNavBar";

// A full-screen scene with Prof. Morel, used for the greeting and the step
// transitions of the original activity (C1 to C3). A line without screen
// content puts the mentor centre stage; a line with screen content shows it
// on a projection screen, with the mentor to the side and the dig site
// blurred behind.

export type SceneLine = {
  mood: MentorMood;
  text: string;
  // The button's label on this line (default: "Suivant").
  action?: string;
  // Replaces the scene's title while this line is shown.
  heading?: string;
  // A question the group answers on the screen before going on.
  choice?: SceneChoice;
};

// One small question per step transition, the same in every condition. A
// wrong answer gets a hint and another try; after two wrong answers the
// mentor gives the answer, so no group is ever stuck.
export type SceneChoice = {
  id: `choice-${BridgeStep}`;
  options: { id: string; label: string }[];
  answer: string;
  hint: string;
  success: string;
  reveal: string;
};

// What the screen needs to draw the question's tap targets.
export type ChoiceView = {
  options: SceneChoice["options"];
  answer: string;
  wrong: string[];
  isResolved: boolean;
  pick: (optionId: string) => void;
};

type ChoiceState = { wrong: string[]; resolvedBy: "answer" | "reveal" | null };

const MAX_WRONG_ANSWERS = 2;

// Large answer buttons, for questions that are not about the table itself.
export function ChoiceButtons({ choice }: { choice: ChoiceView }) {
  return (
    <div className="flex flex-wrap justify-center gap-[14px]" role="group" aria-label="Réponses possibles">
      {choice.options.map((option) => {
        const isWrong = choice.wrong.includes(option.id);
        const isAnswer = choice.isResolved && option.id === choice.answer;

        return (
          <button
            className={`min-h-[60px] min-w-[190px] rounded-[18px] border-[3px] px-[26px] text-[21px] font-semibold transition ${ink.focus} disabled:cursor-default ${
              isAnswer
                ? "border-[#1f6b33] bg-[#e3f4e6] text-[#1f6b33] shadow-[0_5px_0_#1f6b33]"
                : isWrong
                  ? "border-[#a3231a] bg-[#fde4e1] text-[#a3231a] line-through"
                  : "border-[#2b1d14] bg-white text-[#2b1d14] shadow-[0_5px_0_#2b1d14] hover:bg-[#fff3d6] active:translate-y-[4px] active:shadow-[0_1px_0_#2b1d14]"
            }`}
            disabled={choice.isResolved || isWrong}
            key={option.id}
            onClick={() => choice.pick(option.id)}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// French puts a space before ? ! : ; and it must not break, or the sign can
// start a new line on its own. The same inside « ».
export function frenchSpacing(text: string) {
  return text.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
}

// Logs the scene's first lines as their own screen in the time log, then
// gives the time back to the screen underneath. The log is deferred because
// the step page logs its own screen after this effect.
function useSceneTiming(screenName: string, isTimed: boolean) {
  const underlyingScreen = useRef<string | null>(null);

  useEffect(() => {
    if (!isTimed) {
      return;
    }

    const timer = window.setTimeout(() => {
      const lastScreen = readExperimentCollection().TimeLog.findLast((entry) => entry.type === "screen");

      underlyingScreen.current = lastScreen?.name ?? null;
      logScreen(screenName);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [isTimed, screenName]);

  return () => {
    if (underlyingScreen.current) {
      logScreen(underlyingScreen.current);
      underlyingScreen.current = null;
    }
  };
}

// What the board shows on a line: its title and note sit above the board,
// on the dig site, as on the step pages; the board holds the content.
export type SceneScreen = { title: string; note?: string; content: ReactNode };

export type SceneStatus = { kind: "loading" } | { kind: "error"; message: string };

export function MentorScene({
  progressStep,
  topBar,
  title,
  lines,
  renderScreen,
  finishLabel,
  screenName,
  status,
  timedLines,
  secondaryAction,
  revealsPageOnLastLine = false,
  onFinish,
}: {
  // The current step in the bar, or (before step 1) a bar of its own.
  progressStep?: number;
  topBar?: ReactNode;
  title: string;
  lines: SceneLine[];
  // What the projection screen shows on a line; null puts the mentor centre stage.
  renderScreen?: (lineIndex: number, choice: ChoiceView | null) => SceneScreen | null;
  finishLabel: string;
  // The scene's name in the time log.
  screenName: string;
  // Shown instead of the lines while they load, or when they failed.
  status?: SceneStatus;
  // How many of the first lines count as this scene in the time log (the
  // rest count as the screen underneath). Default: all of them.
  timedLines?: number;
  // A second button, shown on the last line.
  secondaryAction?: { label: string; onPress: () => void };
  // On the last line, lets the step page show through (blurred) instead of
  // the dig site, so the group sees where they will work next.
  revealsPageOnLastLine?: boolean;
  onFinish: () => void;
}) {
  const [lineIndex, setLineIndex] = useState(0);
  const [choiceStates, setChoiceStates] = useState<Record<number, ChoiceState>>({});
  const [isClosing, setIsClosing] = useState(false);
  const line = status ? undefined : lines[lineIndex];
  const choiceSpec = line?.choice;
  // A question answered earlier this run (e.g. on a replay) shows its answer.
  const choiceState: ChoiceState =
    choiceStates[lineIndex] ??
    (choiceSpec && hasSeenGuidance(choiceSpec.id)
      ? { wrong: [], resolvedBy: "answer" }
      : { wrong: [], resolvedBy: null });
  const isChoiceOpen = Boolean(choiceSpec) && choiceState.resolvedBy === null;
  const lineText = frenchSpacing(
    !line
      ? ""
      : !choiceSpec
        ? line.text
        : choiceState.resolvedBy === "answer"
          ? choiceSpec.success
          : choiceState.resolvedBy === "reveal"
            ? choiceSpec.reveal
            : choiceState.wrong.length > 0
              ? choiceSpec.hint
              : line.text,
  );
  const lineMood: MentorMood | undefined = !line
    ? undefined
    : !choiceSpec || (choiceState.resolvedBy === null && choiceState.wrong.length === 0)
      ? line.mood
      : choiceState.resolvedBy === "answer"
        ? "happy"
        : choiceState.resolvedBy === "reveal"
          ? "point"
          : "think";

  const pick = (optionId: string) => {
    if (!choiceSpec || choiceState.resolvedBy !== null) {
      return;
    }

    const attempt = choiceState.wrong.length + 1;
    const isCorrect = optionId === choiceSpec.answer;
    const wrong = isCorrect ? choiceState.wrong : [...choiceState.wrong, optionId];
    const resolvedBy = isCorrect ? "answer" : wrong.length >= MAX_WRONG_ANSWERS ? "reveal" : null;

    logAction(`${screenName}_choice:${optionId}:${attempt}`);

    if (resolvedBy) {
      markGuidanceSeen(choiceSpec.id);
    }

    setChoiceStates((states) => ({ ...states, [lineIndex]: { wrong, resolvedBy } }));
  };
  const choiceView: ChoiceView | null = choiceSpec
    ? {
        options: choiceSpec.options,
        answer: choiceSpec.answer,
        wrong: choiceState.wrong,
        isResolved: choiceState.resolvedBy !== null,
        pick,
      }
    : null;
  const timedLineCount = timedLines ?? lines.length;
  const endTiming = useSceneTiming(screenName, timedLineCount > 0);
  const finishScene = () => {
    endTiming();
    setIsClosing(true);
  };
  const isLastLine = lineIndex === lines.length - 1;
  const screen = line && renderScreen ? renderScreen(lineIndex, choiceView) : null;
  const isCentreStage = !screen;
  const showsPage = revealsPageOnLastLine && Boolean(line) && isLastLine;

  const advance = () => {
    if (!line) {
      finishScene();
      return;
    }

    if (isChoiceOpen) {
      return;
    }

    if (isLastLine) {
      finishScene();
      return;
    }

    if (lineIndex + 1 >= timedLineCount) {
      endTiming();
    }

    setLineIndex((index) => index + 1);
  };

  const bubbleText = status?.kind === "error" ? status.message : status?.kind === "loading" ? "Chargement…" : lineText;
  const buttonLabel =
    status?.kind === "error" || (line && isLastLine)
      ? finishLabel
      : isChoiceOpen
        ? "Réponds sur le tableau"
        : (line?.action ?? "Suivant");

  const mentor = (
    <motion.div className="w-full" layoutId="mentor" transition={{ duration: 0.5, ease: "easeInOut" }}>
      <MentorCharacter mood={lineMood ?? "happy"} />
    </motion.div>
  );

  return (
    <motion.section
      animate={{ opacity: isClosing ? 0 : 1 }}
      aria-labelledby="mentor-scene-title"
      aria-modal="true"
      className={`fixed inset-0 z-50 overflow-clip text-[#18181b] ${sceneFontClassName}`}
      initial={false}
      onAnimationComplete={() => {
        if (isClosing) {
          onFinish();
        }
      }}
      role="dialog"
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      {/* The step page underneath, softened: visible once the dig site fades. */}
      <div aria-hidden="true" className="absolute inset-0 bg-[#241b14]/55 backdrop-blur-[16px] backdrop-saturate-50" />
      {/* The dig site, blurred while the screen holds the attention. */}
      <div
        aria-hidden="true"
        className="absolute inset-[-24px] bg-[#1f2a17] bg-cover bg-center transition-[filter,opacity] duration-500"
        style={{
          backgroundImage: `url(${MENTOR_ART.background})`,
          filter: isCentreStage ? "none" : "blur(6px) brightness(0.7)",
          opacity: showsPage ? 0 : 1,
        }}
      />

      {topBar ?? <StudyNavBar current={progressStep ?? 1} />}
      <div
        className="relative flex h-full flex-col gap-[clamp(10px,2vh,18px)] px-[clamp(16px,2.5vw,40px)] pb-[clamp(12px,2.4vh,28px)]"
        style={{ paddingTop: `calc(${STUDY_NAV_HEIGHT}px + clamp(10px, 2vh, 18px))` }}
      >
        <header
          className={`flex shrink-0 flex-col gap-[2px] text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.5)] ${screen ? "" : "sr-only"}`}
        >
          <h2
            className="text-balance font-[family-name:var(--font-display)] text-[clamp(28px,2.4vw,36px)] font-extrabold leading-[1.1]"
            id="mentor-scene-title"
          >
            {screen?.title ?? line?.heading ?? title}
          </h2>
          {screen?.note && <p className="text-[16px] font-medium text-white/85">{screen.note}</p>}
        </header>

        <div className="flex min-h-0 flex-1 gap-[clamp(8px,1.5vw,24px)]">
          <div className="flex min-w-0 flex-1 flex-col gap-[clamp(10px,2vh,18px)]">
            {screen ? (
              // The board: what the mentor is talking about.
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className={`mb-[6px] flex min-h-0 flex-1 overflow-auto rounded-[26px] bg-[#fffaf0] ${ink.panel} [scrollbar-color:#c9bba8_transparent]`}
                initial={{ opacity: 0, y: -16 }}
                key="screen"
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                {/* m-auto centres short content and lets tall content scroll from its top. */}
                <div className="m-auto flex w-full justify-center px-[clamp(16px,2.5vw,40px)] py-[clamp(14px,3vh,30px)]">
                  {screen.content}
                </div>
              </motion.div>
            ) : (
              <div className="flex min-h-0 flex-1 items-end justify-center">
                <div className="w-[clamp(150px,min(24vw,calc((100dvh-300px)*0.77)),300px)]">{mentor}</div>
              </div>
            )}

            <div className={`flex shrink-0 ${screen ? "justify-end" : "justify-center"}`}>
              <SpeechBubble
                actions={
                  <>
                    {secondaryAction && line && isLastLine && (
                      <Button className={ink.secondaryButton} onPress={secondaryAction.onPress}>
                        {secondaryAction.label}
                      </Button>
                    )}
                    <Button
                      autoFocus
                      className={ink.button}
                      isDisabled={status?.kind === "loading" || isChoiceOpen}
                      onPress={advance}
                    >
                      {buttonLabel}
                    </Button>
                  </>
                }
                lineCount={line ? lines.length : 0}
                lineIndex={lineIndex}
                text={bubbleText}
                tail={screen ? "right" : "up"}
              />
            </div>
          </div>

          {screen && <div className="flex w-[clamp(150px,min(21vw,46vh),320px)] shrink-0 items-end">{mentor}</div>}
        </div>
      </div>
    </motion.section>
  );
}

// The mentor's speech bubble: hugs its text, points at the mentor, and holds
// the buttons that move the scene on.
export function SpeechBubble({
  text,
  lineIndex,
  lineCount,
  tail,
  actions,
}: {
  text: string;
  lineIndex: number;
  lineCount: number;
  tail: "up" | "right";
  actions: ReactNode;
}) {
  return (
    <div
      className={`relative mb-[6px] w-fit min-w-[min(460px,100%)] max-w-[780px] rounded-[26px] bg-white px-[clamp(18px,2vw,26px)] pb-[14px] pt-[10px] ${ink.panel}`}
    >
      <span
        aria-hidden="true"
        className={`absolute h-[22px] w-[22px] rotate-45 bg-white ${
          tail === "up"
            ? "left-1/2 top-[-13px] -translate-x-1/2 border-l-[3px] border-t-[3px] border-[#2b1d14]"
            : "right-[-13px] top-[34px] border-r-[3px] border-t-[3px] border-[#2b1d14]"
        }`}
      />
      <p className={`uppercase ${ink.name}`}>{MENTOR_NAME}</p>
      <p aria-live="polite" className="whitespace-pre-line text-[clamp(18px,1.5vw,22px)] leading-[1.4] text-[#2b1d14]">
        {text}
      </p>
      <div className="mt-[12px] flex items-center justify-between gap-[16px]">
        {lineCount > 1 ? (
          <div className="flex items-center gap-[6px]">
            <span className="sr-only">
              Ligne {lineIndex + 1} sur {lineCount}
            </span>
            {Array.from({ length: lineCount }, (_, index) => (
              <span
                aria-hidden="true"
                className={`h-[10px] rounded-full transition-all duration-300 ${
                  index === lineIndex
                    ? "w-[26px] bg-[#2b1d14]"
                    : index < lineIndex
                      ? "w-[10px] bg-[#2b1d14]/50"
                      : "w-[10px] bg-[#2b1d14]/15"
                }`}
                key={index}
              />
            ))}
          </div>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-[10px]">{actions}</div>
      </div>
    </div>
  );
}
