"use client";

import Image from "next/image";
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ActivityInstructionsOverlay, GiniInstructionsContent } from "@/app/components";
import { DietTag } from "@/app/components/DietTag";
import { ShapeRow, type Shape } from "@/app/components/StepVisuals";
import { CLICKABLE_CARD_CLASS, DIET_COLORS, RIGHT_COLOR, SELECTED_CARD_CLASS, STATIC_CARD_CLASS, WRONG_COLOR } from "@/app/lib/uiStyle";
import { dinoPictureSrc } from "@/app/lib/dinoPictures";
import { logAction, type TrainedTreeNode } from "@/app/lib/experimentCollection";
import { type PredictionTableRow, type TrainingTableRow } from "./tableRows";
import { type WhiteBoxGiniResult, type WhiteBoxNodeCounts, type WhiteBoxTreeNode } from "./trainingState";
import { whiteBoxPathForRow } from "./whiteBoxTree";

export type ModelRevealStage = "rules" | "gini";
export type FeatureGuess = {
  features: string[];
  mostImportant: string;
};

// Features the tree really asks about, from the first question down.
function featuresUsedByTree(nodes: WhiteBoxTreeNode[]) {
  return [...nodes]
    .filter((node) => node.selectedSplit && node.leftId && node.rightId)
    .sort((first, second) => first.depth - second.depth)
    .map((node) => node.selectedSplit?.feature ?? "")
    .filter((feature, index, all) => feature && all.indexOf(feature) === index);
}

export function StepLabel({ number, children }: { number: number; children: ReactNode }) {
  return (
    <p className="flex items-start gap-[8px] text-[14px] font-semibold leading-[1.4] text-[#18181b]">
      <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#006fee] text-[12px] text-white">
        {number}
      </span>
      <span>{children}</span>
    </p>
  );
}

// Small labels on a question card, relating it to the student's guess.
export type NodeTag = { label: string; tone: "good" | "bad" | "star" | "hint" | "seen" };

const TAG_TONE_CLASS_NAMES: Record<NodeTag["tone"], string> = {
  good: "bg-[#e8faf0] text-[#0a7f38]",
  bad: "bg-[#fff1f1] text-[#b42318]",
  star: "bg-[#fff6d6] text-[#8a6100]",
  hint: "animate-pulse bg-[#006fee] text-white",
  seen: "bg-[#ebebec] text-[#52525b]",
};

function TagPill({ tag }: { tag: NodeTag }) {
  return (
    <span className={`inline-flex min-h-[22px] items-center rounded-[6px] px-[8px] text-[12px] font-semibold ${TAG_TONE_CLASS_NAMES[tag.tone]}`}>
      {tag.label}
    </span>
  );
}

function isBooleanValue(value: string | number | boolean) {
  return value === true || value === false || String(value).toLowerCase() === "true" || String(value).toLowerCase() === "false";
}

function formatValue(value: string | number | boolean | undefined) {
  if (value === undefined) {
    return "";
  }

  if (isBooleanValue(value)) {
    return String(value).toLowerCase() === "true" ? "vrai" : "faux";
  }

  return String(value);
}

// Kept as is for the saved data (TrainedTree keys).
function formatQuestion(split: WhiteBoxGiniResult) {
  if (split.operator === "gte") {
    return `${split.feature} ≥ ${split.value}`;
  }

  return `${split.feature} = ${formatValue(split.value)}`;
}

// "poids (kg)" -> { name: "Poids", unit: "kg" }.
export function splitFeatureName(feature: string) {
  const match = feature.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const name = (match ? match[1] : feature).trim();

  return { name: name.charAt(0).toUpperCase() + name.slice(1), unit: match ? match[2] : "" };
}

function formatNumber(value: string | number | boolean) {
  const number = Number(value);

  return Number.isFinite(number) ? number.toLocaleString("fr-FR") : String(value);
}

