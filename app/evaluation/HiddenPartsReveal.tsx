"use client";

import { type ReactNode, useEffect, useState } from "react";
import Image from "next/image";
import { DietStamp } from "@/app/components/DietStamp";
import { DietTag } from "@/app/components/DietTag";
import { frenchSpacing, MentorScene, type SceneLine, type SceneScreen } from "@/app/components/MentorScene";
import { type Box, percent, SHEET_QUOTES, SHEET_SIZE, studySheetSrc } from "@/app/components/sheetSources";
import {
  ARCHAEOLOGIST_DIETS,
  ARCHAEOLOGIST_LABELS,
  CORRECT_LABELS,
  MISLABELLED_DINO,
  PREPARED_FEATURES,
  SHEETS_TO_READ,
} from "@/app/lib/fixedData";
import { DIET_COLORS } from "@/app/lib/uiStyle";
import { displayFeatureValue, displayQuestion, splitFeatureName } from "@/app/modelling/ModelReveal";
import { MODEL_CONFIG } from "@/app/modelling/modelConfig";
import { loadCsvTable, type TrainingTableRow } from "@/app/modelling/tableRows";
import { type WhiteBoxTreeNode } from "@/app/modelling/trainingState";
import { buildGreedyGiniTree, predictRowWithWhiteBoxTree, whiteBoxPathForRow } from "@/app/modelling/whiteBoxTree";

// "Ce qui était caché" (C4 to C7): once the interview is over, Prof. Morel
// shows every group the whole process, word for word the same in the four
// conditions: the labelling (the reason only for the unclear sheet), the data,
// the tree, then why the score is low. Nothing the group says from here on is
// about their own mental model, so it only opens with the researcher's code, after the session is saved.

const DIET = "régime_alimentaire";
// Its path in the tree is the shortest: one question, and a wrong answer.
const EXAMPLE = "Allosaurus";

type Reveal = {
  training: TrainingTableRow[];
  // How many of the new dinosaurs the program gets right, with the team's
  // labels and with the right ones.
  score: number;
  correctedScore: number;
  testCount: number;
  tree: WhiteBoxTreeNode[];
  examplePath: WhiteBoxTreeNode[];
  // The plant eaters on two legs: hardly any to learn from, many to classify.
  trainingBipedHerbivores: string[];
  testBipedHerbivores: string[];
};

const isBipedHerbivore = (row: TrainingTableRow) => row[DIET] === "herbivore" && row["bipède"] === "True";

async function loadReveal(): Promise<Reveal> {
  const [training, test] = await Promise.all([loadCsvTable(MODEL_CONFIG.data), loadCsvTable("df_test.csv")]);
  const build = (labels: Record<string, string>) =>
    buildGreedyGiniTree({ features: PREPARED_FEATURES, labels, dataFile: MODEL_CONFIG.data });
  const [tree, correctedTree] = await Promise.all([
    build(ARCHAEOLOGIST_DIETS),
    build(Object.fromEntries(training.rows.map((row) => [row.nom, row[DIET]]))),
  ]);
  const scoreOf = (nodes: WhiteBoxTreeNode[]) =>
    test.rows.filter((row) => predictRowWithWhiteBoxTree(row, nodes) === row[DIET]).length;
  const example = test.rows.find((row) => row.nom === EXAMPLE);
  const namesOf = (rows: TrainingTableRow[]) => rows.filter(isBipedHerbivore).map((row) => row.nom);

  return {
    training: training.rows,
    score: scoreOf(tree),
    correctedScore: scoreOf(correctedTree),
    testCount: test.rows.length,
    tree,
    examplePath: example ? whiteBoxPathForRow(example, tree) : [],
    trainingBipedHerbivores: namesOf(training.rows),
    testBipedHerbivores: namesOf(test.rows),
  };
}

type Board = "labels" | "ambiguous" | "data" | "example" | "causes";

