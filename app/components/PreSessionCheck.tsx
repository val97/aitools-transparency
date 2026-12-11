"use client";

import { useEffect, useState } from "react";
import { type ExperimentCondition } from "@/app/lib/experimentCondition";
import { ARCHAEOLOGIST_DIETS, PREPARED_FEATURES } from "@/app/lib/fixedData";
import { storedSessionKeys } from "@/app/lib/sessionReset";
import { PROBE_CARDS, RESEARCHER_CODE, type ProbeCard } from "@/app/lib/sheetPauses";
import { collectionTreeFromWhiteBoxNodes, displayQuestion } from "@/app/modelling/ModelReveal";
import { MODEL_CONFIG } from "@/app/modelling/modelConfig";
import { loadCsvTable } from "@/app/modelling/tableRows";
import { buildGreedyGiniTree, predictRowWithWhiteBoxTree } from "@/app/modelling/whiteBoxTree";
import { describeCondition } from "./ConditionPicker";
import { ALL_KEYS, DEVELOPER_KEYS, type IdentificationGroup, KEYS_TO_COND_AND_GROUP } from "./key";
import { findOtherTabs } from "./OpenTabs";

// "Vérification" tab of the start page, to run on each computer before a
// session. None of the checks reads participant data.

type Status = "ok" | "warn" | "fail";
type Check = { label: string; status: Status; detail: string };
type ServerCheck = {
  isProduction: boolean;
  dataFolder: { ok: boolean; path: string; error?: string };
  pythonServer: { ok: boolean; url: string; error?: string };
};

// The program every C4–C7 group trains, and that answers in Run 1, written as
// the session data saves it (TrainedTree). If the data or the labels are
// changed on purpose, copy the new tree from the failed check.
const EXPECTED_TREE = {
  "période = Jurassique supérieur": {
    yes: "herbivore",
    no: {
      "poids (kg) ≥ 4000": {
        yes: { "longueur (m) ≥ 12": { yes: "carnivore", no: "herbivore" } },
        no: "carnivore",
      },
    },
  },
};
// Its scores: on the archaeologists' labels (Styracosaurus wrongly marked
// carnivore) and on the 10 new dinosaurs of the evaluation.
const EXPECTED_TRAINING_PERCENT = 100;
const EXPECTED_TEST_PERCENT = 30;
const RUN1_CARD_COUNT = 6;
// The tree page and the evaluation cards were laid out for 1440 × 900.
const MIN_WINDOW = { width: 1280, height: 700 };

const CONDITION_ROWS: ExperimentCondition[] = ["C4", "C5", "C6", "C7", "C1", "C2", "C3"];
const GROUPS: IdentificationGroup[] = [1, 2, "dev"];

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function probeName(card: ProbeCard) {
  return card.changed ? `${card.title} (${card.values[card.changed.feature]})` : card.title;
}

function percent(correct: number, total: number) {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}

async function serverChecks(): Promise<Check[]> {
  let result: ServerCheck;

  try {
    const response = await fetch("/api/check", { cache: "no-store" });

    result = (await response.json()) as ServerCheck;
  } catch (error) {
    return [{ label: "Serveur de l'application", status: "fail", detail: `Ne répond pas : ${errorText(error)}` }];
  }

  const { isProduction, dataFolder, pythonServer } = result;

  return [
    isProduction
      ? { label: "Mode de lancement", status: "ok", detail: "Production (npm run study) : les pages s'ouvrent vite." }
      : {
          label: "Mode de lancement",
          status: "warn",
          detail:
            "Développement (npm run dev) : chaque page met quelques secondes à s'ouvrir la première fois. Pour une session, lancez npm run study.",
        },
    pythonServer.ok
      ? { label: "Serveur Python", status: "ok", detail: `Il répond (${pythonServer.url}).` }
      : {
          label: "Serveur Python",
          status: "fail",
          detail: `Il ne répond pas (${pythonServer.url}) : lancez npm run study. ${pythonServer.error ?? ""}`,
        },
    dataFolder.ok
      ? { label: "Enregistrement", status: "ok", detail: `Les sessions seront enregistrées dans ${dataFolder.path}.` }
      : {
          label: "Enregistrement",
          status: "fail",
          detail: `Impossible d'écrire dans ${dataFolder.path} : ${dataFolder.error ?? ""}`,
        },
  ];
}

