"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TextArea } from "@heroui/react";
import {
  ActivityInstructionsButton,
  DataLabellingCenterTutorialHint,
  DataLabellingTutorialTarget,
  type DataLabellingTutorialStep,
} from "@/app/components";
import { Dino, type DinoName } from "@/app/components/Dino";
import { DietStamp } from "@/app/components/DietStamp";
import { DinoBucket } from "@/app/components/DinoBucket";
import { percent, SHEET_QUOTES, SHEET_SIZE, studySheetSrc } from "@/app/components/sheetSources";
import { SheetLens } from "@/app/components/SheetLens";
import { dinoPictureSrc } from "@/app/lib/dinoPictures";
import { logAction, saveDataLabellingEnd } from "@/app/lib/experimentCollection";
import { clearDinoLabels, saveDinoLabels, type DinoDiet } from "@/app/lib/dinoLabels";
import { ARCHAEOLOGIST_DIETS, ARCHAEOLOGIST_LABELS, SHEETS_TO_READ } from "@/app/lib/fixedData";
import { readPlace, savePlace } from "@/app/lib/studyPlace";
import { sceneFontVariables } from "@/app/components/sceneStyle";
import { PAGE_BACKGROUND_CLASS, PRIMARY_BUTTON_CLASS } from "@/app/lib/uiStyle";

// C4 to C7: room for the nav bar at the top, then the sheet tabs, then the desk.
const guidedPageClassName = `relative flex h-dvh w-full flex-col items-center gap-[clamp(10px,2dvh,16px)] overflow-hidden px-[clamp(14px,3.5vw,50px)] pb-[clamp(14px,4dvh,40px)] pt-[calc(52px+clamp(10px,2dvh,16px))] ${PAGE_BACKGROUND_CLASS} ${sceneFontVariables}`;
const pageClassName = `content-stretch flex h-dvh w-full items-center justify-center overflow-hidden px-[clamp(14px,3.5vw,50px)] py-[clamp(14px,5dvh,60px)] relative ${PAGE_BACKGROUND_CLASS}`;
const contentClassName =
  "content-stretch flex flex-[1_0_0] gap-[clamp(14px,3vw,50px)] h-full w-full items-stretch justify-end min-h-0 min-w-0 relative";
const leftPanelClassName =
  "flex flex-1 min-w-[clamp(120px,14vw,180px)] pt-[clamp(12px,5dvh,60px)] pl-[clamp(0px,3vw,50px)] flex-col justify-center items-end gap-[clamp(16px,5dvh,60px)] self-stretch overflow-visible";
const stackedCardsClassName =
  "content-center flex flex-nowrap h-[clamp(150px,25dvh,255px)] items-center justify-end pr-[clamp(80px,13.4dvh,137px)] relative shrink-0 self-end";
const stackedDinoClassName =
  "content-stretch flex h-[clamp(150px,25dvh,255px)] items-center mr-[clamp(-137px,-13.4dvh,-80px)] relative shrink-0 w-[clamp(106px,17.6dvh,180px)]";
const mainCardClassName =
  "content-stretch flex aspect-[636.2648315429688/904] h-auto max-h-full w-[min(42vw,calc((100dvh-32px)*0.704))] min-w-[220px] items-center justify-center relative shrink-0";
const mainDinoClassName =
  "aspect-[636.2648315429688/904] content-stretch flex h-full w-full items-center relative shrink-0";
const sidePanelClassName =
  "content-stretch flex flex-col gap-[clamp(12px,3dvh,36px)] h-full min-h-0 items-center justify-center relative shrink-0 w-[clamp(220px,23vw,333px)]";
const bucketDinoClassName =
  "content-stretch flex h-[clamp(72px,12.5dvh,128px)] items-center relative shrink-0 w-[clamp(51px,8.8dvh,90px)]";

// The card beside the sheet is drawn like the sheet: same paper, corners and
// shadow, a grey name band like its title, condensed capitals like its headings.
const sheetCardClassName =
  "flex max-h-full w-[clamp(320px,30vw,440px)] shrink-0 flex-col gap-[12px] overflow-hidden rounded-[16px] bg-[linear-gradient(160deg,#f4f1ed,#e9e5e0)] pb-[18px] shadow-[0_12px_30px_rgba(0,0,0,0.35)]";