// How a question reads on screen: "Poids ≥ 4 000 kg ?", "Période : Jurassique supérieur ?", "Bipède ?".
export function displayQuestion(split: WhiteBoxGiniResult) {
  const { name, unit } = splitFeatureName(split.feature);

  if (split.operator === "gte") {
    return `${name} ≥ ${formatNumber(split.value)}${unit ? ` ${unit}` : ""} ?`;
  }

  if (isBooleanValue(split.value)) {
    return String(split.value).toLowerCase() === "true" ? `${name} ?` : `Pas ${name.toLowerCase()} ?`;
  }

  return `${name} : ${formatValue(split.value)} ?`;
}

// A dinosaur's own value for a feature: "50 kg", "oui", "Crétacé inférieur".
export function displayFeatureValue(feature: string, value: string | number | boolean | undefined) {
  if (value === undefined) {
    return "";
  }

  if (isBooleanValue(value)) {
    return String(value).toLowerCase() === "true" ? "oui" : "non";
  }

  const { unit } = splitFeatureName(feature);

  return unit && Number.isFinite(Number(value)) ? `${formatNumber(value)} ${unit}` : String(value);
}

// The dinosaur whose path is lit up: each question on its path shows the
// dinosaur's own value and the answer, so the path reads as the program's
// checks and not as a description of the dinosaur.
export type TreeFocus = {
  name: string;
  row: Record<string, string | number | boolean | undefined>;
};

export function collectionTreeFromWhiteBoxNodes(nodes: WhiteBoxTreeNode[]): TrainedTreeNode | null {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const rootNode = nodesById.get("root") ?? nodes[0];

  if (!rootNode) {
    return null;
  }

  const visitNode = (node: WhiteBoxTreeNode): TrainedTreeNode => {
    const yesNode = node.rightId ? nodesById.get(node.rightId) : undefined;
    const noNode = node.leftId ? nodesById.get(node.leftId) : undefined;

    if (!node.selectedSplit || !yesNode || !noNode) {
      return node.counts?.majority ?? "herbivore";
    }

    return {
      [formatQuestion(node.selectedSplit)]: {
        yes: visitNode(yesNode),
        no: visitNode(noNode),
      },
    };
  };

  return visitNode(rootNode);
}

function NodeCounts({ node, size = "md" }: { node: WhiteBoxTreeNode; size?: "md" | "sm" }) {
  return (
    <div className="grid w-full grid-cols-2 gap-[6px]">
      <DietTag diet="carnivore" size={size} block>Carnivores : {node.counts?.carnivores ?? 0}</DietTag>
      <DietTag diet="herbivore" size={size} block>Herbivores : {node.counts?.herbivores ?? 0}</DietTag>
    </div>
  );
}

function groupShapes(counts: WhiteBoxNodeCounts | undefined): Shape[] {
  return [
    ...Array.from({ length: counts?.carnivores ?? 0 }, () => "c" as const),
    ...Array.from({ length: counts?.herbivores ?? 0 }, () => "h" as const),
  ];
}

