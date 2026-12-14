"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@heroui/react";
import { ActivityInstructionsButton, DataTable, type SortConfig } from "@/app/components";
import { logSort, saveFeatureSelectionEnd } from "@/app/lib/experimentCollection";
import { type DataExposure } from "@/app/lib/experimentCondition";
import { writeSelectedFeatures } from "@/app/lib/featureSelectionState";
import { PREPARED_FEATURES } from "@/app/lib/fixedData";
import { STUDY_PAGE_CLASS, StudyFrame } from "@/app/components/StudyFrame";
import { PreparationBoard, SheetToTable } from "@/app/components/BridgeScene";
import { MentorStage } from "@/app/components/MentorStage";
import { ink } from "@/app/components/sceneStyle";
import { EXAMPLE_DINO, FEATURE_SOURCES } from "@/app/components/sheetSources";
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from "@/app/lib/uiStyle";
import { compareCellValues, loadLabelledTrainingRows, type TrainingTableRow } from "@/app/modelling/tableRows";

const LABEL_COLUMN = "régime_alimentaire";
const TABLE_HEADERS = ["nom", LABEL_COLUMN, ...PREPARED_FEATURES];
const FIRST_LIGHT_AT = 0.2;
const LIGHT_STEP_SECONDS = 0.3;

type PreparedDataProps = {
  exposure: DataExposure;
  // The example plays once the instructions are closed, and again each time.
  isBehindInstructions?: boolean;
  onShowInstructions?: () => void;
};

