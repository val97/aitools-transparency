"use client";

import { Suspense, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Surface as HeroSurface, TextArea, Tooltip } from "@heroui/react";
import { GoGear } from "react-icons/go";
import {
  ActivityInstructionsButton,
  ActivityInstructionsOverlay,
  ModellingInstructionsContent,
  type SortConfig,
} from "@/app/components";
import {
  blackBoxUsesSelectedFeatures,
  buildsHiddenGiniTree,
  conditionForStep,
  showsTrainingOutputs,
  revealsModelAfterPredicting,
  showsSelectedFeaturesWithBlackBox,
  showsTrainingDataTables,
  useExperimentCondition,
  dataExposure,
} from "@/app/lib/experimentCondition";
import { readPlace, savePlace } from "@/app/lib/studyPlace";
import { readDinoLabels } from "@/app/lib/dinoLabels";
import { dinoPictureSrc } from "@/app/lib/dinoPictures";
import {
  logAction,
  logScreen,
  logSort,
  markCollectionStepStart,
  readExperimentCollection,
  saveInsideAnswer,
  saveModelEnd,
  saveTrainedTree,
} from "@/app/lib/experimentCollection";
import { useSelectedFeatures } from "@/app/lib/featureSelectionState";
import WhiteBox from "./pageWB";
import {
  MODEL_CONFIG,
  type ModellingCondition,
} from "./modelConfig";
import {
  useResolvedModelInput,
  type ModelInput,
} from "./modelInputs";
import { TrainingWalkthrough } from "./TrainingWalkthrough";
import { FirstQuestion } from "./FirstQuestion";
import { ProgramBox } from "@/app/components/ProgramPictures";
import { TreeWalk } from "./TreeWalk";
import { collectionTreeFromWhiteBoxNodes, Column } from "./ModelReveal";
import { countPredictions, fitBlackBoxModel, PredictionTrainingTableOverlay } from "./PredictionTrainingTableOverlay";
import { buildGreedyGiniTree, buildWhiteBoxPredictionRows } from "./whiteBoxTree";
import { TrainingTableOverlay } from "./TrainingTableOverlay";
import { markModelAsTrained, useModelTrainingResult, type ModelTrainingResult } from "./trainingState";
import { compareCellValues, computeTrainingAccuracy, LABEL_COLUMN, type PredictionTableRow, type TableCellValue } from "./tableRows";
import { DietTag } from "@/app/components/DietTag";
import { STUDY_PAGE_CLASS, StudyFrame } from "@/app/components/StudyFrame";
import { PAGE_BACKGROUND_CLASS, PRIMARY_BUTTON_CLASS, RIGHT_COLOR, SECONDARY_BUTTON_CLASS } from "@/app/lib/uiStyle";
import { TourTipContent } from "../components/TourTip";
import { isGuidedCondition } from "../components/StepBridge";

type ModelCardProps = {
  isTrained: boolean;
  isDisabled?: boolean;
  isTraining?: boolean;
  onTrain: () => void;
};

type TableOverlayState = {
  kind: "training";
  dataFile: ModelInput["data"];
} | {
  kind: "predictions";
  modelInput?: ModelInput;
  rows?: PredictionTableRow[];
} | null;

type SurfaceProps = {
  children: ReactNode;
  className?: string;
  variant?: "secondary" | "tertiary";
};

type ModellingTutorialStep =
  | "training-card"
  | "model-card"
  | "waiting-for-predictions"
  | "prediction-card"
  | "prediction-details"
  | null;

const TRAINING_CARD_HINT =
  "Le programme reçoit les données que vous avez préparées. Le vrai régime alimentaire sert UNIQUEMENT de correction, pour savoir si les dinosaures sont bien classés.";
// C4 to C7. Also written in the saved data, above the answer.
const INSIDE_PROMPT = "À votre avis, que se passe-t-il à l'intérieur du programme ?";
const BLACK_BOX_REFLECTION_PROMPT =
  "Vous ne pouvez pas voir exactement comment le programme différencie herbivores et carnivores, mais essayez de le deviner. Regardez ses réponses : selon vous, quelles caractéristiques a-t-il utilisées ? Expliquez votre raisonnement. Si c'est trop difficile, expliquez aussi pourquoi.";

// C5 and C6 tell the model phase as a story: imagine the inside, choose the
// first question like the program has to (and meet the Gini number), then see
// the whole tree.
const MODEL_REVEAL_PAGES: Record<"rules" | "gini", { step: string; title: string; text: string }> = {
  gini: {
    step: "Partie 2 sur 3",
    title: "Quelle question poser en premier ?",
    text: "Pour décider, le programme pose des questions. Une bonne question fait deux groupes peu mélangés. Cliquez sur celle que vous poseriez.",
  },
  rules: {
    step: "Partie 3 sur 3",
    title: "Comment le programme décide",
    text: "Après chaque question, le programme refait son calcul avec les dinosaures qui restent : les nombres peuvent donc changer. Suivez le dinosaure jusqu'à sa réponse.",
  },
};

// C4 and C7: the page that matches C5/C6's tree page, program still closed.
const CLOSED_ANSWERS_PAGE = {
  step: "Partie 2 sur 2",
  title: "Les réponses du programme, une par une",
  text: "Le programme reste fermé. Les dinosaures de l'entraînement y passent un par un.",
};