const buildLines = (reveal: Reveal): (SceneLine & { board?: Board })[] => [
  {
    mood: "happy",
    text: "Merci pour vos réponses ! Certaines parties étaient cachées : maintenant, je vous montre tout. D'abord, l'étiquetage : mon équipe a lu chaque fiche et a noté ce que le dinosaure mangeait.",
    board: "labels",
  },
  // The team's reason only for the sheet that could be read two ways.
  {
    mood: "think",
    text: `Souvent, c'était facile. Mais la fiche de ${MISLABELLED_DINO} n'était pas claire. Nous avons choisi carnivore, à cause de ses cornes. C'était une erreur !`,
    board: "ambiguous",
  },
  {
    mood: "point",
    text: "Ensuite, la préparation. Voici tout ce que le programme a reçu. Il ne pouvait pas voir notre erreur.",
    board: "data",
  },
  {
    mood: "point",
    text: `Pendant l'entraînement, le programme a choisi lui-même ces questions. ${EXAMPLE} a vécu au Jurassique supérieur : il répond donc herbivore. Pourtant, ${EXAMPLE} mangeait de la viande.`,
    board: "example",
  },
  {
    mood: "think",
    text: `Voilà pourquoi il n'a eu que ${reveal.score} bonnes réponses sur ${reveal.testCount}. Corriger notre erreur aide, mais il faudrait surtout lui donner beaucoup plus d'exemples. Avez-vous des questions ?`,
    board: "causes",
  },
];

export function HiddenPartsReveal({ topBar, onDone }: { topBar: ReactNode; onDone: () => void }) {
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isActive = true;

    loadReveal()
      .then((loaded) => isActive && setReveal(loaded))
      .catch(() => isActive && setHasFailed(true));

    return () => {
      isActive = false;
    };
  }, []);

  const lines = reveal ? buildLines(reveal) : [];

  return (
    <MentorScene
      finishLabel="Terminer"
      lines={lines}
      onFinish={onDone}
      renderScreen={(lineIndex) => (reveal ? screenFor(lines[lineIndex]?.board, reveal) : null)}
      screenName="debrief"
      status={
        hasFailed
          ? { kind: "error", message: "Cette partie n'a pas pu s'ouvrir. Vérifiez que le serveur tourne." }
          : reveal
            ? undefined
            : { kind: "loading" }
      }
      // The session is over: its time log stays closed.
      timedLines={0}
      title="Ce qui était caché"
      topBar={topBar}
    />
  );
}

function screenFor(board: Board | undefined, reveal: Reveal): SceneScreen | null {
  if (board === "labels") {
    return { title: "L'étiquetage", content: <LabelsBoard /> };
  }

  if (board === "ambiguous" && MISLABELLED_DINO) {
    return { title: "Une fiche pas claire", content: <SheetBoard name={MISLABELLED_DINO} /> };
  }

  if (board === "data") {
    return { title: "Les données d'entraînement", content: <DataBoard rows={reveal.training} /> };
  }

  if (board === "example") {
    return { title: "L'intérieur du programme", content: <TreeBoard path={reveal.examplePath} reveal={reveal} /> };
  }

  return board === "causes"
    ? { title: `Pourquoi ${reveal.score} sur ${reveal.testCount} ?`, content: <CausesBoard reveal={reveal} /> }
    : null;
}

// The sheets the group read at step 1, each with the team's label.
function LabelsBoard() {
  return (
    <ul className="flex w-full justify-center gap-[clamp(14px,1.6vw,28px)] text-[#2b1d14]">
      {SHEETS_TO_READ.map((name) => (
        <li className="flex flex-col items-center gap-[8px]" key={name}>
          <Sheet height="clamp(190px, calc(100dvh - 470px), 340px)" name={name} />
          <span className="text-[clamp(15px,1.2vw,20px)] font-semibold">{name}</span>
          <DietTag diet={ARCHAEOLOGIST_DIETS[name]} />
        </li>
      ))}
    </ul>
  );
}

function Sheet({ name, height, children }: { name: string; height: string; children?: ReactNode }) {
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-[10px] border-[2.5px] border-[#2b1d14] bg-white shadow-[0_4px_0_#2b1d14]"
      style={{ aspectRatio: `${SHEET_SIZE.width} / ${SHEET_SIZE.height}`, height }}
    >
      <Image alt={`Fiche de ${name}`} className="object-contain" fill sizes="480px" src={studySheetSrc(name)} />
      {children}
    </div>
  );
}