// C4 to C7: the archaeologists already labelled the dinosaurs and chose the
// features. C4 and C6 first see how one sheet became one row (the same
// example as the 2 -> 3 transition), then the whole table with that row's
// values and their columns in the sheet's colours; C5 and C7 only read that
// the data exists. No question here: the trial run asks it on the pre/post sheet.
export default function PreparedData({
  exposure,
  isBehindInstructions = false,
  onShowInstructions,
}: PreparedDataProps) {
  const router = useRouter();
  const [rows, setRows] = useState<TrainingTableRow[]>([]);
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isExposed = exposure === "exposed";
  const reduceMotion = useReducedMotion();
  // C4 and C6 first see how one sheet became one row, then the whole table.
  const [chosenView, setView] = useState<"example" | "table">("example");
  // Without the data there is no example, so the table's error is shown.
  const view = errorMessage ? "table" : chosenView;

  useEffect(() => {
    if (!isExposed) {
      return;
    }

    let isActive = true;

    loadLabelledTrainingRows("df_train.csv")
      .then((table) => {
        if (isActive) {
          setRows(table.rows);
        }
      })
      .catch((error: unknown) => {
        if (isActive) {
          setErrorMessage(error instanceof Error ? error.message : "Une erreur est survenue.");
        }
      });

    return () => {
      isActive = false;
    };
  }, [isExposed]);

  const sortedRows = useMemo(() => {
    if (!sortConfig) {
      return rows;
    }

    return [...rows].sort((firstRow, secondRow) => {
      const comparison = compareCellValues(firstRow[sortConfig.column], secondRow[sortConfig.column]);

      return sortConfig.direction === "ascending" ? comparison : -comparison;
    });
  }, [rows, sortConfig]);

  const updateSort = (column: string) => {
    logSort("data_preparation", column, sortConfig);
    setSortConfig((currentSort) => {
      if (currentSort?.column !== column) {
        return { column, direction: "ascending" };
      }

      return {
        column,
        direction: currentSort.direction === "ascending" ? "descending" : "ascending",
      };
    });
  };

  const goToNextStep = () => {
    writeSelectedFeatures(PREPARED_FEATURES);
    saveFeatureSelectionEnd({ selectedFeatures: PREPARED_FEATURES });
    router.push("/modelling");
  };

  if (!isExposed) {
    return (
      <div className={STUDY_PAGE_CLASS}>
        {onShowInstructions && <ActivityInstructionsButton onPress={onShowInstructions} step={2} />}
        <MentorStage
          actions={
            <Button className={ink.button} onPress={goToNextStep}>
              Suite
            </Button>
          }
          board={<PreparationBoard sheetCount={10} />}
          mood="happy"
          text="Merci ! Mon équipe a ensuite préparé ces fiches pour le programme."
          title="Préparation des données"
        />
      </div>
    );
  }

  // In the full table, the example's values and their columns light up one
  // after the other, in the colours of the example sheet.
  const lightUpAt = (index: number) => (reduceMotion ? 0 : FIRST_LIGHT_AT + index * LIGHT_STEP_SECONDS);

  return (
    <div className={STUDY_PAGE_CLASS}>
      {onShowInstructions && <ActivityInstructionsButton onPress={onShowInstructions} step={2} />}
      <StudyFrame
        maxWidth="max-w-[1280px]"
        text="Mon équipe a préparé les fiches pour le programme : le régime alimentaire de chaque dinosaure, et 4 caractéristiques choisies pour aider à distinguer les carnivores des herbivores."
        title="Préparation des données"
      >
        {view === "table" && (
          <section className="flex shrink-0 flex-col gap-[6px]" aria-label="Caractéristiques choisies">
            <div className="flex flex-wrap items-center gap-[10px]">
              <p className="text-[16px] font-semibold text-[#2b1d14]">Caractéristiques choisies par l&apos;équipe :</p>
              {PREPARED_FEATURES.map((feature) => (
                <span
                  key={feature}
                  className="inline-flex min-h-[28px] items-center gap-[7px] rounded-full border-[1.5px] bg-white px-[11px] text-[14px] font-semibold"
                  style={{ borderColor: FEATURE_SOURCES[feature].color, color: FEATURE_SOURCES[feature].color }}
                >
                  <span
                    aria-hidden="true"
                    className="size-[9px] rounded-full"
                    style={{ backgroundColor: FEATURE_SOURCES[feature].color }}
                  />
                  {feature}
                </span>
              ))}
            </div>
          </section>
        )}

        {view === "example" && (
          <div className="flex min-h-0 flex-1 items-center justify-center">
            {!isBehindInstructions && (
              <SheetToTable
                action={
                  <Button className={PRIMARY_BUTTON_CLASS} onPress={() => setView("table")}>
                    Voir le tableau complet
                  </Button>
                }
                rows={rows}
              />
            )}
          </div>
        )}

        {view === "table" && (
          <div className="flex min-h-0 flex-1">
            <div className="min-h-0 min-w-0 flex-1 overflow-auto rounded-[12px] border-[2.5px] border-[#2b1d14] bg-white [&_table]:text-[16px] [&_td]:leading-[1.25] [&_td]:py-[clamp(4px,calc((100dvh-620px)/20),10px)]">
              {errorMessage ? (
                <p className="p-[20px] text-[16px] text-[#b42318]">{errorMessage}</p>
              ) : (
                <DataTable
                  headers={TABLE_HEADERS}
                  rows={sortedRows}
                  sortConfig={sortConfig}
                  onSort={updateSort}
                  getRowKey={(row) => row.nom}
                  renderHeaderAdornment={(header) =>
                    FEATURE_SOURCES[header] ? (
                      <motion.span
                        animate={{ scaleX: 1 }}
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[4px] origin-left"
                        initial={{ scaleX: 0 }}
                        style={{ backgroundColor: FEATURE_SOURCES[header].color }}
                        transition={{ delay: lightUpAt(PREPARED_FEATURES.indexOf(header)) + 0.3, duration: 0.35 }}
                      />
                    ) : null
                  }
                  renderCell={(row, header, _rowIndex, _columnIndex, defaultContent) => {
                    const content =
                      defaultContent === "Vrai" ? "Oui" : defaultContent === "Faux" ? "Non" : defaultContent;

                    if (row.nom !== EXAMPLE_DINO) {
                      return content;
                    }

                    if (header === "nom") {
                      return <span className="font-bold text-[#2b1d14]">{defaultContent}</span>;
                    }

                    const source = FEATURE_SOURCES[header];

                    return source ? (
                      <motion.span
                        animate={{ backgroundColor: source.fill, color: source.color }}
                        className="-mx-[6px] inline-block rounded-[4px] px-[6px] font-semibold"
                        initial={{ backgroundColor: "rgba(0,0,0,0)", color: "#27272a" }}
                        transition={{ delay: lightUpAt(PREPARED_FEATURES.indexOf(header)) + 0.3, duration: 0.35 }}
                      >
                        {content}
                      </motion.span>
                    ) : (
                      content
                    );
                  }}
                />
              )}
            </div>
          </div>
        )}

        {/* The example has its button beside the sheet. */}
        {view === "table" && (
          <div className="flex shrink-0 items-center justify-end gap-[16px]">
            <Button className={SECONDARY_BUTTON_CLASS} onPress={() => setView("example")}>
              Revoir l&apos;exemple
            </Button>
            <Button className={PRIMARY_BUTTON_CLASS} onPress={goToNextStep}>
              Suite
            </Button>
          </div>
        )}
      </StudyFrame>
    </div>
  );
}