function TutorialBackdrop({ onDismiss }: { onDismiss: () => void }) {
  return (
    <button
      type="button"
      aria-label="Passer à l'étape suivante du tutoriel"
      className="fixed inset-0 z-[70] cursor-default bg-black/30"
      onClick={onDismiss}
    />
  );
}

function ModellingTutorialTarget({
  children,
  label,
  onDismiss,
  placement = "top",
  className = "",
}: {
  children: ReactNode;
  label: string;
  onDismiss: () => void;
  placement?: "top" | "right" | "bottom" | "left";
  className?: string;
}) {
  return (
    <Tooltip.Root isOpen>
      <div className={`relative ${className}`}>
        {children}
        <Tooltip.Trigger
          aria-label="Indication pour le tutoriel d'entraînement"
          className="pointer-events-none absolute inset-0 z-[80]"
        />
      </div>
      <TutorialBackdrop onDismiss={onDismiss} />
      <TourTipContent
        label={label}
        onDismiss={onDismiss}
        placement={placement}
        plainClassName="w-[360px] max-w-[360px] rounded-[14px] px-[14px] py-[12px] text-[15px] font-semibold"
      />
    </Tooltip.Root>
  );
}

// The training page's line (C1 to C3).
const TRAINING_PAGE_TEXT =
  "Le programme reçoit les données d'entraînement. Cliquez sur «\u00a0Entraîner\u00a0» pour lancer l'entraînement, puis sur «\u00a0Suite\u00a0».";

// C4 to C7: the page says what to do and what the numbers are, instead of small
// bubbles to click away. Neutral wording: no "learn", "know" or "rule", like the
// paper sheets.
const MIN_TRAINING_MS = 1800;
const GUIDED_TRAINING_TEXT =
  "Les données préparées sont maintenant données au programme : c'est l'entraînement. Lancez-le, puis regardez ce qu'il répond.";
const GUIDED_TRAINED_TEXT =
  "Voici les réponses du programme pour les 10 dinosaures d'entraînement.";

function Surface({ children, className = "", variant = "secondary" }: SurfaceProps) {
  const surfaceColor = variant === "tertiary" ? "bg-[#eaeaea]" : "bg-[#f4f5f7]";

  return (
    <HeroSurface
      variant={variant}
      className={`relative rounded-[24px] ${surfaceColor} shadow-[0_2px_4px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.06),0_0_1px_rgba(0,0,0,0.06)] backdrop-blur-0 ${className}`}
    >
      {children}
    </HeroSurface>
  );
}

