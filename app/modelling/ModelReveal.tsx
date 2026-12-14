"use client";

import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { DietTag } from "@/app/components/DietTag";
import { type Shape } from "@/app/components/StepVisuals";
import { STATIC_CARD_CLASS } from "@/app/lib/uiStyle";
import { type TrainedTreeNode } from "@/app/lib/experimentCollection";
import { type TrainingTableRow } from "./tableRows";
import { type WhiteBoxGiniResult, type WhiteBoxNodeCounts, type WhiteBoxTreeNode } from "./trainingState";
import { whiteBoxPathForRow } from "./whiteBoxTree";


export function StepLabel({ number, children }: { number?: number; children: ReactNode }) {
  return (
    <p className="flex items-start gap-[8px] text-[15px] font-semibold leading-[1.35] text-[#18181b]">
      {number !== undefined && (
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#006fee] text-[12px] text-white">
          {number}
        </span>
      )}
      <span>{children}</span>
    </p>
  );
}

const COLUMN_CARD_CLASS =
  "flex flex-col gap-[8px] rounded-[20px] bg-white p-[12px] shadow-[0_2px_8px_rgba(0,0,0,0.06),0_14px_28px_rgba(0,0,0,0.08)]";

// A side column of the step 3 pages: its numbered title sits on the panel,
// above the white card, so the cards hold only what is read or clicked.
export function Column({
  number,
  title,
  width,
  fit = false,
  children,
}: {
  number?: number;
  title: ReactNode;
  // A fixed width; without one the column takes the room left.
  width?: string;
  // The card keeps its content's height instead of filling the column.
  fit?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`flex flex-col gap-[6px] ${fit ? "shrink-0" : "min-h-0"} ${width ? `${width} shrink-0` : "min-w-0 flex-1"}`}
    >
      <StepLabel number={number}>{title}</StepLabel>
      <div className={`${COLUMN_CARD_CLASS} ${fit ? "" : "min-h-0 flex-1 overflow-auto"}`}>{children}</div>
    </section>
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

export function groupShapes(counts: WhiteBoxNodeCounts | undefined): Shape[] {
  return [
    ...Array.from({ length: counts?.carnivores ?? 0 }, () => "c" as const),
    ...Array.from({ length: counts?.herbivores ?? 0 }, () => "h" as const),
  ];
}

export function formatGini(value: number) {
  return value.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// White cards and elbow connectors, scaled down to fit the panel. In a low
// window (browser zoom) the tree keeps a readable size and the page scrolls.
// Nothing in the tree can be clicked, so it all stays flat.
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
  rowGap,
  isCompact,
}: {
  node: WhiteBoxTreeNode;
  nodesById: Map<string, WhiteBoxTreeNode>;
  highlightedIds: Set<string>;
  rowGap: number;
  isCompact: boolean;
}) {
  const isHighlighted = highlightedIds.has(node.id);
  const noNode = node.leftId ? nodesById.get(node.leftId) : undefined;
  const yesNode = node.rightId ? nodesById.get(node.rightId) : undefined;
  const cardClassName = `relative flex flex-col rounded-[20px] bg-white text-left ${SURFACE_SHADOW} ${STATIC_CARD_CLASS} ${isHighlighted ? "ring-[3px] ring-[#006fee]" : ""}`;
  const branchClassName = (isTaken: boolean) =>
    `flex min-h-[22px] items-center justify-center border-b-2 text-[15px] font-semibold uppercase tracking-wide ${
      isTaken ? "border-[#006fee] text-[#006fee]" : "border-[#d4d4d8] text-[#5f5f68]"
    }`;
  const childProps = { nodesById, highlightedIds, rowGap, isCompact };

  if (node.selectedSplit && noNode && yesNode) {
    return (
      <div className="flex flex-col items-center">
        <div
          data-reveal-node={node.id}
          data-tree-node-card={node.id}
          className={`${cardClassName} gap-[2px] px-[8px] py-[8px] ${isCompact ? "w-[192px]" : "w-[290px]"}`}
        >
          <span className="text-balance text-center text-[17px] font-semibold leading-[1.2] text-[#18181b]">
            {displayQuestion(node.selectedSplit)}
          </span>
          <span className="grid w-full grid-cols-2 gap-[12px] px-[8px]">
            <span data-tree-branch-button={`${node.id}:no`} className={branchClassName(isHighlighted && highlightedIds.has(noNode.id))}>
              NON
            </span>
            <span data-tree-branch-button={`${node.id}:yes`} className={branchClassName(isHighlighted && highlightedIds.has(yesNode.id))}>
              OUI
            </span>
          </span>
        </div>
        <div style={{ height: rowGap }} aria-hidden="true" />
        <div className={`flex items-start justify-center ${isCompact ? "gap-[10px]" : "gap-[14px]"}`}>
          <RevealNode node={noNode} {...childProps} />
          <RevealNode node={yesNode} {...childProps} />
        </div>
      </div>
    );
  }

  const prediction = node.counts?.majority ?? "herbivore";

  return (
    <div
      data-reveal-node={node.id}
      data-tree-node-card={node.id}
      className={`${cardClassName} items-center py-[10px] ${isCompact ? "w-[106px]" : "w-[126px]"}`}
    >
      <span className="flex flex-col items-center gap-[4px]">
        <span className="text-[14px] font-medium leading-[1.3] text-[#5f5f68]">Réponse :</span>
        <DietTag diet={prediction} />
      </span>
    </div>
  );
}

