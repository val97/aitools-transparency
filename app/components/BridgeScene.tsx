"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import { formatTableCellValue } from "@/app/components/DataTable";
import { DietTag } from "@/app/components/DietTag";
import { PREPARED_FEATURES } from "@/app/lib/fixedData";
import { loadLabelledTableRows, type TrainingTableRow } from "@/app/modelling/tableRows";
import { type SceneLine, type SceneScreen, type SceneStatus } from "./MentorScene";
import { ProgramBox } from "./ProgramPictures";
import { SheetLens } from "./SheetLens";
import { EXAMPLE_DINO, EXAMPLE_SHEET, FEATURE_SOURCES, percent, SHEET_SIZE } from "./sheetSources";

// The transition before step 4, the only one left (C4 to C7): steps 2 and 3 open
// straight on their page, which says the same thing. Also the pictures of step 2.

const LABEL = "régime_alimentaire";
const SHOWN_TEST_ROWS = 3;

const LINE: SceneLine = {
  mood: "happy",
  text: "Étape 3 terminée. Le programme va maintenant répondre pour 10 nouveaux dinosaures, qui n'étaient pas dans l'entraînement. Comparez ses réponses avec le vrai régime, puis calculez son score.",
};

function useTestNames(isShown: boolean) {
  const [names, setNames] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    if (!isShown) {
      return;
    }

    loadLabelledTableRows("df_test.csv")
      .then(
        (table) => isActive && setNames(table.rows.map((row) => String((row as Record<string, unknown>).nom ?? ""))),
      )
      .catch(
        (loadError: unknown) =>
          isActive && setError(loadError instanceof Error ? loadError.message : "Une erreur est survenue."),
      );

    return () => {
      isActive = false;
    };
  }, [isShown]);

  return { names, error };
}

function cellLabel(value: unknown) {
  const text = formatTableCellValue(value);

  if (text === "Vrai" || text === "Faux") {
    return text === "Vrai" ? "Oui" : "Non";
  }

  const number = Number(text);

  return text.trim() !== "" && !Number.isNaN(number) ? number.toLocaleString("fr-FR") : text;
}

const tableClassName =
  "border-collapse overflow-hidden rounded-[14px] border-[2.5px] border-[#2b1d14] bg-white text-[17px]";
const headClassName =
  "border-b-2 border-[#eee4d6] bg-[#f6eedf] px-[14px] py-[7px] text-left text-[15px] font-semibold whitespace-nowrap text-[#5c4a3c]";
const cellClassName = "border-b-2 border-[#eee4d6] px-[14px] py-[6px] text-left whitespace-nowrap";
const moreClassName = "px-[14px] py-[6px] text-[15px] text-[#8a7560]";
const unknownClassName = `${cellClassName} text-center font-semibold text-[#8a7560]`;

function Folder() {
  return (
    <div className="relative grid h-[110px] w-[150px] place-items-center rounded-[14px] border-[3px] border-[#2b1d14] bg-[#f6eedf] shadow-[0_4px_0_#2b1d14]">
      <span
        aria-hidden="true"
        className="absolute left-[14px] top-[-14px] h-[14px] w-[56px] rounded-t-[8px] border-[3px] border-b-0 border-[#2b1d14] bg-[#f6eedf]"
      />
    </div>
  );
}

function Piece({ children, label }: { children: ReactNode; label: ReactNode }) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-[8px]"
      initial={{ opacity: 0, y: 8 }}
    >
      {children}
      <span className="text-center text-[16px] font-semibold leading-[1.25] text-[#5c4a3c]">{label}</span>
    </motion.div>
  );
}

// Step 2 in C5 and C7, who only learn that the data was prepared.
export function PreparationBoard({ sheetCount }: { sheetCount: number }) {
  return (
    <div className="flex items-center justify-center gap-[clamp(14px,2vw,30px)] py-[12px]">
      <Piece label={`${sheetCount} fiches`}>
        <div aria-hidden="true" className="grid grid-cols-3 gap-[6px]">
          {Array.from({ length: 6 }, (_, index) => (
            <span className="h-[42px] w-[34px] rounded-[5px] border-2 border-[#2b1d14] bg-white" key={index} />
          ))}
        </div>
      </Piece>
      <Arrow />
      <Piece label="données préparées">
        <Folder />
      </Piece>
      <Arrow />
      <ProgramBox isRunning={false} />
    </div>
  );
}

const Arrow = () => <FiArrowRight aria-hidden="true" className="shrink-0 text-[32px] text-[#2b1d14]" />;

// How one sheet became one row of the prepared data, shown on the step 2 page
// to C4 and C6 (who see the table there). Spinosaurus, because its sheet states all 4
// values in words and matches the table; it was sorted by the team, so it is
// neither the mislabelled dinosaur nor the "mystery" card of the paper sheets.
// Order: the empty row with one colour per column, then each value lights up
// on the sheet and drops into its cell, then the other rows.
const STEP_SECONDS = 1.1;
const FIRST_STEP_AT = 0.9;