const sheetHeadingClassName =
  "font-[family-name:'Bebas_Neue','Oswald','Arial_Narrow','Helvetica_Neue',sans-serif] text-[19px] font-bold uppercase leading-tight text-[#111] [font-stretch:condensed]";

// The names as printed on the sheets.
const FRENCH_NAMES: Partial<Record<DinoName, string>> = {
  Brachiosaurus: "Brachiosaure",
  Stegosaurus: "Stégosaure",
  Styracosaurus: "Styracosaure",
  Tyrannosaurus: "Tyrannosaure",
  Utahraptor: "Utahraptor",
};

// The team's marker, in the diet's colour: the same on the sheet and on the quote.
const MARKER_COLORS: Record<DinoDiet, string> = {
  carnivore: "rgba(109,63,192,0.24)",
  herbivore: "rgba(181,101,13,0.26)",
};

// C4 and C6: the quoted words, marked on the sheet line by line after the stamp.
// isStill: in the magnifying glass, where they are already drawn.
function SheetHighlight({ dino, diet, isStill }: { dino: DinoName; diet: DinoDiet; isStill: boolean }) {
  const reduceMotion = useReducedMotion();

  return SHEET_QUOTES[dino]?.boxes.map((box, index) => (
    <motion.span
      animate={{ scaleX: 1 }}
      aria-hidden="true"
      className="pointer-events-none absolute origin-left rounded-[3px] mix-blend-multiply"
      initial={reduceMotion || isStill ? false : { scaleX: 0 }}
      key={`${dino}-${index}`}
      style={{
        backgroundColor: MARKER_COLORS[diet],
        height: percent(box.height, SHEET_SIZE.height),
        left: percent(box.x, SHEET_SIZE.width),
        top: percent(box.y, SHEET_SIZE.height),
        width: percent(box.width, SHEET_SIZE.width),
      }}
      transition={{ delay: 0.9 + index * 0.35, duration: 0.45, ease: "easeOut" }}
    />
  ));
}

type DinoState = "left" | "selected" | "herbivore" | "carnivore";

// stamped: C3, the correct label is stamped on each card.
// attributed: C4, the card shows the archaeologists' label and their reason.
// hidden: C5, no label is shown; cards go to a single "read" pile.
export type LabellingMode = "stamped" | "attributed" | "hidden";

type DinoItem = {
  name: DinoName;
  state: DinoState;
};

type BlackBoxProps = {
  mode?: LabellingMode;
  onShowInstructions?: () => void;
  tutorialStep?: DataLabellingTutorialStep;
  onTutorialDismiss?: () => void;
};

const dinoDiets: Record<DinoName, "herbivore" | "carnivore"> = {
  Apatosaurus: "herbivore",
  Brachiosaurus: "herbivore",
  Gallimimus: "carnivore",
  Megalosaurus: "carnivore",
  Plateosaurus: "herbivore",
  Spinosaurus: "carnivore",
  Stegosaurus: "herbivore",
  Styracosaurus: "herbivore",
  Tyrannosaurus: "carnivore",
  Utahraptor: "carnivore",
};

// The sheets left to read come first, the first one open; the others are
// already in their pile.
// readCount: the sheets read before a reload (C4 to C7).
function initialDinos(diets: Record<DinoName, DinoDiet>, readCount: number): DinoItem[] {
  const toRead = SHEETS_TO_READ as DinoName[];
  const alreadyAnnotated = (Object.keys(diets) as DinoName[]).filter((name) => !toRead.includes(name));

  return [
    ...alreadyAnnotated.map((name) => ({ name, state: diets[name] })),
    ...toRead.map((name, index) => ({
      name,
      state: index < readCount ? diets[name] : index === readCount ? ("selected" as const) : ("left" as const),
    })),
  ];
}

function NextControl({ isDisabled, onClick }: { isDisabled: boolean; onClick: () => void }) {
  return (
    <div className="content-stretch flex h-[40px] w-full items-center gap-[10px]" data-node-id="217:6804">
      <div className="flex h-[12px] flex-[1_0_0] items-center">
        <hr className="w-full border-0 border-t border-[var(--border,#dedee0)]" />
      </div>
      <button
        type="button"
        aria-label="arrow-right"
        className="max-h-[40px] min-h-[40px] min-w-[40px] shrink-0 rounded-[24px] bg-[#ebebec] p-[12px] text-[#18181b] transition hover:bg-[#dedee0] disabled:cursor-not-allowed disabled:opacity-45"
        disabled={isDisabled}
        onClick={onClick}
      >
        <svg aria-hidden="true" className="size-[16px]" fill="none" viewBox="0 0 16 16">
          <path
            d="M3.75 8h8.5M8.75 3.75 13 8l-4.25 4.25"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.6"
          />
        </svg>
      </button>
      <div className="flex h-[12px] flex-[1_0_0] items-center">
        <hr className="w-full border-0 border-t border-[var(--border,#dedee0)]" />
      </div>
    </div>
  );
}