export function ModelTreeView({
  nodes,
  highlightedIds,
  maxScale = 1,
  isCompact = false,
  traveller,
}: {
  nodes: WhiteBoxTreeNode[];
  highlightedIds: Set<string>;
  // How much the tree may grow to fill its frame.
  maxScale?: number;
  // Narrower cards, to sit between two other boxes; centred in its frame.
  isCompact?: boolean;
  // A dinosaur going down the tree, above the card it has reached.
  traveller?: { name: string; nodeId: string; value: string };
}) {
  const nodesById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const rootNode = nodesById.get("root") ?? nodes[0];
  const frameRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [connectorLines, setConnectorLines] = useState<ConnectorLine[]>([]);
  const [cardTops, setCardTops] = useState<Map<string, { x: number; y: number }>>(new Map());
  const travellerTop = traveller && cardTops.get(traveller.nodeId);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;

    if (!frame || !content) {
      return;
    }

    let animationFrame: number | null = null;

    const measure = () => {
      // No room yet: a scale of 0 would lose the lines for good.
      if (frame.clientWidth === 0 || frame.clientHeight === 0) {
        return;
      }

      const width = content.offsetWidth;
      const height = content.offsetHeight;
      const nextScale = Math.min(maxScale, frame.clientWidth / width, frame.clientHeight / height);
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

      const nextTops = new Map<string, { x: number; y: number }>();

      content.querySelectorAll<HTMLElement>("[data-tree-node-card]").forEach((card) => {
        const rect = card.getBoundingClientRect();

        nextTops.set(card.dataset.treeNodeCard ?? "", {
          x: (rect.left + rect.width / 2 - contentRect.left) / currentScale,
          y: (rect.top - contentRect.top) / currentScale,
        });
      });

      setCardTops(nextTops);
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
  }, [nodes, highlightedIds, maxScale]);

  return (
    <div ref={frameRef} className="relative min-h-0 min-w-0 flex-1 overflow-hidden [@media(max-height:620px)]:min-h-[400px]">
      {rootNode && (
        <div
          ref={contentRef}
          className={`absolute left-1/2 w-max ${isCompact ? "top-1/2 p-[4px]" : "top-0 p-[12px]"} ${traveller ? "pt-[44px]" : ""}`}
          style={
            isCompact
              ? { transform: `translate(-50%, -50%) scale(${scale})` }
              : { transform: `translateX(-50%) scale(${scale})`, transformOrigin: "top center" }
          }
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
              rowGap={traveller ? 44 : isCompact ? 20 : 26}
              isCompact={isCompact}
            />
          </div>
          {traveller && travellerTop && (
            <motion.div
              animate={{ opacity: 1, x: travellerTop.x, y: travellerTop.y - 36 }}
              className="pointer-events-none absolute left-0 top-0 z-10"
              initial={{ opacity: 0, x: travellerTop.x, y: travellerTop.y - 50 }}
              key={traveller.name}
              transition={{ duration: 0.6, ease: "easeInOut" }}
            >
              <p
                aria-live="polite"
                className="flex h-[32px] -translate-x-1/2 items-center gap-[7px] whitespace-nowrap rounded-full bg-[#006fee] px-[14px] text-[16px] font-bold text-white shadow-[0_3px_10px_rgba(0,111,238,0.35)]"
              >
                {traveller.name}
                {traveller.value && <span className="font-medium">· {traveller.value}</span>}
              </p>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}

// A dinosaur's way down the tree: the cards to light up.
export function useTreePath(
  row: Record<string, string | number | boolean | undefined> | undefined,
  nodes: WhiteBoxTreeNode[] | undefined,
) {
  return useMemo(() => {
    const path = row && nodes ? whiteBoxPathForRow(row as TrainingTableRow, nodes) : [];

    return { highlightedIds: new Set(path.map((node) => node.id)) };
  }, [row, nodes]);
}