// One sheet up close: the words the team relied on and their label, then what
// the dinosaur really ate. Their reason only when they got it wrong.
function SheetBoard({ name }: { name: string }) {
  const { diet, reason } = ARCHAEOLOGIST_LABELS[name];
  const { quote, boxes } = SHEET_QUOTES[name];
  const correct = CORRECT_LABELS[name];
  const isRight = correct.diet === diet;

  return (
    <div className="flex w-full items-center justify-center gap-[clamp(20px,2.6vw,48px)] text-[#2b1d14]">
      <Sheet height="clamp(270px, calc(100dvh - 385px), 680px)" name={name}>
        <SheetMarks boxes={boxes} color={DIET_COLORS[diet].text} />
        <DietStamp className="absolute right-[2%] top-[3.5%] w-[38%]" diet={diet} />
      </Sheet>
      <div className="flex min-w-0 max-w-[620px] flex-1 flex-col gap-[clamp(10px,2dvh,22px)] text-[clamp(16px,1.35vw,22px)] leading-[1.4]">
        <Fact label="La fiche dit">
          <span className="font-semibold">{frenchSpacing(`« ${quote} »`)}</span>
        </Fact>
        {!isRight && <Fact label="Raison de l'équipe">{reason}</Fact>}
        <Fact label="Étiquette de l'équipe">
          <DietTag diet={diet} />
        </Fact>
        <div className="rounded-[16px] border-[2.5px] border-[#b5650d] bg-[#fff3d6] px-[16px] py-[10px]">
          <p className="flex flex-wrap items-center gap-[8px] font-semibold">
            En vrai : <DietTag diet={correct.diet} />
          </p>
          <p className="mt-[4px]">{isRight ? "L'étiquette de l'équipe est juste." : correct.reason}</p>
        </div>
      </div>
    </div>
  );
}

function SheetMarks({ boxes, color }: { boxes: Box[]; color: string }) {
  return boxes.map((box) => (
    <span
      aria-hidden="true"
      className="absolute rounded-[3px] opacity-35"
      key={`${box.x}-${box.y}`}
      style={{
        backgroundColor: color,
        height: percent(box.height, SHEET_SIZE.height),
        left: percent(box.x, SHEET_SIZE.width),
        top: percent(box.y, SHEET_SIZE.height),
        width: percent(box.width, SHEET_SIZE.width),
      }}
    />
  ));
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[clamp(14px,1.05vw,17px)] text-[#5c4a3c]">{label}</p>
      <div>{children}</div>
    </div>
  );
}

const CELL_CLASS = "px-[14px] py-[clamp(1px,0.35dvh,7px)] text-left whitespace-nowrap";