// The whole sheet, as the participants saw it at step 1, as tall as the panel
// allows, with a magnifying glass to read it. The 4 values light up one after
// the other: colour and a line under the words, never a frame over them.
function ExampleSheet({ delayOf }: { delayOf: (index: number) => number }) {
  return (
    <figure className="flex shrink-0 flex-col items-center gap-[6px]">
      <SheetLens
        className="aspect-[1409/2000] h-[clamp(280px,calc(100dvh-288px),860px)] rounded-[10px] border-[2.5px] border-[#2b1d14] bg-white shadow-[0_3px_0_#2b1d14]"
        name="example_sheet"
        renderSheet={(isInGlass) => (
          <>
            <Image
              alt={isInGlass ? "" : `Fiche du ${EXAMPLE_DINO}`}
              className="object-contain"
              draggable={false}
              fill
              sizes="760px"
              src={EXAMPLE_SHEET}
            />
            {PREPARED_FEATURES.flatMap((feature, index) =>
              FEATURE_SOURCES[feature].boxes.map((box, boxIndex) => (
                <motion.span
                  animate={{ opacity: 1, scale: 1 }}
                  aria-hidden="true"
                  className="absolute border-b-2 mix-blend-multiply"
                  initial={isInGlass ? false : { opacity: 0, scale: 1.6 }}
                  key={`${feature}-${boxIndex}`}
                  style={{
                    backgroundColor: `${FEATURE_SOURCES[feature].color}40`,
                    borderColor: FEATURE_SOURCES[feature].color,
                    height: percent(box.height + 6, SHEET_SIZE.height),
                    left: percent(box.x - 4, SHEET_SIZE.width),
                    top: percent(box.y - 1, SHEET_SIZE.height),
                    width: percent(box.width + 8, SHEET_SIZE.width),
                  }}
                  transition={{ delay: isInGlass ? 0 : delayOf(index), duration: 0.3 }}
                />
              )),
            )}
          </>
        )}
      />
      <figcaption className="text-[13px] font-semibold text-[#5c4a3c]">Fiche étiquetée par l&apos;équipe</figcaption>
    </figure>
  );
}

// The sheet's row of the prepared data, written as a card (one line per
// column) so it fits next to the whole sheet, without the team's reasons
// for the characteristics: they would influence the group's guess at step 3.
// action: the page's button, beside the sheet so the sheet gets the full height.
export function SheetToTable({ rows, action }: { rows: TrainingTableRow[]; action?: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const example = rows.find((row) => row.nom === EXAMPLE_DINO);
  const boxDelay = (index: number) => (reduceMotion ? 0 : FIRST_STEP_AT + index * STEP_SECONDS);
  const cellDelay = (index: number) => (reduceMotion ? 0 : boxDelay(index) + 0.5);
  const lastDelay = reduceMotion ? 0 : cellDelay(PREPARED_FEATURES.length - 1) + 0.6;

  if (!example) {
    return null;
  }

  return (
    <div className="flex w-full items-center justify-center gap-[clamp(22px,4vw,64px)]">
      <ExampleSheet delayOf={boxDelay} />
      <Arrow />
      <div className="flex flex-col gap-[16px]">
        {/* Alone on its page, so larger than the tables of the scenes. */}
        <table
          className={`${tableClassName} [&_td]:min-w-[clamp(180px,20vw,300px)] [&_td]:px-[22px] [&_td]:py-[clamp(8px,1.5dvh,16px)] [&_td]:text-[clamp(18px,1.7vw,24px)] [&_th]:px-[20px] [&_th]:text-[clamp(16px,1.4vw,20px)]`}
        >
          <tbody>
            <tr>
              <th className={headClassName} scope="row">
                nom
              </th>
              <td className={`${cellClassName} font-semibold`}>{example.nom}</td>
            </tr>
            <tr>
              <th className={headClassName} scope="row">
                régime_alimentaire
              </th>
              <td className={cellClassName}>
                <DietTag diet={example[LABEL]} size="sm" />
              </td>
            </tr>
            {PREPARED_FEATURES.map((feature, index) => (
              <tr key={feature}>
                <th
                  className={headClassName}
                  scope="row"
                  style={{ boxShadow: `inset 5px 0 0 ${FEATURE_SOURCES[feature].color}` }}
                >
                  {feature}
                </th>
                <td className={cellClassName} style={{ backgroundColor: FEATURE_SOURCES[feature].fill }}>
                  <motion.span
                    animate={{ opacity: 1, x: 0 }}
                    className="inline-block font-semibold"
                    initial={{ opacity: 0, x: -18 }}
                    style={{ color: FEATURE_SOURCES[feature].color }}
                    transition={{ delay: cellDelay(index), duration: 0.35 }}
                  >
                    {cellLabel(example[feature])}
                  </motion.span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <motion.p
          animate={{ opacity: 1 }}
          className="text-[17px] font-semibold leading-snug text-[#5c4a3c]"
          initial={{ opacity: 0 }}
          transition={{ delay: lastDelay }}
        >
          Les {rows.length - 1} autres fiches ont été préparées de la même façon.
        </motion.p>
        {action && <div className="flex justify-end">{action}</div>}
      </div>
    </div>
  );
}

// What the scene before step 4 says and shows. Not shown, nothing is loaded.
export function useBridgeScene(isShown: boolean) {
  const { names, error } = useTestNames(isShown);

  const renderScreen = (): SceneScreen | null =>
    names && {
      title: "De nouveaux dinosaures",
      note: "Pas dans les données d'entraînement",
      content: (
        <table className={tableClassName}>
          <thead>
            <tr>
              <th className={headClassName}>nom</th>
              <th className={headClassName}>réponse du programme</th>
              <th className={headClassName}>vrai régime</th>
            </tr>
          </thead>
          <tbody>
            {names.slice(0, SHOWN_TEST_ROWS).map((name) => (
              <tr key={name}>
                <td className={cellClassName}>{name}</td>
                <td className={unknownClassName}>?</td>
                <td className={unknownClassName}>?</td>
              </tr>
            ))}
            <tr>
              <td className={moreClassName} colSpan={3}>
                … et {names.length - SHOWN_TEST_ROWS} autres
              </td>
            </tr>
          </tbody>
        </table>
      ),
    };

  const status: SceneStatus | undefined = !isShown
    ? undefined
    : error
      ? { kind: "error", message: error }
      : names
        ? undefined
        : { kind: "loading" };

  return { lines: names ? [LINE] : [], renderScreen, status };
}