export default function BlackBox({
  mode = "stamped",
  onShowInstructions,
  tutorialStep = null,
  onTutorialDismiss = () => {},
}: BlackBoxProps) {
  const diets: Record<DinoName, DinoDiet> =
    mode === "stamped" ? dinoDiets : (ARCHAEOLOGIST_DIETS as Record<DinoName, DinoDiet>);
  const [dinos, setDinos] = useState<DinoItem[]>(() =>
    initialDinos(diets, mode === "stamped" ? 0 : (readPlace("sheetsRead") ?? 0)),
  );
  const [notes, setNotes] = useState(() => (mode === "stamped" ? "" : (readPlace("sheetNotes") ?? "")));
  const showsLabels = mode !== "hidden";
  const router = useRouter();
  // C4 to C7: a sheet already read, opened again from its tab.
  const [reopenedDino, setReopenedDino] = useState<DinoName | null>(null);

  // C4 to C7: the team's labels are known from the start. Saved straight away, so
  // going back to this page (browser's Back, then Forward) never leaves the
  // program without them: it would build another tree.
  const areLabelsKnown = mode !== "stamped";

  useEffect(() => {
    if (areLabelsKnown) {
      saveDinoLabels(ARCHAEOLOGIST_DIETS);
    } else {
      clearDinoLabels();
    }
  }, [areLabelsKnown]);

  const remainingDinos = dinos.filter((dino) => dino.state === "left").map((dino) => dino.name);
  const selectedDino = dinos.find((dino) => dino.state === "selected")?.name ?? null;
  const herbivoreDinos = dinos.filter((dino) => dino.state === "herbivore").map((dino) => dino.name);
  const carnivoreDinos = dinos.filter((dino) => dino.state === "carnivore").map((dino) => dino.name);
  const hasNextDino = selectedDino !== null;
  const hasLabelledAllDinos = dinos.every((dino) => dino.state === "herbivore" || dino.state === "carnivore");
  const labels = useMemo(
    () =>
      Object.fromEntries(
        dinos
          .filter((dino) => dino.state === "herbivore" || dino.state === "carnivore")
          .map((dino) => [dino.name, dino.state as DinoDiet]),
      ),
    [dinos],
  );

  useEffect(() => {
    if (!hasLabelledAllDinos) {
      return;
    }

    saveDinoLabels(labels);
  }, [hasLabelledAllDinos, labels]);

  const renderBucketCards = (bucketDinos: DinoName[]) => {
    return bucketDinos.map((dino) => (
      <Dino
        key={dino}
        className={bucketDinoClassName}
        dino={dino}
        diet={diets[dino]}
        labelled1={showsLabels}
        size="sm"
      />
    ));
  };

  const goToNextDino = () => {
    if (!selectedDino) {
      return;
    }

    setDinos((currentDinos) => {
      const currentSelectedIndex = currentDinos.findIndex((dino) => dino.state === "selected");

      if (currentSelectedIndex === -1) {
        return currentDinos;
      }

      let promotedNextDino = false;

      return currentDinos.map((dino, index) => {
        if (index === currentSelectedIndex) {
          return { ...dino, state: diets[dino.name] };
        }

        if (!promotedNextDino && dino.state === "left") {
          promotedNextDino = true;
          return { ...dino, state: "selected" };
        }

        return dino;
      });
    });
  };

  // C4 to C7: a reading desk. The sheet is as large as the screen allows, the
  // five sheets to read become tabs at the top, and one card beside the sheet,
  // drawn like the sheet itself, holds the name, the drawing, the team's label
  // and reason (C4 and C6 only; no reason when the sheet says the diet), short notes and the next button. The team's
  // label is also stamped on the sheet. A magnifying glass makes the sheet's small print readable for two or three
  // people, and the tab of a sheet already read opens it again.
  if (mode !== "stamped") {
    const toRead = SHEETS_TO_READ as DinoName[];
    const openDino = reopenedDino ?? selectedDino;
    const isLastSheet = remainingDinos.length === 0;
    const goToNextSheet = () => {
      savePlace("sheetsRead", toRead.length - remainingDinos.length);
      goToNextDino();
    };
    const finish = () => {
      const allLabels = Object.fromEntries(dinos.map(({ name }) => [name, diets[name]]));

      saveDinoLabels(allLabels);
      saveDataLabellingEnd(notes, allLabels);
      router.push("/feature_selection");
    };
    const nextButton = reopenedDino ? (
      <button className={PRIMARY_BUTTON_CLASS} onClick={() => setReopenedDino(null)} type="button">
        Revenir à la fiche {selectedDino ? toRead.indexOf(selectedDino) + 1 : toRead.length}
      </button>
    ) : (
      <button className={PRIMARY_BUTTON_CLASS} onClick={isLastSheet ? finish : goToNextSheet} type="button">
        {isLastSheet ? "Suite" : "Fiche suivante"}
      </button>
    );
    const notesField = (
      <div className="flex flex-col gap-[8px] px-[20px]">
        <label className={sheetHeadingClassName} htmlFor="labelling-notes">
          Vos notes
        </label>
        <textarea
          className="h-[clamp(60px,9dvh,92px)] w-full resize-none rounded-[10px] border-[1.5px] border-[#d6cfc8] bg-white px-[12px] py-[10px] text-[16px] text-[#18181b] outline-none placeholder:text-[#6b6b73] focus:border-[#006fee]"
          id="labelling-notes"
          onChange={(event) => {
            setNotes(event.target.value);
            savePlace("sheetNotes", event.target.value);
          }}
          placeholder="Quelques mots…"
          value={notes}
        />
      </div>
    );
    const diet = openDino ? diets[openDino] : null;

    return (
      <div className={guidedPageClassName} data-name="BlackBox - guided">
        {onShowInstructions && <ActivityInstructionsButton onPress={onShowInstructions} step={1} />}
        <ol
          aria-label="Fiches à lire"
          className="flex shrink-0 flex-wrap justify-center gap-[8px]"
        >
          {toRead.map((name, index) => {
            const state = dinos.find((dino) => dino.name === name)?.state;
            const isCurrent = name === openDino;
            const isRead = state === "herbivore" || state === "carnivore";
            return (
              <li key={name}>
              <button
                aria-current={isCurrent ? "step" : undefined}
                className={`flex h-[34px] items-center gap-[8px] whitespace-nowrap rounded-full pl-[6px] pr-[14px] text-[14px] font-semibold ${
                  isCurrent
                    ? "bg-white text-[#18181b] shadow-[0_0_0_3px_#006fee]"
                    : isRead
                      ? "cursor-pointer bg-white/90 text-[#3f3f46] hover:bg-white"
                      : state === "selected"
                        ? "cursor-pointer bg-white/90 text-[#3f3f46] hover:bg-white"
                        : "cursor-default bg-black/35 text-white"
                }`}
                disabled={state === "left"}
                onClick={() => {
                  if (isRead) {
                    logAction(`sheet_reopened:${name}`);
                  }

                  setReopenedDino(isRead ? name : null);
                }}
                type="button"
              >
                <span
                  className={`grid size-[26px] place-items-center rounded-full text-[13px] font-extrabold text-white ${
                    isCurrent ? "bg-[#006fee]" : isRead ? "bg-[#15803d]" : "bg-black/45"
                  }`}
                >
                  {isRead ? "✓" : index + 1}
                </span>
                {name}
                {isRead && <span className="sr-only"> (lue)</span>}
              </button>
              </li>
            );
          })}
        </ol>
        <div className="flex min-h-0 w-full flex-1 items-start justify-center gap-[clamp(16px,2.4vw,36px)]">
          {openDino && (
            <SheetLens
              className="h-full w-full rounded-[16px] bg-white shadow-[0_12px_30px_rgba(0,0,0,0.35)]"
              // A new image each time: the previous sheet never stays up while the next one loads.
              key={openDino}
              name={openDino}
              renderSheet={(isInGlass) => (
                <>
                  <Image
                    alt={isInGlass ? "" : `Fiche du ${FRENCH_NAMES[openDino] ?? openDino}`}
                    className="object-contain"
                    draggable={false}
                    fill
                    loading="eager"
                    sizes="760px"
                    src={studySheetSrc(openDino)}
                  />
                  {mode === "attributed" && diet && (
                    <SheetHighlight diet={diet} dino={openDino} isStill={isInGlass} />
                  )}
                  {mode === "attributed" && diet && !isInGlass && (
                    <DietStamp className="absolute right-[2%] top-[3.5%] z-10 w-[36%]" diet={diet} />
                  )}
                </>
              )}
              wrapperClassName="aspect-[1409/2000] h-full max-w-[52vw] shrink-0"
            />
          )}
          {/* The next sheet, loaded ahead. */}
          {remainingDinos[0] && (
            <div aria-hidden="true" className="pointer-events-none absolute size-px overflow-hidden opacity-0">
              <Image alt="" fill loading="eager" sizes="760px" src={studySheetSrc(remainingDinos[0])} />
            </div>
          )}
          <div className={sheetCardClassName}>
            {openDino && (
              <>
                {/* On a small window this part scrolls; the button stays in view. */}
                <div className="flex min-h-0 flex-col gap-[clamp(10px,2dvh,16px)] overflow-y-auto">
                {/* The drawing beside the name, as tall as the card allows. */}
                <div className="mt-[clamp(10px,2dvh,26px)] flex h-[clamp(96px,16dvh,220px)] shrink-0 items-stretch gap-[14px] pr-[20px]">
                  <div className="flex min-w-0 flex-1 flex-col justify-center rounded-r-[32px] bg-[#b4aba6] pl-[20px] pr-[8px]">
                    <h2 className="text-[clamp(16px,1.5vw,28px)] font-extrabold leading-none text-[#111]">
                      {FRENCH_NAMES[openDino] ?? openDino}
                    </h2>
                    <p className="mt-[6px] text-[14px] font-semibold text-[#3b3330]">
                      {`Fiche ${toRead.indexOf(openDino) + 1} sur ${toRead.length}`}
                    </p>
                  </div>
                  {dinoPictureSrc(openDino) && (
                    <div className="relative w-[50%] shrink-0 rounded-[12px] bg-white">
                      <Image
                        alt={`Dessin du ${openDino}`}
                        className="object-contain p-[6px]"
                        fill
                        sizes="400px"
                        src={dinoPictureSrc(openDino) as string}
                      />
                    </div>
                  )}
                </div>
                {mode === "attributed" && diet && (
                  <motion.div
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col gap-[8px] pl-[20px]"
                    initial={{ opacity: 0, y: 8 }}
                    key={openDino}
                  >
                    <h3 className={sheetHeadingClassName}>Étiquette de l&apos;équipe</h3>
                    <div
                      className={`mr-[20px] rounded-r-[14px] py-[clamp(8px,1.4dvh,12px)] pl-[16px] pr-[12px] ${
                        diet === "carnivore" ? "bg-[#e9e1f6]" : "bg-[#f6e8d6]"
                      }`}
                    >
                      <p className="text-[14px] font-semibold text-[#3f3f46]">
                        L&apos;équipe d&apos;archéologues l&apos;a étiqueté{" "}
                        <span
                          className={`font-extrabold ${diet === "carnivore" ? "text-[#4c2a8a]" : "text-[#7a4206]"}`}
                        >
                          {diet}
                        </span>
                      </p>
                      {SHEET_QUOTES[openDino] && (
                        <p className="mt-[6px] text-[16px] font-medium leading-[1.45] text-[#18181b]">
                          «&nbsp;
                          <mark
                            className="rounded-[3px] box-decoration-clone px-[2px] py-[1px] text-inherit"
                            style={{ backgroundColor: MARKER_COLORS[diet] }}
                          >
                            {SHEET_QUOTES[openDino].quote}
                          </mark>
                          &nbsp;»
                        </p>
                      )}
                      {!SHEET_QUOTES[openDino]?.saysDiet && (
                        <div className="mt-[8px]">
                          <p className="text-[14px] font-semibold text-[#3f3f46]">Raison de l&apos;équipe</p>
                          <p className="text-[15px] leading-[1.4] text-[#18181b]">
                            {ARCHAEOLOGIST_LABELS[openDino]?.reason}
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
                {notesField}
                </div>
                <div className="flex shrink-0 justify-end px-[20px]">{nextButton}</div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={pageClassName} data-name="BlackBox - 1" data-node-id="4:14">
      {onShowInstructions && <ActivityInstructionsButton onPress={onShowInstructions} step={1} />}
      {tutorialStep === 1 && (
        <DataLabellingCenterTutorialHint label="1. Lisez la fiche." onDismiss={onTutorialDismiss} />
      )}
      <div className={contentClassName}>
        <div className={leftPanelClassName} data-name="left">
          <div
            className={stackedCardsClassName}
            data-name="all cards left"
            style={{
              backdropFilter: "blur(4.5px)",
              maskImage: "linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.3) 40%, rgba(0, 0, 0, 1) 100%)",
              WebkitMaskImage:
                "linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.3) 40%, rgba(0, 0, 0, 1) 100%)",
            }}
          >
            {[...remainingDinos].reverse().map((dino) => (
              <Dino key={dino} className={stackedDinoClassName} dino={dino} size="md" />
            ))}
            <Dino className={stackedDinoClassName} dino="Number" size="md" digit={remainingDinos.length} />
          </div>
          {mode !== "stamped" && selectedDino && dinoPictureSrc(selectedDino) && (
            <div className="relative flex h-[clamp(90px,18dvh,170px)] w-full min-w-[180px] shrink-0 items-center justify-center self-stretch rounded-[20px] bg-white p-[10px] shadow-[0_8px_20px_rgba(0,0,0,0.25)]">
              <Image
                alt={`Dessin du ${selectedDino}`}
                className="h-full w-full object-contain"
                height={310}
                src={dinoPictureSrc(selectedDino) as string}
                width={585}
              />
            </div>
          )}
          <div className="flex w-full min-w-[180px] flex-col items-start gap-[4px] flex-[1_0_0] self-stretch">
            <p className="font-medium text-[14px] leading-[1.43] text-white">Vos notes :</p>
            {tutorialStep === 2 ? (
              <DataLabellingTutorialTarget
                className="h-full w-full"
                label="2. Notez ce qui vous semble utile sur chaque dinosaure."
                onDismiss={onTutorialDismiss}
                placement="top"
              >
                <TextArea
                  className="h-full w-full [&>div]:w-full"
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Vos notes…"
                  value={notes}
                />
              </DataLabellingTutorialTarget>
            ) : (
              <TextArea
                className="w-full h-full [&>div]:w-full"
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Vos notes…"
                value={notes}
              />
            )}
          </div>
        </div>
        <div className={mainCardClassName} data-name="Main card">
          {selectedDino ? (
            <>
              <Dino
                className={mainDinoClassName}
                dino={selectedDino}
                diet={diets[selectedDino]}
                labelled1={showsLabels}
                size="Main"
              />
            </>
          ) : (
            <div className="bg-[#f5f5f5] border border-dashed border-[#dedee0] flex h-full flex-col items-center justify-center gap-[24px] rounded-[20px] text-[24px] text-[#71717a] w-full">
              <p>Toutes les fiches ont été lues.</p>
              <Link
                className="inline-flex h-[48px] items-center justify-center rounded-full bg-[#006fee] px-[24px] text-[16px] font-medium text-white transition hover:bg-[#0059c9]"
                href="/feature_selection"
                onClick={() => saveDataLabellingEnd(notes, labels)}
              >
                Suite
              </Link>
            </div>
          )}
        </div>
        <div className={sidePanelClassName} data-name="right">
          {showsLabels ? (
            <DinoBucket className="flex-1 min-h-0" data-name="all herbivores">
              {renderBucketCards(herbivoreDinos)}
            </DinoBucket>
          ) : (
            <DinoBucket className="flex-1 min-h-0" data-name="all read cards">
              {renderBucketCards([...herbivoreDinos, ...carnivoreDinos])}
            </DinoBucket>
          )}
          {tutorialStep === 3 ? (
            <DataLabellingTutorialTarget
              className="w-full"
              label="3. Passez au dinosaure suivant."
              onDismiss={onTutorialDismiss}
              placement="left"
            >
              <NextControl isDisabled={!hasNextDino} onClick={goToNextDino} />
            </DataLabellingTutorialTarget>
          ) : (
            <NextControl isDisabled={!hasNextDino} onClick={goToNextDino} />
          )}
          {showsLabels ? (
            <DinoBucket className="flex-1 min-h-0" data-name="all carnivores">
              {renderBucketCards(carnivoreDinos)}
            </DinoBucket>
          ) : (
            <div className="flex-1 min-h-0" />
          )}
        </div>
      </div>
    </div>
  );
}