function TrainingDataCard({
  condition,
  displayFeatures,
  modelInput,
  onInspectTable,
  tutorialStep = null,
  onTutorialDismiss = () => {},
}: {
  condition: ModellingCondition;
  displayFeatures?: string[];
  modelInput: ModelInput;
  onInspectTable?: () => void;
  tutorialStep?: ModellingTutorialStep;
  onTutorialDismiss?: () => void;
}) {
  const visibleFeatures = displayFeatures ?? (condition === "WB" ? modelInput.features : []);

  const card = (
    <section className="relative flex w-full flex-col gap-[10px] rounded-[24px] bg-white px-[24px] py-[20px] shadow-[0_2px_4px_rgba(0,0,0,0.06),0_-6px_6px_rgba(0,0,0,0.03),0_14px_14px_rgba(0,0,0,0.08)] backdrop-blur-[20px]">
      <p className="text-[16px] font-semibold leading-[1.5] text-black">
        Données d’entraînement :
      </p>

      {visibleFeatures.length > 0 && (
        <div className="flex flex-col gap-[10px]">
          <p className="text-[16px] leading-[1.5] text-black">Caractéristiques :</p>
          <div className="flex flex-wrap gap-[10px]">
            {visibleFeatures.map((feature) => (
              <span
                key={feature}
                className="inline-flex min-h-[26px] items-center justify-center rounded-[6px] bg-[#f4f4f5] px-[8px] text-[13px] font-medium leading-[1.43] text-[#3f3f46] ring-1 ring-inset ring-[#e4e4e7]"
              >
                {feature}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-start justify-between gap-[18px]">
        <div className="flex flex-col gap-[11px]">
          <p className="text-[16px] leading-[1.5] text-black">Données :</p>
          {onInspectTable && (
            <Button
              className="min-h-[32px] rounded-full border border-[#dedee0] bg-white px-[10px] text-[14px] font-medium leading-[20px] text-[#18181b]"
              onPress={onInspectTable}
            >
              Inspecter le tableau
            </Button>
          )}
        </div>

        <div className="flex w-[150px] flex-col gap-[8px]">
          <DietTag diet="carnivore" block>Carnivores : {modelInput.init_carnivores}</DietTag>
          <DietTag diet="herbivore" block>Herbivores : {modelInput.init_herbivores}</DietTag>
        </div>
      </div>
    </section>
  );

  if (tutorialStep === "training-card") {
    return (
      <ModellingTutorialTarget
        label={TRAINING_CARD_HINT}
        onDismiss={onTutorialDismiss}
        placement="bottom"
      >
        {card}
      </ModellingTutorialTarget>
    );
  }

  return card;
}

function BlackBoxedModel({ isTrained, isDisabled = false, isTraining = false, onTrain }: ModelCardProps) {
  // C4 to C7: the same button as everywhere else in the guided version.
  const isGuided = isGuidedCondition(useExperimentCondition());
  const gearClassName = `absolute size-[20px] text-[#18181b] ${isTraining ? "animate-spin" : ""}`;

  return (
    <article className="relative flex h-[200px] w-[275px] flex-col items-center justify-center overflow-hidden rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.06),0_-6px_12px_rgba(0,0,0,0.03),0_14px_28px_rgba(0,0,0,0.08)] backdrop-blur-[20px]">
      <GoGear aria-hidden="true" className={`${gearClassName} left-[10px] top-[10px]`} />
      <GoGear aria-hidden="true" className={`${gearClassName} right-[10px] top-[10px]`} />
      <GoGear aria-hidden="true" className={`${gearClassName} bottom-[10px] left-[10px]`} />
      <GoGear aria-hidden="true" className={`${gearClassName} bottom-[10px] right-[10px]`} />
      <h2 className="mb-[14px] text-center text-[24px] font-bold leading-[1.34] text-black">
        {MODEL_CONFIG.title}
      </h2>
      <Button
        className={
          isGuided && !isTrained && !isTraining
            ? PRIMARY_BUTTON_CLASS
            : `min-h-[40px] rounded-full px-[16px] text-[14px] font-medium ${
                isTrained || isTraining
                  ? "border border-[#dedee0] bg-white text-[#18181b]"
                  : "bg-[#0485f7] text-white hover:bg-[#006fee]"
              }`
        }
        isDisabled={isDisabled}
        onPress={onTrain}
      >
        {isTraining ? "Entraînement..." : isTrained ? "Entraîné" : "Entraîner"}
      </Button>
      {isTraining && (
        <p className="mt-[10px] text-center text-[14px] font-medium leading-[1.43] text-[#71717a]">
          Entraînement en cours...
        </p>
      )}
    </article>
  );
}

function formatTrainingAccuracy(result: ModelTrainingResult) {
  const accuracyPercent = modelTrainingAccuracyPercent(result);

  if (accuracyPercent === null) {
    return null;
  }

  return `${Math.round(accuracyPercent)} %`;
}

function modelTrainingAccuracyPercent(result: ModelTrainingResult | null) {
  const predictionRows = result?.predictionRows;
  const accuracy = result?.trainingAccuracy ?? (
    predictionRows?.length ? computeTrainingAccuracy(predictionRows) : undefined
  );

  if (accuracy === undefined) {
    return null;
  }

  return Number((accuracy * 100).toFixed(1));
}

function ModelSummary({
  result,
  onInspectTable,
  tutorialStep = null,
  onTutorialDismiss = () => {},
}: {
  result: ModelTrainingResult;
  onInspectTable?: () => void;
  tutorialStep?: ModellingTutorialStep;
  onTutorialDismiss?: () => void;
}) {
  const trainingAccuracy = formatTrainingAccuracy(result);
  const inspectButton = onInspectTable ? (
    <Button
      className="min-h-[32px] rounded-full border border-[#dedee0] bg-white px-[10px] text-[14px] font-medium leading-[20px] text-[#18181b]"
      onPress={onInspectTable}
    >
      Inspecter le tableau
    </Button>
  ) : null;

  const card = (
    <div className="flex w-[220px] items-center">
      <Surface variant="tertiary" className="flex min-h-[111px] w-[220px] items-center justify-center px-[22px] py-[16px]">
        <div className="flex w-[177px] flex-col items-center justify-center gap-[8px]">
          <p className="text-center text-[16px] font-semibold leading-[1.4] text-black">
            Réponses du programme :
          </p>
          <DietTag diet="carnivore" block>Carnivores : {result.pred_carnivores}</DietTag>
          <DietTag diet="herbivore" block>Herbivores : {result.pred_herbivores}</DietTag>
          {trainingAccuracy && (
            <span className="flex w-full flex-col items-center rounded-[6px] border border-[#d4d4d8] bg-white px-[10px] py-[4px] text-center text-[13px] leading-[1.3] text-[#18181b]">
              <span className="text-[#52525b]">Taux de bonnes réponses du programme</span>
              <strong className="text-[15px]">{trainingAccuracy}</strong>
            </span>
          )}
          {tutorialStep === "prediction-details" && inspectButton ? (
            <ModellingTutorialTarget
              label="Vous pouvez voir ici le détail des réponses du programme."
              onDismiss={onTutorialDismiss}
              placement="bottom"
            >
              {inspectButton}
            </ModellingTutorialTarget>
          ) : (
            inspectButton
          )}
        </div>
      </Surface>
    </div>
  );

  if (tutorialStep === "prediction-card") {
    return (
      <ModellingTutorialTarget
        label="Voici les réponses du programme pour les 10 dinosaures d'entraînement : combien il en classe carnivores, combien herbivores, et son taux de bonnes réponses."
        onDismiss={onTutorialDismiss}
        placement="bottom"
      >
        {card}
      </ModellingTutorialTarget>
    );
  }

  return card;
}

function formatCellValue(value: TableCellValue) {
  if (value === true || value === "True" || value === "true") {
    return "oui";
  }

  if (value === false || value === "False" || value === "false") {
    return "non";
  }

  return String(value ?? "");
}

function DietBadge({ diet }: { diet: string }) {
  return <DietTag diet={diet} size="sm" />;
}

// Geological periods, oldest first, so sorting "période" follows time
// instead of the alphabet.
const PERIOD_ORDER = [
  "Trias inférieur",
  "Trias moyen",
  "Trias supérieur",
  "Jurassique inférieur",
  "Jurassique moyen",
  "Jurassique supérieur",
  "Crétacé inférieur",
  "Crétacé supérieur",
];
const PREDICTION_COLUMN = "régime_alimentaire_prédit";

function compareTrainingOutputValues(column: string, firstValue: TableCellValue, secondValue: TableCellValue) {
  if (column === "période") {
    const firstIndex = PERIOD_ORDER.indexOf(String(firstValue ?? ""));
    const secondIndex = PERIOD_ORDER.indexOf(String(secondValue ?? ""));

    if (firstIndex !== -1 && secondIndex !== -1) {
      return firstIndex - secondIndex;
    }
  }

  return compareCellValues(firstValue, secondValue);
}

function SortableHeader({
  column,
  label,
  sortConfig,
  onSort,
}: {
  column: string;
  label: string;
  sortConfig: SortConfig;
  onSort: (column: string) => void;
}) {
  const isSorted = sortConfig?.column === column;

  return (
    <th
      className="px-[8px] font-medium"
      aria-sort={isSorted ? sortConfig.direction : "none"}
    >
      <button
        type="button"
        className="flex min-h-[28px] cursor-pointer items-center gap-[6px] whitespace-nowrap text-left font-medium hover:text-[#18181b]"
        title="Cliquer pour trier"
        onClick={() => onSort(column)}
      >
        <span>{label}</span>
        <span className="text-[11px] text-[#71717a]" aria-hidden="true">
          {isSorted ? (sortConfig.direction === "ascending" ? "▲" : "▼") : "↕"}
        </span>
      </button>
    </th>
  );
}

// C4 and C5: the model stays closed; students see what it predicted for
// each training dinosaur and guess the rule behind it.
function TrainingOutputsTable({
  rows,
  features,
}: {
  rows: PredictionTableRow[];
  features: string[];
}) {
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);

  const sortedRows = useMemo(() => {
    if (!sortConfig) {
      return rows;
    }

    return [...rows].sort((firstRow, secondRow) => {
      const comparison = compareTrainingOutputValues(
        sortConfig.column,
        firstRow[sortConfig.column],
        secondRow[sortConfig.column],
      );

      return sortConfig.direction === "ascending" ? comparison : -comparison;
    });
  }, [rows, sortConfig]);

  const updateSort = (column: string) => {
    logSort("program_answers", column, sortConfig);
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

  const rightCount = rows.filter((row) => row[LABEL_COLUMN] === row[PREDICTION_COLUMN]).length;

  return (
    <Column
      title={
        <span className="text-[19px] font-bold" style={{ color: RIGHT_COLOR.text }}>
          ✓ {rightCount} réponses justes sur {rows.length}
        </span>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse whitespace-nowrap text-left text-[clamp(14px,1.15vw,17px)] text-[#18181b] [&_td_span]:min-h-[26px]">
          <thead>
            <tr className="border-b border-[#dedee0] text-[#52525b]">
              <SortableHeader column="nom" label="nom" sortConfig={sortConfig} onSort={updateSort} />
              {features.map((feature) => (
                <SortableHeader key={feature} column={feature} label={feature} sortConfig={sortConfig} onSort={updateSort} />
              ))}
              <SortableHeader
                column={PREDICTION_COLUMN}
                label="réponse du programme"
                sortConfig={sortConfig}
                onSort={updateSort}
              />
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row, index) => (
              <tr key={String(row.nom ?? index)} className="border-b border-[#f0f0f0]">
                <td className="px-[8px] py-[2px] font-medium">
                  <span className="flex items-center gap-[8px]">
                    {dinoPictureSrc(String(row.nom ?? "")) && (
                      <Image alt="" className="h-[26px] w-[36px] shrink-0 object-contain" height={26} src={dinoPictureSrc(String(row.nom ?? "")) ?? ""} width={44} />
                    )}
                    {String(row.nom ?? "")}
                  </span>
                </td>
                {features.map((feature) => (
                  <td key={feature} className="px-[8px] py-[2px]">{formatCellValue(row[feature])}</td>
                ))}
                <td className="px-[8px] py-[2px]">
                  <DietBadge diet={String(row.régime_alimentaire_prédit ?? "")} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Column>
  );
}

// C4 and C5: the greedy Gini tree, kept hidden behind the black-box card.
async function fitHiddenGiniTree(modelInput: ModelInput): Promise<ModelTrainingResult> {
  const nodes = await buildGreedyGiniTree({
    features: modelInput.features,
    labels: readDinoLabels(),
    dataFile: modelInput.data,
  });
  const predictionRows = await buildWhiteBoxPredictionRows(nodes, modelInput.data);

  return {
    ...countPredictions(predictionRows),
    trainingAccuracy: computeTrainingAccuracy(predictionRows),
    predictionRows,
    whiteBoxTree: nodes,
  };
}

function HorizontalSeparator({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-[5px] w-[72px] bg-[#dedee0] ${className}`}
    />
  );
}

function ModellingPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const experimentCondition = useExperimentCondition();
  const resolvedCondition = conditionForStep(experimentCondition, "modelling");
  const condition: ModellingCondition = resolvedCondition ?? "WB";
  const isWhiteBoxTrainingRoute = condition === "WB" && searchParams.get("training") === "1";

  const trainingResult = useModelTrainingResult(condition);
  const isTrained = Boolean(trainingResult);
  const selectedFeatures = useSelectedFeatures();
  const [tableOverlay, setTableOverlay] = useState<TableOverlayState>(null);
  const [isInstructionsOpen, setIsInstructionsOpen] = useState(true);
  // C4 to C7: the page says it all, so the instructions only open when asked for.
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [blackBoxReflection, setBlackBoxReflection] = useState("");
  // C4 to C7: the typed answer. Once saved it is locked, also after a reload:
  // what they see next must not change it.
  const [savedInsideAnswer, setSavedInsideAnswer] = useState(() => {
    const saved = readExperimentCollection().BBModellingAnswers ?? "";

    return saved.startsWith(`${INSIDE_PROMPT}\n`) ? saved.slice(INSIDE_PROMPT.length + 1) : "";
  });
  const [insideAnswer, setInsideAnswer] = useState(() => savedInsideAnswer || (readPlace("insideDraft") ?? ""));
  const isInsideAnswerLocked = savedInsideAnswer !== "";
  const [isBlackBoxTraining, setIsBlackBoxTraining] = useState(false);
  const [blackBoxTrainingError, setBlackBoxTrainingError] = useState<string | null>(null);
  const [tutorialStep, setTutorialStep] = useState<ModellingTutorialStep>(null);
  const [hasStartedTutorial, setHasStartedTutorial] = useState(false);
  const [modelPage, setModelPage] = useState<"guess" | "rules" | "gini" | "answers">(() => readPlace("modelPage") ?? "guess");
  // C5/C6: the question the group would ask first.
  const [firstQuestion, setFirstQuestion] = useState<string | null>(() => readPlace("firstQuestion") ?? null);
  // C4/C7 answers page: "Suite" comes once every dinosaur has passed.
  const [hasSeenAllAnswers, setHasSeenAllAnswers] = useState(() => readPlace("hasSeenAllAnswers") ?? false);
  const finishAnswers = useCallback(() => {
    setHasSeenAllAnswers(true);
    savePlace("hasSeenAllAnswers", true);
  }, []);
  const [isOutputsPageOpen, setIsOutputsPageOpen] = useState(() => readPlace("modelPage") !== undefined);
  const showOutputs = showsTrainingOutputs(experimentCondition);
  // C5 and C7 never saw the prepared data: no values beside the answers either.
  const hidesData = dataExposure(experimentCondition) === "hidden";
  const showTables = showsTrainingDataTables(experimentCondition);
  const revealsModel = revealsModelAfterPredicting(experimentCondition);
  // C4/C7 get one page with the program still closed, matching C5/C6's extra pages.
  const showsClosedAnswers = showOutputs && !revealsModel;

  useEffect(() => {
    markCollectionStepStart("Model");
  }, []);

  const modelScreen =
    modelPage === "rules"
      ? "model_tree"
      : modelPage === "gini"
        ? "model_gini"
        : modelPage === "answers"
          ? "model_answers"
          : showOutputs && isOutputsPageOpen
            ? "model_guess"
            : "model_training";

  // A reload brings the group back to the same page.
  useEffect(() => {
    if (showOutputs && isOutputsPageOpen) {
      savePlace("modelPage", modelPage);
    }
  }, [isOutputsPageOpen, modelPage, showOutputs]);

  useEffect(() => {
    if (resolvedCondition) {
      logScreen(modelScreen);
    }
  }, [modelScreen, resolvedCondition]);

  const modelInput = useResolvedModelInput({
    condition,
    selectedFeatures,
    useSelectedFeatures: blackBoxUsesSelectedFeatures(experimentCondition),
  });
  const trainingDataFeatures =
    condition === "WB"
      ? modelInput.features
      : showsSelectedFeaturesWithBlackBox(experimentCondition)
        ? selectedFeatures
        : [];
  useEffect(() => {
    if (tutorialStep === "waiting-for-predictions" && isTrained) {
      setTutorialStep("prediction-card");
    }
  }, [isTrained, tutorialStep]);

  if (isWhiteBoxTrainingRoute) {
    const isViewingTrainedTree = condition === "WB" && Boolean(trainingResult?.whiteBoxTree?.length);
    const showIntro = condition === "WB" && !isViewingTrainedTree && searchParams.get("intro") === "1";
    const openInstructions = () => setIsInstructionsOpen(true);
    const closeInstructions = () => setIsInstructionsOpen(false);

    return (
      <>
        <WhiteBox
          condition={condition}
          initialNodes={trainingResult?.whiteBoxTree}
          isReadOnly={Boolean(trainingResult?.whiteBoxTree?.length)}
          showIntro={showIntro}
          onShowInstructions={openInstructions}
        />
        {!isViewingTrainedTree && isInstructionsOpen && (
          <ActivityInstructionsOverlay
            title="Consignes"
            onClose={closeInstructions}
            step={3}
          >
            <ModellingInstructionsContent condition="WB" />
          </ActivityInstructionsOverlay>
        )}
      </>
    );
  }

  const openInstructions = () => {
    setTutorialStep(null);
    setHasStartedTutorial(false);
    setIsInstructionsOpen(true);
    setIsHelpOpen(true);
  };
  const closeInstructions = () => {
    setIsInstructionsOpen(false);
    setIsHelpOpen(false);

    // C1 to C3 only: in C4 to C7 the page's line says it.
    if (!hasStartedTutorial && !isGuidedCondition(experimentCondition)) {
      setTutorialStep("training-card");
      setHasStartedTutorial(true);
    }
  };
  const hasPredictionDetails = Boolean(trainingResult?.predictionRows?.length || condition === "BB");
  const advanceTutorial = () => {
    setTutorialStep((currentStep) => {
      if (currentStep === "training-card") {
        return "model-card";
      }

      if (currentStep === "model-card") {
        return isTrained ? "prediction-card" : "waiting-for-predictions";
      }

      if (currentStep === "prediction-card") {
        return hasPredictionDetails ? "prediction-details" : null;
      }

      if (currentStep === "prediction-details") {
        return null;
      }

      return currentStep;
    });
  };

  const trainModel = async () => {
    logAction("model_trained");

    if (condition === "WB") {
      router.push(`/modelling?training=1${!isTrained ? "&intro=1" : ""}`);
      return;
    }

    if (isTrained || isBlackBoxTraining) {
      return;
    }

    setIsBlackBoxTraining(true);
    setBlackBoxTrainingError(null);

    try {
      const [result] = await Promise.all([
        buildsHiddenGiniTree(experimentCondition) ? fitHiddenGiniTree(modelInput) : fitBlackBoxModel(modelInput),
        // C4 to C7: the gears turn for a moment, then the answers come by themselves.
        new Promise((resolve) => window.setTimeout(resolve, showOutputs ? MIN_TRAINING_MS : 0)),
      ]);

      markModelAsTrained(result, condition);
      setIsOutputsPageOpen(showOutputs);
    } catch (error) {
      setBlackBoxTrainingError(error instanceof Error ? error.message : "Une erreur est survenue.");
    } finally {
      setIsBlackBoxTraining(false);
    }
  };
  const isBlackBoxReflectionComplete = (showOutputs ? insideAnswer : blackBoxReflection).trim().length > 0;
  const lockInsideAnswer = () => {
    if (!isInsideAnswerLocked) {
      setSavedInsideAnswer(insideAnswer.trim());
      setInsideAnswer(insideAnswer.trim());
      saveInsideAnswer([INSIDE_PROMPT, insideAnswer.trim()].join("\n"));
    }
  };
  const revealedTree = trainingResult?.whiteBoxTree;
  const openModel = () => {
    if (revealedTree) {
      saveTrainedTree(collectionTreeFromWhiteBoxNodes(revealedTree));
    }

    lockInsideAnswer();
    setModelPage("gini");
  };
  const openAnswers = () => {
    lockInsideAnswer();
    setModelPage("answers");
  };
  const canGoToEvaluation =
    isTrained &&
    (condition !== "BB" || isBlackBoxReflectionComplete) &&
    (revealsModel
      ? modelPage === "rules"
      : showsClosedAnswers
        ? modelPage === "answers" && hasSeenAllAnswers
        : true);
  const goToEvaluation = () => {
    saveModelEnd(
      condition !== "BB"
        ? null
        : showOutputs
          ? [INSIDE_PROMPT, insideAnswer].join("\n")
          : [BLACK_BOX_REFLECTION_PROMPT, blackBoxReflection].join("\n"),
      modelTrainingAccuracyPercent(trainingResult),
    );
    router.push("/evaluation");
  };

  if (!resolvedCondition) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-zinc-50 text-zinc-900">
        <p className="rounded-3xl bg-white p-8 text-lg shadow-lg">
          CONDITION ERROR: Retourner à la page d&apos;accueil pour définir la condition.
        </p>
      </div>
    );
  }

  const instructionsOverlay = (isGuidedCondition(experimentCondition) ? isHelpOpen : isInstructionsOpen) && (
    <ActivityInstructionsOverlay
      title="Consignes"
      onClose={closeInstructions}
      step={3}
    >
      <ModellingInstructionsContent condition={condition} />
    </ActivityInstructionsOverlay>
  );

  if (showOutputs && isOutputsPageOpen && modelPage === "guess" && trainingResult?.predictionRows) {
    return (
      <div className={STUDY_PAGE_CLASS}>
        <ActivityInstructionsButton onPress={openInstructions} progress={revealsModel ? "Partie 1 sur 3" : "Partie 1 sur 2"} step={3} />
        <StudyFrame
          text="Le programme est entraîné. Voici ce qu'il répond pour les 10 dinosaures d'entraînement."
          title="Les réponses du programme"
        >
          <div className="flex min-h-0 w-full flex-1 items-stretch gap-[24px]">
            <TrainingOutputsTable rows={trainingResult.predictionRows} features={hidesData ? [] : modelInput.features} />
            {/* A free answer. No features to tick: they would suggest it. */}
            <section className="flex w-[clamp(290px,24vw,380px)] shrink-0 flex-col gap-[16px]">
              <ProgramBox isRunning={false} large />
              <label className="flex min-h-0 flex-1 flex-col gap-[10px]">
                <span className="text-pretty text-[19px] font-semibold leading-[1.4]">{INSIDE_PROMPT}</span>
                <textarea
                  className={`min-h-[96px] w-full flex-1 resize-none rounded-[14px] border-2 px-[14px] py-[12px] text-[16px] leading-[1.5] text-[#18181b] outline-none placeholder:text-[#71717a] ${
                    isInsideAnswerLocked
                      ? "border-transparent bg-[#f6f1e7]"
                      : "border-[#a9c8f5] bg-white focus:border-[#006fee]"
                  }`}
                  onChange={(event) => {
                    setInsideAnswer(event.target.value);
                    savePlace("insideDraft", event.target.value);
                  }}
                  placeholder="Écrivez votre réponse ici…"
                  readOnly={isInsideAnswerLocked}
                  value={insideAnswer}
                />
              </label>
            </section>
          </div>
          <div className="flex justify-between">
            <Button className={SECONDARY_BUTTON_CLASS} onPress={() => setIsOutputsPageOpen(false)}>
              Retour
            </Button>
            {revealsModel ? (
              <Button className={PRIMARY_BUTTON_CLASS} isDisabled={!revealedTree?.length || !isBlackBoxReflectionComplete} onPress={openModel}>
                Voir l&apos;intérieur du programme
              </Button>
            ) : (
              <Button className={PRIMARY_BUTTON_CLASS} isDisabled={!isBlackBoxReflectionComplete} onPress={openAnswers}>
                Suite
              </Button>
            )}
          </div>
        </StudyFrame>
        {instructionsOverlay}
      </div>
    );
  }

  if (modelPage === "answers" && trainingResult?.predictionRows) {
    return (
      <div className={STUDY_PAGE_CLASS}>
        <ActivityInstructionsButton onPress={openInstructions} progress={CLOSED_ANSWERS_PAGE.step} step={3} />
        <StudyFrame text={CLOSED_ANSWERS_PAGE.text} title={CLOSED_ANSWERS_PAGE.title}>
          <TrainingWalkthrough
            rows={trainingResult.predictionRows}
            features={hidesData ? undefined : modelInput.features}
            hasFinished={hasSeenAllAnswers}
            isPaused={isHelpOpen}
            onFinish={finishAnswers}
            back={
              <Button className={SECONDARY_BUTTON_CLASS} onPress={() => setModelPage("guess")}>
                Retour
              </Button>
            }
            next={
              <Button className={PRIMARY_BUTTON_CLASS} isDisabled={!canGoToEvaluation} onPress={goToEvaluation}>
                Suite
              </Button>
            }
          />
        </StudyFrame>
        {instructionsOverlay}
      </div>
    );
  }

  if (modelPage === "rules" && revealedTree && trainingResult?.predictionRows) {
    return (
      <div className={STUDY_PAGE_CLASS}>
        <ActivityInstructionsButton onPress={openInstructions} progress={MODEL_REVEAL_PAGES.rules.step} step={3} />
        <StudyFrame growsWithContent text={MODEL_REVEAL_PAGES.rules.text} title={MODEL_REVEAL_PAGES.rules.title}>
          <TreeWalk
            rows={trainingResult.predictionRows}
            nodes={revealedTree}
            isPaused={isHelpOpen}
            back={
              <Button className={SECONDARY_BUTTON_CLASS} onPress={() => setModelPage("gini")}>
                Retour
              </Button>
            }
            next={
              <Button className={PRIMARY_BUTTON_CLASS} onPress={goToEvaluation}>
                Suite
              </Button>
            }
          />
        </StudyFrame>
        {instructionsOverlay}
      </div>
    );
  }

  if (modelPage === "gini" && revealedTree?.length && trainingResult?.predictionRows) {
    return (
      <div className={STUDY_PAGE_CLASS}>
        <ActivityInstructionsButton onPress={openInstructions} progress={MODEL_REVEAL_PAGES.gini.step} step={3} />
        <StudyFrame text={MODEL_REVEAL_PAGES.gini.text} title={MODEL_REVEAL_PAGES.gini.title}>
          <FirstQuestion
            root={revealedTree.find((node) => node.id === "root") ?? revealedTree[0]}
            features={modelInput.features}
            choice={firstQuestion}
            onChoose={(feature) => {
              setFirstQuestion(feature);
              savePlace("firstQuestion", feature);
            }}
            back={
              <Button className={SECONDARY_BUTTON_CLASS} onPress={() => setModelPage("guess")}>
                Retour
              </Button>
            }
            next={
              <Button
                className={PRIMARY_BUTTON_CLASS}
                isDisabled={firstQuestion === null}
                onPress={() => setModelPage("rules")}
              >
                Voir toutes les questions
              </Button>
            }
          />
        </StudyFrame>
        {instructionsOverlay}
      </div>
    );
  }

  const trainingPageBody = (
    <>

          <section className={`flex w-full items-center justify-center overflow-x-auto py-[18px] ${showOutputs ? "min-h-0 flex-1" : ""}`} aria-label="Programme à entraîner">
            <div className="flex min-w-max items-center justify-center">
              {/* C4 to C7: narrower on small windows, so the three cards fit side by side. */}
              <div className={`shrink-0 ${showOutputs ? "w-[clamp(400px,34vw,545px)]" : "w-[545px]"}`}>
                <TrainingDataCard
                  condition={condition}
                  displayFeatures={trainingDataFeatures}
                  modelInput={modelInput}
                  onInspectTable={
                    showTables
                      ? () => {
                          logAction("table_opened:training_data");
                          setTableOverlay({ kind: "training", dataFile: modelInput.data });
                        }
                      : undefined
                  }
                  tutorialStep={tutorialStep}
                  onTutorialDismiss={advanceTutorial}
                />
              </div>
              <HorizontalSeparator />
              <div className="shrink-0">
                {tutorialStep === "model-card" ? (
                  <ModellingTutorialTarget
                    label="Cliquez sur « Entraîner » pour lancer l'entraînement du programme."
                    onDismiss={advanceTutorial}
                    placement="bottom"
                  >
                    <BlackBoxedModel
                      isDisabled={condition === "BB" && (isTrained || isBlackBoxTraining)}
                      isTrained={isTrained}
                      isTraining={isBlackBoxTraining}
                      onTrain={trainModel}
                    />
                  </ModellingTutorialTarget>
                ) : (
                  <BlackBoxedModel
                    isDisabled={condition === "BB" && (isTrained || isBlackBoxTraining)}
                    isTrained={isTrained}
                    isTraining={isBlackBoxTraining}
                    onTrain={trainModel}
                  />
                )}
              </div>
              {isTrained && trainingResult && (
                <>
                  <HorizontalSeparator />
                  <div className="shrink-0">
                    <ModelSummary
                      result={trainingResult}
                      onInspectTable={
                        !showTables || showOutputs
                          ? undefined
                          : trainingResult.predictionRows?.length
                          ? () => setTableOverlay({ kind: "predictions", modelInput, rows: trainingResult.predictionRows })
                          : condition === "BB"
                          ? () => setTableOverlay({ kind: "predictions", modelInput })
                          : undefined
                      }
                      tutorialStep={tutorialStep}
                      onTutorialDismiss={advanceTutorial}
                    />
                  </div>
                </>
              )}
            </div>
          </section>

          {condition === "BB" && blackBoxTrainingError && (
            <p className="rounded-[12px] bg-white px-[18px] py-[12px] text-[14px] font-medium text-[#b42318]">
              {blackBoxTrainingError}
            </p>
          )}

          {condition === "BB" && isTrained && !showOutputs && (
            <section className="flex w-full flex-col gap-[12px]">
              <h2 className="text-[16px] font-medium leading-[1.43] text-[#18181b]">
                {BLACK_BOX_REFLECTION_PROMPT}
              </h2>
              <label className="flex min-h-[160px] min-w-0 flex-col gap-[6px]">
                <TextArea
                  className="h-full w-full flex-1 [&>div]:h-full [&>div]:w-full [&_textarea]:min-h-[128px] [&_textarea]:resize-none [&_textarea]:text-[14px]"
                  onChange={(event) => setBlackBoxReflection(event.target.value)}
                  placeholder="Votre réponse…"
                  value={blackBoxReflection}
                />
              </label>
            </section>
          )}

          <div className="flex justify-end">
            <Button
              className={
                showOutputs
                  ? PRIMARY_BUTTON_CLASS
                  : "min-h-[40px] rounded-[22px] bg-[#006fee] px-[18px] text-[15px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-45"
              }
              isDisabled={showOutputs ? !isTrained : !canGoToEvaluation}
              onPress={showOutputs ? () => setIsOutputsPageOpen(true) : goToEvaluation}
            >
              Suite
            </Button>
          </div>
    </>
  );

  return (
    <div className={showOutputs ? STUDY_PAGE_CLASS : `relative flex min-h-dvh w-full items-center justify-center overflow-hidden p-[40px] text-[#18181b] ${PAGE_BACKGROUND_CLASS}`}>
      <ActivityInstructionsButton onPress={openInstructions} step={3} />
      {showOutputs ? (
        <StudyFrame
          text={isTrained ? GUIDED_TRAINED_TEXT : GUIDED_TRAINING_TEXT}
          title="Entraînement du programme"
        >
          {trainingPageBody}
        </StudyFrame>
      ) : (
        <Surface className="relative flex min-h-[calc(100dvh-80px)] w-full max-w-[1351px] flex-col justify-center gap-[21px] p-[40px]">
          <main className="relative flex w-full flex-col justify-center gap-[21px]">
            <div className="w-full text-black">
              <h1 className="text-[24px] font-bold leading-[1.34]">Entraînement du programme</h1>
              <p className="mt-[9px] w-full text-[16px] leading-[1.5]">{TRAINING_PAGE_TEXT}</p>
            </div>
            {trainingPageBody}
          </main>
        </Surface>
      )}
      {tableOverlay && (
        tableOverlay.kind === "training" ? (
          <TrainingTableOverlay
            dataFile={tableOverlay.dataFile}
            keepsFocus={isGuidedCondition(experimentCondition)}
            onClose={() => {
              logAction("table_closed:training_data");
              setTableOverlay(null);
            }}
          />
        ) : (
          <PredictionTrainingTableOverlay
            modelInput={tableOverlay.modelInput}
            rows={tableOverlay.rows}
            onClose={() => setTableOverlay(null)}
          />
        )
      )}
      {instructionsOverlay}
    </div>
  );
}

export default function ModellingPage() {
  return (
    <Suspense fallback={null}>
      <ModellingPageContent />
    </Suspense>
  );
}