// Builds the program exactly as Run 1 and the modelling page do.
async function programChecks(): Promise<Check[]> {
  try {
    const nodes = await buildGreedyGiniTree({
      features: PREPARED_FEATURES,
      labels: ARCHAEOLOGIST_DIETS,
      dataFile: MODEL_CONFIG.data,
    });
    const [training, test, run1] = await Promise.all([
      loadCsvTable(MODEL_CONFIG.data),
      loadCsvTable("df_test.csv"),
      loadCsvTable("run1/df_test.csv"),
    ]);
    const tree = JSON.stringify(collectionTreeFromWhiteBoxNodes(nodes));
    const questions = nodes
      .flatMap((node) => (node.selectedSplit && node.leftId && node.rightId ? [displayQuestion(node.selectedSplit)] : []))
      .join(" · ");
    const trainingPercent = percent(
      training.rows.filter((row) => predictRowWithWhiteBoxTree(row, nodes) === ARCHAEOLOGIST_DIETS[row.nom]).length,
      training.rows.length,
    );
    const testPercent = percent(
      test.rows.filter((row) => predictRowWithWhiteBoxTree(row, nodes) === row["régime_alimentaire"]).length,
      test.rows.length,
    );
    const run1Names = run1.rows.slice(0, RUN1_CARD_COUNT).map((row) => row.nom);
    const probes = Object.values(PROBE_CARDS).map((card) => ({
      card,
      answer: predictRowWithWhiteBoxTree(card.values, nodes),
    }));
    const wrongProbes = probes.filter(({ card, answer }) => answer !== card.programAnswer);

    return [
      tree === JSON.stringify(EXPECTED_TREE)
        ? { label: "Programme", status: "ok", detail: `Les questions prévues : ${questions}` }
        : { label: "Programme", status: "fail", detail: `Ce n'est pas celui prévu. Questions : ${questions}. Arbre : ${tree}` },
      trainingPercent === EXPECTED_TRAINING_PERCENT && testPercent === EXPECTED_TEST_PERCENT
        ? {
            label: "Scores du programme",
            status: "ok",
            detail: `${trainingPercent} % sur les ${training.rows.length} dinosaures d'entraînement, ${testPercent} % sur les ${test.rows.length} nouveaux.`,
          }
        : {
            label: "Scores du programme",
            status: "fail",
            detail: `Prévus : ${EXPECTED_TRAINING_PERCENT} % et ${EXPECTED_TEST_PERCENT} %. Obtenus : ${trainingPercent} % et ${testPercent} %.`,
          },
      run1Names.length === RUN1_CARD_COUNT
        ? { label: "Échauffement (Run 1)", status: "ok", detail: `${run1Names.length} dinosaures : ${run1Names.join(", ")}.` }
        : {
            label: "Échauffement (Run 1)",
            status: "fail",
            detail: `${run1Names.length} dinosaures dans public/data/run1/df_test.csv au lieu de ${RUN1_CARD_COUNT}.`,
          },
      wrongProbes.length === 0
        ? {
            label: "Dinosaures des feuilles",
            status: "ok",
            detail: `Le programme répond comme prévu : ${probes
              .map(({ card, answer }) => `${probeName(card)} ${answer}`)
              .join(", ")}.`,
          }
        : {
            label: "Dinosaures des feuilles",
            status: "fail",
            detail: `Pas les réponses prévues dans app/lib/sheetPauses.ts : ${wrongProbes
              .map(({ card, answer }) => `${probeName(card)} ${answer} au lieu de ${card.programAnswer}`)
              .join(", ")}.`,
          },
    ];
  } catch (error) {
    return [
      {
        label: "Programme",
        status: "fail",
        detail: `Impossible de le construire : ${errorText(error)} Le serveur Python est-il lancé ?`,
      },
    ];
  }
}

async function browserChecks(): Promise<Check[]> {
  const otherTabs = await findOtherTabs();
  const { innerWidth: width, innerHeight: height } = window;
  const hasLeftovers = storedSessionKeys().length > 0;

  return [
    otherTabs.length === 0
      ? { label: "Onglets", status: "ok", detail: "Aucun autre onglet de l'application n'est ouvert dans ce navigateur." }
      : {
          label: "Onglets",
          status: "warn",
          detail: `Autres onglets de l'application ouverts (${otherTabs
            .map((path) => (path === "/" ? "page d'accueil" : path))
            .join(", ")}) : fermez-les, ils écrivent dans les mêmes données que le groupe.`,
        },
    width >= MIN_WINDOW.width && height >= MIN_WINDOW.height
      ? { label: "Taille de la fenêtre", status: "ok", detail: `${width} × ${height} pixels.` }
      : {
          label: "Taille de la fenêtre",
          status: "warn",
          detail: `${width} × ${height} pixels : l'arbre et les cartes seront petits. Agrandissez la fenêtre ou passez en plein écran (au moins ${MIN_WINDOW.width} × ${MIN_WINDOW.height}).`,
        },
    {
      label: "Données du navigateur",
      status: "ok",
      detail: hasLeftovers
        ? "Il reste des données d'une session précédente : elles seront effacées quand le groupe validera ses codes."
        : "Vides.",
    },
  ];
}