function DataBoard({ rows }: { rows: TrainingTableRow[] }) {
  return (
    <table className="w-full border-collapse text-[clamp(14px,1.15vw,19px)] text-[#2b1d14]">
      <thead>
        <tr className="border-b-[2.5px] border-[#2b1d14] text-[#5c4a3c]">
          <th className={CELL_CLASS}>Dinosaure</th>
          <th className={CELL_CLASS}>Étiquette</th>
          {PREPARED_FEATURES.map((feature) => (
            <th className={CELL_CLASS} key={feature}>
              {splitFeatureName(feature).name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const isMistake = row.nom === MISLABELLED_DINO;

          return (
            <tr className={`border-b border-[#eee4d6] ${isMistake ? "bg-[#ffe2a8]" : ""}`} key={row.nom}>
              <td className={`${CELL_CLASS} font-semibold`}>{row.nom}</td>
              <td className={CELL_CLASS}>
                <span className="flex items-center gap-[8px]">
                  <DietTag diet={ARCHAEOLOGIST_DIETS[row.nom]} size="sm" />
                  {isMistake && (
                    <>
                      <span className="font-semibold">en vrai :</span>
                      <DietTag diet={row[DIET]} size="sm" />
                    </>
                  )}
                </span>
              </td>
              {PREPARED_FEATURES.map((feature) => (
                <td className={CELL_CLASS} key={feature}>
                  {displayFeatureValue(feature, row[feature])}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

type PlacedNode = {
  node: WhiteBoxTreeNode;
  // Centre, in leaves from the left: each leaf has the same width.
  x: number;
  depth: number;
  // The answer that leads here, and the question it comes from.
  branch?: "non" | "oui";
  parentX?: number;
};

// Places the tree: leaves side by side, each question centred over its two
// answers ("non" on the left, as in training).
function placeTree(nodes: WhiteBoxTreeNode[]) {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const placed: PlacedNode[] = [];
  let leafCount = 0;

  const place = (node: WhiteBoxTreeNode, depth: number, branch?: "non" | "oui"): PlacedNode => {
    const no = node.leftId ? nodesById.get(node.leftId) : undefined;
    const yes = node.rightId ? nodesById.get(node.rightId) : undefined;
    const item: PlacedNode = { node, x: 0, depth, branch };

    if (node.selectedSplit && no && yes) {
      const children = [place(no, depth + 1, "non"), place(yes, depth + 1, "oui")];

      item.x = (children[0].x + children[1].x) / 2;
      children.forEach((child) => {
        child.parentX = item.x;
      });
    } else {
      item.x = leafCount + 0.5;
      leafCount += 1;
    }

    placed.push(item);

    return item;
  };
  const root = nodesById.get("root") ?? nodes[0];

  if (root) {
    place(root, 0);
  }

  return { placed, leafCount, depth: Math.max(...placed.map((item) => item.depth)) };
}

// The decision tree of training (C5, C6), drawn as large as the board allows:
// C4 and C7 see it here for the first time, with the path of one new
// dinosaur (the training dinosaurs, should that one be missing). Sizes: --level from one question to the
// next, --question the height of a question, the rest is for the branches.
function TreeBoard({ path, reveal }: { path: WhiteBoxTreeNode[]; reveal: Reveal }) {
  const { placed, leafCount, depth } = placeTree(reveal.tree);
  const pathIds = new Set(path.map((node) => node.id));
  const isExample = path.length > 0;
  const namesByLeaf = new Map<string, string[]>();
  const add = (leafId: string | undefined, name: string) =>
    leafId && namesByLeaf.set(leafId, [...(namesByLeaf.get(leafId) ?? []), name]);

  if (isExample) {
    add(path.at(-1)?.id, EXAMPLE);
  } else {
    reveal.training.forEach((row) => add(whiteBoxPathForRow(row, reveal.tree).at(-1)?.id, row.nom));
  }

  const isOn = ({ node }: PlacedNode) => pathIds.has(node.id);
  const at = (x: number) => `${(x / leafCount) * 100}%`;
  // The path is drawn last, over the branches it shares.
  const branches = placed
    .filter((item) => item.parentX !== undefined)
    .sort((a, b) => Number(isOn(a)) - Number(isOn(b)));

  return (
    <div
      className="relative w-full max-w-[1200px] text-[#2b1d14] [--level:clamp(74px,11.4dvh,150px)] [--question:clamp(40px,6dvh,76px)]"
      style={{ height: `calc(${depth} * var(--level) + clamp(84px, 12.5dvh, 130px))` }}
    >
      {branches.map((item) => {
        const parentX = item.parentX ?? item.x;
        const color = isOn(item) ? "bg-[#006fee]" : isExample ? "bg-[#ddd3c4]" : "bg-[#2b1d14]";
        const top = `(${item.depth - 1} * var(--level) + var(--question))`;
        const half = "(var(--level) - var(--question)) / 2";

        return (
          <div aria-hidden="true" key={item.node.id}>
            <span
              className={`absolute w-[3px] -translate-x-1/2 ${color}`}
              style={{ left: at(parentX), top: `calc${top}`, height: `calc(${half})` }}
            />
            <span
              className={`absolute h-[3px] -translate-y-1/2 ${color}`}
              style={{
                left: at(Math.min(parentX, item.x)),
                top: `calc(${top} + ${half})`,
                width: at(Math.abs(parentX - item.x)),
              }}
            />
            <span
              className={`absolute w-[3px] -translate-x-1/2 ${color}`}
              style={{ left: at(item.x), top: `calc(${top} + ${half})`, height: `calc(${half})` }}
            />
          </div>
        );
      })}
      {branches.map((item) => (
        <span
          className={`absolute -translate-x-1/2 -translate-y-1/2 bg-[#fffaf0] px-[8px] text-[clamp(15px,1.2vw,20px)] font-semibold leading-none ${
            isOn(item) ? "text-[#0059c9]" : isExample ? "text-[#8a7560]" : ""
          }`}
          key={item.node.id}
          style={{
            left: at(((item.parentX ?? item.x) + item.x) / 2),
            top: `calc(${item.depth} * var(--level) - (var(--level) - var(--question)) / 2)`,
          }}
        >
          {item.branch}
        </span>
      ))}
      {placed.map((item) => {
        const style = { left: at(item.x), top: `calc(${item.depth} * var(--level))` };
        const tone = isOn(item)
          ? "border-[#006fee]"
          : isExample
            ? "border-[#ddd3c4] text-[#8a7560]"
            : "border-[#2b1d14]";

        return item.node.selectedSplit ? (
          <p
            className={`absolute flex h-[var(--question)] -translate-x-1/2 items-center whitespace-nowrap rounded-[14px] border-[3px] bg-white px-[clamp(12px,1.3vw,22px)] text-[clamp(16px,1.4vw,24px)] font-semibold ${tone}`}
            key={item.node.id}
            style={style}
          >
            {frenchSpacing(displayQuestion(item.node.selectedSplit))}
          </p>
        ) : (
          <div
            className={`absolute flex -translate-x-1/2 flex-col items-center gap-[4px] rounded-[14px] border-2 bg-white px-[8px] py-[7px] text-center ${tone}`}
            key={item.node.id}
            style={{ ...style, width: `calc(${at(1)} - 12px)` }}
          >
            <span className={isExample && !isOn(item) ? "opacity-45" : ""}>
              <DietTag diet={item.node.counts?.majority} />
            </span>
            {namesByLeaf.has(item.node.id) && (
              <span className="text-[clamp(14px,1.05vw,18px)] leading-[1.3]">
                {namesByLeaf.get(item.node.id)?.join(", ")}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function CausesBoard({ reveal }: { reveal: Reveal }) {
  return (
    <div className="grid w-full grid-cols-2 gap-[clamp(14px,1.6vw,26px)] text-[#2b1d14]">
      <Cause number={1} title="Une étiquette fausse">
        <p>
          Nous avons réessayé avec la bonne étiquette pour {MISLABELLED_DINO} : le programme construit un autre arbre et
          trouve{" "}
          <strong>
            {reveal.correctedScore} bonnes réponses sur {reveal.testCount}
          </strong>
          . C&apos;est mieux, mais ce n&apos;est pas assez.
        </p>
      </Cause>
      <Cause number={2} title="Trop peu d'exemples">
        <p>
          {"Dans l'évaluation, "}
          <strong>{`${reveal.testBipedHerbivores.length} herbivores`}</strong>
          {" marchaient sur deux pattes. Pendant l'entraînement, le programme n'en a vu qu'"}
          <strong>un seul</strong>
          {frenchSpacing(` : ${reveal.trainingBipedHerbivores.join(", ")}.`)}
        </p>
      </Cause>
    </div>
  );
}

function Cause({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-[10px] rounded-[20px] border-[3px] border-[#2b1d14] bg-white p-[clamp(16px,1.8vw,28px)] text-[clamp(16px,1.4vw,22px)] leading-[1.45] shadow-[0_5px_0_#2b1d14]">
      <h3 className="flex items-center gap-[12px] text-[clamp(20px,1.8vw,28px)] font-semibold leading-[1.2]">
        <span className="grid size-[36px] shrink-0 place-items-center rounded-full bg-[#f0b35a] font-[family-name:var(--font-display)] text-[19px] font-extrabold">
          {number}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}
