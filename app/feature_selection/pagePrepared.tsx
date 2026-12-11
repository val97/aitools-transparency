"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { ActivityInstructionsButton, DataTable, type SortConfig } from "@/app/components";
import { logSort, saveFeatureSelectionEnd } from "@/app/lib/experimentCollection";
import { type DataExposure } from "@/app/lib/experimentCondition";
import { writeSelectedFeatures } from "@/app/lib/featureSelectionState";
import { PREPARED_FEATURES, PREPARED_FEATURES_REASON } from "@/app/lib/fixedData";
import { PAGE_BACKGROUND_CLASS } from "@/app/lib/uiStyle";
import { compareCellValues, loadLabelledTrainingRows, type TrainingTableRow } from "@/app/modelling/tableRows";

const LABEL_COLUMN = "régime_alimentaire";
const TABLE_HEADERS = ["nom", LABEL_COLUMN, ...PREPARED_FEATURES];

type PreparedDataProps = {
  exposure: DataExposure;
  onShowInstructions?: () => void;
};

// C4 and C5: the archaeologists already labelled the dinosaurs and chose the
// features. C4 shows the prepared table; C5 only says that it exists. No
// question here: the trial run asks it on the pre/post sheet.
export default function PreparedData({ exposure, onShowInstructions }: PreparedDataProps) {
  const router = useRouter();
  const [rows, setRows] = useState<TrainingTableRow[]>([]);
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isExposed = exposure === "exposed";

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

  return (
    <div
      className={`relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-[50px] py-[60px] text-[#18181b] ${PAGE_BACKGROUND_CLASS}`}
    >
      {onShowInstructions && <ActivityInstructionsButton onPress={onShowInstructions} />}
      <main className="relative flex max-h-[calc(100dvh-120px)] w-full max-w-[1280px] flex-col gap-[24px] overflow-hidden rounded-[24px] border border-[#dedee0] bg-[#f4f5f7] p-[32px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]">
        <div className="flex flex-col gap-[8px]">
          <p className="text-[16px] font-medium text-[#52525b]">Étape 2 sur 4</p>
          <h1 className="text-[40px] font-bold leading-[1.1]">Préparation des données</h1>
          <p className="max-w-[1100px] text-[18px] leading-[1.45] text-[#3f3f46]">
            {isExposed
              ? "L'équipe d'archéologues a préparé ce tableau pour le programme. Il contient le régime alimentaire qu'elle a attribué à chaque dinosaure et les 4 caractéristiques qu'elle a choisies."
              : "Les données ont été préparées pour le programme."}
          </p>
        </div>

        {isExposed && (
          <section className="flex flex-col gap-[10px] rounded-[16px] bg-white px-[20px] py-[16px]" aria-label="Caractéristiques choisies">
            <div className="flex flex-wrap items-center gap-[10px]">
              <p className="text-[15px] font-semibold">Caractéristiques choisies par l&apos;équipe :</p>
              {PREPARED_FEATURES.map((feature) => (
                <span
                  key={feature}
                  className="inline-flex min-h-[26px] items-center rounded-[6px] bg-[#f4f4f5] px-[10px] text-[14px] font-medium text-[#3f3f46] ring-1 ring-inset ring-[#e4e4e7]"
                >
                  {feature}
                </span>
              ))}
            </div>
            <p className="text-[14px] leading-[1.4] text-[#52525b]">«&nbsp;{PREPARED_FEATURES_REASON}&nbsp;»</p>
          </section>
        )}

        {isExposed && (
          <div className="min-h-0 overflow-auto rounded-[8px] border border-[#dedee0] bg-white">
            {errorMessage ? (
              <p className="p-[20px] text-[16px] text-[#b42318]">{errorMessage}</p>
            ) : (
              <DataTable
                headers={TABLE_HEADERS}
                rows={sortedRows}
                sortConfig={sortConfig}
                onSort={updateSort}
                getRowKey={(row) => row.nom}
              />
            )}
          </div>
        )}

        <div className="flex justify-end">
          <Button
            className="min-h-[40px] rounded-[22px] bg-[#006fee] px-[18px] text-[15px] font-medium text-white"
            onPress={goToNextStep}
          >
            Suite
          </Button>
        </div>
      </main>
    </div>
  );
}
