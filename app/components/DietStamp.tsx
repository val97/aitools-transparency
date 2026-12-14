"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId } from "react";

// The archaeologists' label as a rubber stamp pressed onto the sheet (C4 and
// C6 at step 1: they see the team's label). Shown in place of the small
// "C" / "H" ring of the main card; mount it with a key per dinosaur so the
// stamp lands again on each new sheet.
const DIET_STAMPS = {
  carnivore: { color: "#6d3fc0", word: "CARNIVORE" },
  herbivore: { color: "#b5650d", word: "HERBIVORE" },
} as const;

export function DietStamp({ className = "", diet }: { className?: string; diet: "carnivore" | "herbivore" }) {
  const reduceMotion = useReducedMotion();
  const grainId = `stamp-grain-${useId().replace(/:/g, "")}`;
  const { color, word } = DIET_STAMPS[diet];

  return (
    <motion.div
      animate={{ opacity: 1, rotate: -12, scale: 1 }}
      aria-label={`Étiquette de l'équipe : ${diet}`}
      className={`pointer-events-none mix-blend-multiply ${className}`}
      initial={reduceMotion ? false : { opacity: 0, rotate: -4, scale: 2.4 }}
      role="img"
      transition={{ delay: 0.35, type: "spring", stiffness: 520, damping: 24, mass: 0.8 }}
    >
      <svg aria-hidden="true" className="block h-auto w-full" viewBox="0 0 300 124">
        <defs>
          {/* Rubber-stamp grain: small specks where the ink did not take. */}
          <filter id={grainId} x="0" y="0" width="100%" height="100%">
            <feTurbulence baseFrequency="0.85" numOctaves="2" result="noise" seed="7" type="fractalNoise" />
            <feColorMatrix
              in="noise"
              result="mask"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 2.2"
            />
            <feComposite in="SourceGraphic" in2="mask" operator="in" />
          </filter>
        </defs>
        <g fill={color} filter={`url(#${grainId})`} stroke={color}>
          <rect fill="none" height="112" rx="12" strokeWidth="7" width="288" x="6" y="6" />
          <rect fill="none" height="90" rx="6" strokeWidth="2.5" width="266" x="17" y="17" />
          <text
            fontFamily="Inter, sans-serif"
            fontSize="15"
            fontWeight="700"
            letterSpacing="2.5"
            stroke="none"
            textAnchor="middle"
            x="150"
            y="42"
          >
            {"ÉTIQUETTE DE L'ÉQUIPE"}
          </text>
          <text
            fontFamily="Inter, sans-serif"
            fontSize="46"
            fontWeight="900"
            lengthAdjust="spacingAndGlyphs"
            stroke="none"
            textAnchor="middle"
            textLength="240"
            x="150"
            y="90"
          >
            {word}
          </text>
        </g>
      </svg>
    </motion.div>
  );
}