function formatGini(value: number) {
  return value.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Gini page: every question that was possible at this point of the tree, with
// the two groups it makes and its Gini impurity. Listed in the order of the
// features, not sorted by Gini, and the one in the tree is only marked: the
// page shows the calculations but does not say how the question was chosen.
function CandidateQuestions({ node, features }: { node: WhiteBoxTreeNode; features: string[] }) {
  const rank = (feature: string) => (features.includes(feature) ? features.indexOf(feature) : features.length);
  const candidates = [...(node.candidateSplits ?? (node.selectedSplit ? [node.selectedSplit] : []))].sort(
    (first, second) => rank(first.feature) - rank(second.feature),
  );

  return (
    <ul className="flex flex-col gap-[6px]">
      {candidates.map((split) => {
        const isAsked = split.feature === node.selectedSplit?.feature;

        return (
          <li
            key={split.feature}
            className={`flex flex-col gap-[4px] rounded-[12px] border px-[10px] py-[8px] ${
              isAsked ? "border-[#006fee] bg-[#f3f8ff]" : "border-[#e4e4e7] bg-white"
            }`}
          >
            <div className="flex items-baseline justify-between gap-[8px]">
              <span className="text-[14px] font-semibold leading-[1.3] text-[#18181b]">{displayQuestion(split)}</span>
              <span className="shrink-0 text-[13px] text-[#52525b]">
                Gini <strong className="text-[#18181b]">{formatGini(split.gini)}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-[8px]">
              {(["yes", "no"] as const).map((branch) => {
                const shapes = groupShapes(split[branch]);

                return (
                  <div key={branch} className="flex items-start gap-[6px]">
                    <span className="w-[26px] shrink-0 pt-[1px] text-[11px] font-semibold uppercase text-[#71717a]">
                      {branch === "yes" ? "oui" : "non"}
                    </span>
                    {shapes.length > 0 ? (
                      <ShapeRow shapes={shapes} size="sm" className="py-[1px]" />
                    ) : (
                      <span className="text-[12px] text-[#a1a1aa]">aucun</span>
                    )}
                  </div>
                );
              })}
            </div>
            {isAsked && <span className="text-[12px] font-semibold text-[#006fee]">← question posée par le programme</span>}
          </li>
        );
      })}
    </ul>
  );
}

// White cards and elbow connectors, scaled down to fit the panel without
// scrolling. NON/OUI are flat labels (not pills), since they cannot be clicked;
// question cards get the clickable outline only where they can be clicked.
const SURFACE_SHADOW =
  "shadow-[0_2px_8px_rgba(0,0,0,0.06),0_-6px_12px_rgba(0,0,0,0.03),0_14px_28px_rgba(0,0,0,0.08)]";

type ConnectorLine = {
  id: string;
  path: string;
  isHighlighted: boolean;
};

function RevealNode({
  node,
  nodesById,
  highlightedIds,
  dinosaursByLeaf,
  onSelectNode,
  showsCounts,
  nodeTags,
  focus,
}: {
  node: WhiteBoxTreeNode;
  nodesById: Map<string, WhiteBoxTreeNode>;
  highlightedIds: Set<string>;
  dinosaursByLeaf: Map<string, string[]>;
  onSelectNode?: (nodeId: string) => void;
  showsCounts: boolean;
  nodeTags?: Map<string, NodeTag[]>;
  focus?: TreeFocus;
}) {
  const isHighlighted = highlightedIds.has(node.id);
  const noNode = node.leftId ? nodesById.get(node.leftId) : undefined;
  const yesNode = node.rightId ? nodesById.get(node.rightId) : undefined;
  const cardClassName = `relative flex flex-col rounded-[20px] bg-white text-left ${SURFACE_SHADOW} ${
    onSelectNode ? CLICKABLE_CARD_CLASS : STATIC_CARD_CLASS
  } ${isHighlighted ? "ring-[3px] ring-[#006fee]" : ""}`;
  const branchClassName = (isTaken: boolean) =>
    `flex min-h-[26px] items-center justify-center border-b-2 text-[13px] font-semibold uppercase tracking-wide ${
      isTaken ? "border-[#006fee] text-[#006fee]" : "border-[#e4e4e7] text-[#a1a1aa]"
    }`;
  const childProps = { nodesById, highlightedIds, dinosaursByLeaf, onSelectNode, showsCounts, nodeTags, focus };

  if (node.selectedSplit && noNode && yesNode) {
    return (
      <div className="flex flex-col items-center">
        <button
          type="button"
          data-reveal-node={node.id}
          data-tree-node-card={node.id}
          className={`${cardClassName} w-[320px] gap-[8px] p-[14px]`}
          disabled={!onSelectNode}
          onClick={() => onSelectNode?.(node.id)}
        >
          {nodeTags?.get(node.id)?.length ? (
            <span className="flex flex-wrap gap-[6px]">
              {nodeTags.get(node.id)?.map((tag) => <TagPill key={tag.label} tag={tag} />)}
            </span>
          ) : null}
          <span className="flex flex-col">
            <span className="text-[12px] font-medium text-[#71717a]">Le programme demande :</span>
            <span className="text-[16px] font-semibold leading-[1.35] text-[#18181b]">
              {displayQuestion(node.selectedSplit)}
            </span>
          </span>
          {focus && isHighlighted && (
            <span className="rounded-[8px] bg-[#eaf3ff] px-[10px] py-[3px] text-[13px] leading-[1.35] text-[#18181b]">
              {focus.name} : <strong>{displayFeatureValue(node.selectedSplit.feature, focus.row[node.selectedSplit.feature])}</strong>
              {" → "}
              <strong className="text-[#006fee]">{highlightedIds.has(yesNode.id) ? "oui" : "non"}</strong>
            </span>
          )}
          <span className="grid w-full grid-cols-2 gap-[24px] px-[16px]">
            <span data-tree-branch-button={`${node.id}:no`} className={branchClassName(isHighlighted && highlightedIds.has(noNode.id))}>
              NON
            </span>
            <span data-tree-branch-button={`${node.id}:yes`} className={branchClassName(isHighlighted && highlightedIds.has(yesNode.id))}>
              OUI
            </span>
          </span>
        </button>
        <div className="h-[36px]" aria-hidden="true" />
        <div className="flex items-start justify-center gap-[40px]">
          <RevealNode node={noNode} {...childProps} />
          <RevealNode node={yesNode} {...childProps} />
        </div>
      </div>
    );
  }

  const prediction = node.counts?.majority ?? "herbivore";
  const names = dinosaursByLeaf.get(node.id) ?? [];

  return (
    <button
      type="button"
      data-reveal-node={node.id}
      data-tree-node-card={node.id}
      className={`${cardClassName} w-[190px] gap-[8px] p-[14px]`}
      disabled={!onSelectNode}
      onClick={() => onSelectNode?.(node.id)}
    >
      <span className="flex flex-wrap items-center gap-[6px]">
        <span className="text-[12px] font-medium text-[#71717a]">Le programme répond :</span>
        <DietTag diet={prediction} />
      </span>
      {showsCounts && (
        <span className="flex flex-col gap-[4px]">
          <DietTag diet="carnivore" size="sm" block>Carnivores : {node.counts?.carnivores ?? 0}</DietTag>
          <DietTag diet="herbivore" size="sm" block>Herbivores : {node.counts?.herbivores ?? 0}</DietTag>
        </span>
      )}
      {names.length > 0 && (
        <ul className="list-disc pl-[18px] text-[13px] leading-[1.4] text-[#71717a]">
          {names.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
    </button>
  );
}

export function ModelTreeView({
  nodes,
  highlightedIds,
  dinosaursByLeaf,
  onSelectNode,
  showsCounts = true,
  nodeTags,
  focus,
}: {
  nodes: WhiteBoxTreeNode[];
  highlightedIds: Set<string>;
  dinosaursByLeaf: Map<string, string[]>;
  onSelectNode?: (nodeId: string) => void;
  // The training counts; off in evaluation, where the leaves list new dinosaurs.
  showsCounts?: boolean;
  nodeTags?: Map<string, NodeTag[]>;
  // The dinosaur whose path is lit up, to show its values on that path.
  focus?: TreeFocus;
}) {
  const nodesById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const rootNode = nodesById.get("root") ?? nodes[0];
  const frameRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [connectorLines, setConnectorLines] = useState<ConnectorLine[]>([]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;

    if (!frame || !content) {
      return;
    }

    let animationFrame: number | null = null;

    const measure = () => {
      const width = content.offsetWidth;
      const height = content.offsetHeight;
      const nextScale = Math.min(1, frame.clientWidth / width, frame.clientHeight / height);
      const contentRect = content.getBoundingClientRect();
      const currentScale = contentRect.width / width || 1;
      const nextLines: ConnectorLine[] = [];

      nodes.forEach((node) => {
        const connections = [
          { branch: "no", childId: node.leftId },
          { branch: "yes", childId: node.rightId },
        ] as const;

        connections.forEach(({ branch, childId }) => {
          if (!childId) {
            return;
          }

          const branchButton = content.querySelector<HTMLElement>(`[data-tree-branch-button="${node.id}:${branch}"]`);
          const childCard = content.querySelector<HTMLElement>(`[data-tree-node-card="${childId}"]`);

          if (!branchButton || !childCard) {
            return;
          }

          const buttonRect = branchButton.getBoundingClientRect();
          const childRect = childCard.getBoundingClientRect();
          const startX = (buttonRect.left + buttonRect.width / 2 - contentRect.left) / currentScale;
          const startY = (buttonRect.bottom - contentRect.top) / currentScale;
          const endX = (childRect.left + childRect.width / 2 - contentRect.left) / currentScale;
          const endY = (childRect.top - contentRect.top) / currentScale;
          const midpointY = startY + (endY - startY) / 2;

          nextLines.push({
            id: `${node.id}-${branch}`,
            path: `M ${startX} ${startY} V ${midpointY} H ${endX} V ${endY}`,
            isHighlighted: highlightedIds.has(node.id) && highlightedIds.has(childId),
          });
        });
      });

      setScale(nextScale);
      setConnectorLines(nextLines);
    };

    const scheduleMeasure = () => {
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
      }

      animationFrame = requestAnimationFrame(measure);
    };

    scheduleMeasure();

    const resizeObserver = new ResizeObserver(scheduleMeasure);
    resizeObserver.observe(frame);
    resizeObserver.observe(content);

    return () => {
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
      }

      resizeObserver.disconnect();
    };
  }, [nodes, highlightedIds, dinosaursByLeaf, nodeTags, focus]);

  return (
    <div ref={frameRef} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
      {rootNode && (
        <div
          ref={contentRef}
          className="absolute left-1/2 top-0 w-max p-[12px]"
          style={{ transform: `translateX(-50%) scale(${scale})`, transformOrigin: "top center" }}
        >
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            {[...connectorLines]
              .sort((a, b) => Number(a.isHighlighted) - Number(b.isHighlighted))
              .map((line) => (
                <path
                  key={line.id}
                  d={line.path}
                  fill="none"
                  stroke={line.isHighlighted ? "#006fee" : "#dedee0"}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />
              ))}
          </svg>
          <div className="relative">
            <RevealNode
              node={rootNode}
              nodesById={nodesById}
              highlightedIds={highlightedIds}
              dinosaursByLeaf={dinosaursByLeaf}
              onSelectNode={onSelectNode}
              showsCounts={showsCounts}
              nodeTags={nodeTags}
              focus={focus}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// Rules page, step 1: the student's guess next to what the tree really uses,
// feature by feature, then their "most important" pick against the tree's
// first question. The same verdicts are tagged on the tree's question cards.
function GuessComparison({
  features,
  usedFeatures,
  mostImportantFeature,
  studentGuess,
}: {
  features: string[];
  usedFeatures: string[];
  mostImportantFeature: string;
  studentGuess: FeatureGuess;
}) {
  const matches = features.filter(
    (feature) => studentGuess.features.includes(feature) === usedFeatures.includes(feature),
  ).length;
  const hasRightMostImportant = studentGuess.mostImportant === mostImportantFeature;

  return (
    <aside className="flex w-[290px] shrink-0 flex-col gap-[10px] overflow-auto rounded-[20px] bg-white p-[16px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]">
      <StepLabel number={1}>Comparez avec votre estimation</StepLabel>
      <table className="w-full border-collapse text-left text-[13px] text-[#18181b]">
        <thead>
          <tr className="text-[#52525b]">
            <th className="px-[6px] py-[4px] font-medium">caractéristique</th>
            <th className="px-[6px] py-[4px] text-center font-medium">vous</th>
            <th className="px-[6px] py-[4px] text-center font-medium">le programme</th>
          </tr>
        </thead>
        <tbody>
          {features.map((feature) => {
            const isGuessed = studentGuess.features.includes(feature);
            const isUsed = usedFeatures.includes(feature);

            return (
              <tr
                key={feature}
                className="border-b border-white"
                style={{ backgroundColor: isGuessed === isUsed ? RIGHT_COLOR.tint : WRONG_COLOR.tint }}
              >
                <td className="px-[6px] py-[3px] font-medium">{feature}</td>
                <td className="px-[6px] py-[3px] text-center">{isGuessed ? "cochée" : "—"}</td>
                <td className="px-[6px] py-[3px] text-center">{isUsed ? "utilisée" : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="text-[12px] leading-[1.4] text-[#52525b]">
        {`${matches} sur ${features.length} comme le programme. Vert : pareil. Rouge : différent.`}
      </p>

      <div className="flex flex-col gap-[6px] rounded-[16px] bg-[#fffbeb] p-[10px]">
        <p className="text-[14px] font-semibold text-[#8a6100]">★ La plus importante</p>
        <div className="grid grid-cols-[auto_1fr] gap-x-[8px] gap-y-[2px] text-[13px] leading-[1.4] text-[#18181b]">
          <span className="text-[#52525b]">Vous :</span>
          <strong className="text-[#18181b]">{studentGuess.mostImportant || "—"}</strong>
          <span className="text-[#52525b]">Le programme :</span>
          <strong className="text-[#18181b]">{mostImportantFeature}</strong>
        </div>
        <p
          className={`rounded-[10px] px-[10px] py-[4px] text-[13px] font-semibold ${
            hasRightMostImportant ? "bg-[#e8faf0] text-[#0a7f38]" : "bg-[#fff1f1] text-[#b42318]"
          }`}
        >
          {hasRightMostImportant ? "✓ Pareil" : "✗ Différent"}
        </p>
        <p className="text-[12px] leading-[1.4] text-[#52525b]">
          C&apos;est la première question de l&apos;arbre (★) : tous les dinosaures y passent.
        </p>
      </div>
    </aside>
  );
}

// Rules page, step 2 (right column): every training dinosaur as a picture
// card; picking one lights up its path in the tree. A hint pulses until a second one is tried.
// C4 and C7 get the same column next to the closed program (ClosedProgramAnswers).
export function DinoPicker({
  rows,
  features,
  selectedIndex,
  prediction,
  showsHint,
  onPick,
  label = "Cliquez sur un dinosaure : son chemin s'affiche en bleu dans l'arbre.",
}: {
  rows: PredictionTableRow[];
  features: string[];
  selectedIndex: number;
  prediction?: string;
  showsHint: boolean;
  onPick: (index: number) => void;
  label?: string;
}) {
  const selectedRow = rows[selectedIndex];

  return (
    <aside className="flex w-[230px] shrink-0 flex-col gap-[8px] overflow-auto rounded-[20px] bg-white p-[12px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]">
      <StepLabel number={2}>{label}</StepLabel>
      {showsHint && (
        <span className="animate-pulse self-start rounded-[6px] bg-[#006fee] px-[10px] py-[2px] text-[12px] font-semibold text-white">
          Essayez-en plusieurs
        </span>
      )}
      <div className="grid grid-cols-2 gap-[6px]">
        {rows.map((row, index) => {
          const name = String(row.nom ?? "");
          const picture = dinoPictureSrc(name);
          const isSelected = index === selectedIndex;

          return (
            <button
              key={name || index}
              type="button"
              aria-pressed={isSelected}
              className={`flex flex-col items-center rounded-[12px] px-[2px] py-[3px] ${
                isSelected ? SELECTED_CARD_CLASS : `bg-white ${CLICKABLE_CARD_CLASS}`
              }`}
              onClick={() => onPick(index)}
            >
              {picture && <Image alt="" className="h-[30px] w-[56px] object-contain" height={30} src={picture} width={56} />}
              <span className={`max-w-full truncate text-[11px] font-medium ${isSelected ? "text-[#006fee]" : "text-[#18181b]"}`}>
                {name}
              </span>
            </button>
          );
        })}
      </div>
      {selectedRow && (
        <div className="flex flex-col gap-[2px] rounded-[12px] bg-[#f5f5f5] px-[8px] py-[6px] text-[11px] leading-[1.35] text-[#18181b]">
          {prediction && (
            <span className="flex flex-wrap items-center gap-[4px] text-[12px]">
              {String(selectedRow.nom ?? "")} → le programme répond <DietTag diet={prediction} size="sm" />
            </span>
          )}
          {features.map((feature) => (
            <span key={feature} className="text-[#52525b]">
              {feature} : <strong className="text-[#18181b]">{formatValue(selectedRow[feature])}</strong>
            </span>
          ))}
        </div>
      )}
    </aside>
  );
}

const PANEL_CLASS_NAME = "flex w-[340px] shrink-0 flex-col gap-[10px] rounded-[20px] bg-white p-[20px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]";

// C5, pages 2 and 3 of the model phase. "rules": the tree's questions and
// each training dinosaur's path, next to what the student guessed. "gini":
// opens with the Gini explanation, then the same tree, where clicking a
// question shows the Gini impurity that made the algorithm pick it.
export function ModelReveal({
  nodes,
  rows,
  features,
  stage,
  studentGuess,
  onOtherQuestionOpened,
}: {
  nodes: WhiteBoxTreeNode[];
  rows: PredictionTableRow[];
  features: string[];
  stage: ModelRevealStage;
  studentGuess: FeatureGuess;
  // Gini page: called once a question other than the first one is opened.
  onOtherQuestionOpened?: () => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hasPickedDino, setHasPickedDino] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState("root");
  const [seenQuestionIds, setSeenQuestionIds] = useState<Set<string>>(() => new Set(["root"]));
  const [isGiniHelpOpen, setIsGiniHelpOpen] = useState(stage === "gini");
  const nodesById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const rootNode = nodesById.get("root") ?? nodes[0];
  const paths = useMemo(
    () => rows.map((row) => whiteBoxPathForRow(row as TrainingTableRow, nodes)),
    [nodes, rows],
  );
  const dinosaursByLeaf = useMemo(() => {
    const byLeaf = new Map<string, string[]>();

    paths.forEach((path, index) => {
      const leaf = path[path.length - 1];

      if (leaf) {
        byLeaf.set(leaf.id, [...(byLeaf.get(leaf.id) ?? []), String(rows[index]?.nom ?? "")]);
      }
    });

    return byLeaf;
  }, [paths, rows]);
  const selectedNode = nodesById.get(selectedNodeId) ?? rootNode;
  const highlightedIds = useMemo(
    () =>
      stage === "rules"
        ? new Set((paths[selectedIndex] ?? []).map((node) => node.id))
        : new Set(selectedNode ? [selectedNode.id] : []),
    [paths, selectedIndex, selectedNode, stage],
  );

  const usedFeatures = useMemo(() => featuresUsedByTree(nodes), [nodes]);
  const nodeTags = useMemo(() => {
    const tags = new Map<string, NodeTag[]>();

    // Gini page: questions not opened yet pulse "Cliquez pour voir le calcul".
    if (stage === "gini") {
      nodes.forEach((node) => {
        if (node.selectedSplit && node.leftId && node.rightId) {
          tags.set(node.id, [
            seenQuestionIds.has(node.id)
              ? { label: "✓ consultée", tone: "seen" }
              : { label: "Cliquez pour voir le calcul", tone: "hint" },
          ]);
        }
      });

      return tags;
    }

    nodes.forEach((node) => {
      const feature = node.selectedSplit?.feature;

      if (!feature || !node.leftId || !node.rightId) {
        return;
      }

      tags.set(node.id, [
        ...(node.id === rootNode?.id ? [{ label: "★ la plus importante", tone: "star" as const }] : []),
        studentGuess.features.includes(feature)
          ? { label: "✓ cochée par vous", tone: "good" as const }
          : { label: "✗ pas cochée par vous", tone: "bad" as const },
      ]);
    });

    return tags;
  }, [nodes, rootNode, seenQuestionIds, stage, studentGuess.features]);
  const selectNode = (nodeId: string) => {
    const node = nodesById.get(nodeId);

    setSelectedNodeId(nodeId);

    if (node?.selectedSplit && node.leftId && node.rightId) {
      logAction(`gini_question:${node.selectedSplit.feature}`);
      setSeenQuestionIds((current) => new Set(current).add(nodeId));

      if (nodeId !== rootNode?.id) {
        onOtherQuestionOpened?.();
      }
    }
  };

  if (!rootNode) {
    return null;
  }

  const tree = (
    <ModelTreeView
      nodes={nodes}
      highlightedIds={highlightedIds}
      dinosaursByLeaf={dinosaursByLeaf}
      onSelectNode={stage === "gini" ? selectNode : undefined}
      nodeTags={nodeTags}
      focus={
        stage === "rules" && rows[selectedIndex]
          ? { name: String(rows[selectedIndex].nom ?? ""), row: rows[selectedIndex] as TreeFocus["row"] }
          : undefined
      }
    />
  );

  if (stage === "rules") {
    const pickDino = (index: number) => {
      if (index !== selectedIndex) {
        setHasPickedDino(true);
        logAction(`tree_dino:${String(rows[index]?.nom ?? "")}`);
      }

      setSelectedIndex(index);
    };

    return (
      <div className="flex min-h-0 w-full flex-1 gap-[20px]">
        <GuessComparison
          features={features}
          usedFeatures={usedFeatures}
          mostImportantFeature={rootNode.selectedSplit?.feature ?? ""}
          studentGuess={studentGuess}
        />
        {tree}
        <DinoPicker
          rows={rows}
          features={features}
          selectedIndex={selectedIndex}
          prediction={paths[selectedIndex]?.at(-1)?.counts?.majority}
          showsHint={!hasPickedDino}
          onPick={pickDino}
        />
      </div>
    );
  }

  const hasQuestion = Boolean(selectedNode?.selectedSplit && selectedNode.leftId && selectedNode.rightId);

  return (
    <div className="flex min-h-0 w-full flex-1 gap-[20px]">
      {tree}
      <aside className={`${PANEL_CLASS_NAME} overflow-auto`}>
        <StepLabel number={1}>Cliquez sur une question de l&apos;arbre (cadre bleu).</StepLabel>
        {selectedNode && (
          <>
            <p className="rounded-[12px] bg-[#f5f5f5] px-[12px] py-[6px] text-[15px] font-semibold leading-[1.35] text-[#18181b]">
              {hasQuestion && selectedNode.selectedSplit
                ? displayQuestion(selectedNode.selectedSplit)
                : `Le programme répond : ${selectedNode.counts?.majority === "carnivore" ? "Carnivore" : "Herbivore"}`}
            </p>
            <div className="flex flex-col gap-[6px]">
              <StepLabel number={2}>Dinosaures d&apos;entraînement arrivés ici :</StepLabel>
              <NodeCounts node={selectedNode} size="sm" />
            </div>
            {hasQuestion && selectedNode.selectedSplit ? (
              <div className="flex flex-col gap-[6px]">
                <StepLabel number={3}>Les questions possibles ici :</StepLabel>
                <CandidateQuestions node={selectedNode} features={features} />
                <p className="flex flex-wrap items-center gap-[12px] text-[12px] text-[#52525b]">
                  <span className="flex items-center gap-[5px]">
                    <span className="size-[10px] rounded-full" style={{ backgroundColor: DIET_COLORS.carnivore.solid }} /> carnivore
                  </span>
                  <span className="flex items-center gap-[5px]">
                    <span className="size-[10px] rounded-[2px]" style={{ backgroundColor: DIET_COLORS.herbivore.solid }} /> herbivore
                  </span>
                </p>
              </div>
            ) : (
              <p className="text-[14px] leading-[1.4] text-[#52525b]">Pas de question ici : le programme donne sa réponse.</p>
            )}
          </>
        )}
        <button
          type="button"
          className="mt-auto self-start text-[13px] font-medium text-[#006fee] underline underline-offset-4 hover:text-[#0059c9]"
          onClick={() => setIsGiniHelpOpen(true)}
        >
          Qu&apos;est-ce que l&apos;impureté de Gini ?
        </button>
      </aside>

      {isGiniHelpOpen && (
        <ActivityInstructionsOverlay title="L'impureté de Gini" onClose={() => setIsGiniHelpOpen(false)}>
          <GiniInstructionsContent />
        </ActivityInstructionsOverlay>
      )}
    </div>
  );
}