const STATUS_STYLES: Record<Status, { icon: string; className: string }> = {
  ok: { icon: "✓", className: "bg-emerald-50 text-emerald-700" },
  warn: { icon: "!", className: "bg-amber-50 text-amber-700" },
  fail: { icon: "✗", className: "bg-red-50 text-red-700" },
};

function summary(checks: Check[]) {
  const failures = checks.filter((check) => check.status === "fail").length;
  const warnings = checks.filter((check) => check.status === "warn").length;

  if (failures > 0) {
    return { text: `À corriger avant la session : ${failures} point${failures > 1 ? "s" : ""} en rouge.`, status: "fail" as const };
  }

  if (warnings > 0) {
    return { text: `Prêt, avec ${warnings} point${warnings > 1 ? "s" : ""} à regarder.`, status: "warn" as const };
  }

  return { text: "Tout est prêt pour la session.", status: "ok" as const };
}

function codesFor(condition: ExperimentCondition, group: IdentificationGroup) {
  return [...ALL_KEYS, ...DEVELOPER_KEYS].filter((key) => {
    const [keyCondition, keyGroup] = KEYS_TO_COND_AND_GROUP[key];

    return keyCondition === condition && keyGroup === group;
  });
}

export function PreSessionCheck() {
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<{ run: number; checks: Check[] } | null>(null);
  const isRunning = result?.run !== run;

  useEffect(() => {
    let isActive = true;

    Promise.all([serverChecks(), programChecks(), browserChecks()]).then((groups) => {
      if (isActive) {
        setResult({ run, checks: groups.flat() });
      }
    });

    return () => {
      isActive = false;
    };
  }, [run]);

  const overview = result && !isRunning ? summary(result.checks) : null;

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className={`text-lg font-semibold ${
            overview ? { ok: "text-emerald-700", warn: "text-amber-700", fail: "text-red-700" }[overview.status] : "text-zinc-500"
          }`}
        >
          {overview?.text ?? "Vérification en cours…"}
        </p>
        <button
          className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-zinc-500 disabled:opacity-45"
          disabled={isRunning}
          onClick={() => setRun((current) => current + 1)}
          type="button"
        >
          Relancer
        </button>
      </div>

      {result && !isRunning ? (
        <ul className="flex flex-col divide-y divide-zinc-100 rounded-2xl border border-zinc-200" aria-label="Vérifications">
          {result.checks.map((check) => (
            <li className="flex items-start gap-3 px-4 py-3" data-check-status={check.status} key={check.label}>
              <span
                aria-label={check.status}
                className={`mt-[2px] flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${STATUS_STYLES[check.status].className}`}
              >
                {STATUS_STYLES[check.status].icon}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-zinc-900">{check.label}</p>
                <p className="break-words text-sm text-zinc-600">{check.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Codes des participants</h2>
          <p className="text-sm text-zinc-500">
            Un code par personne. Les codes d&apos;un groupe vont ensemble ; il en faut au moins deux. Les codes de
            test sont enregistrés à part. Pour continuer après une pause « feuille », le chercheur tape le code{" "}
            <span className="font-mono font-semibold text-zinc-700">{RESEARCHER_CODE}</span>.
          </p>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="text-zinc-500">
            <tr className="border-b border-zinc-200">
              <th className="py-2 pr-3 font-medium">Condition</th>
              <th className="py-2 pr-3 font-medium">Groupe 1</th>
              <th className="py-2 pr-3 font-medium">Groupe 2</th>
              <th className="py-2 font-medium">Test</th>
            </tr>
          </thead>
          <tbody>
            {CONDITION_ROWS.map((condition) => (
              <tr className="border-b border-zinc-100" key={condition}>
                <td className="py-2 pr-3">
                  <span className="font-semibold">{condition}</span>{" "}
                  <span className="text-zinc-500">{describeCondition(condition)}</span>
                </td>
                {GROUPS.map((group) => (
                  <td className="py-2 pr-3 font-mono" key={String(group)}>
                    {codesFor(condition, group).join(" ")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
