"use client";

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuRotateCw } from "react-icons/lu";

// The dinosaurs as a pile of cards (C4 to C7, training part 2 and evaluation
// part 1): the top card goes into the program, the others wait underneath.
// In the evaluation the real diet is written on the back of the card, which
// the program never sees.

// The edges of the cards still waiting; the pile gets thinner card after card.
export function PileEdges({ remaining }: { remaining: number }) {
  return (
    <>
      {Array.from({ length: Math.min(remaining, 3) }, (_, layer) => layer + 1)
        .reverse()
        .map((layer) => (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-[20px] border-[2px] border-[#c9bfae] bg-white"
            key={layer}
            style={{ transform: `translate(${-5 * layer}px, ${5 * layer}px)` }}
          />
        ))}
    </>
  );
}

// The top card. `back` makes it a card with two sides: a click anywhere on it
// turns it over.
export function PileCard({
  name,
  remaining,
  className,
  children,
  back,
  isFlipped = false,
  onFlip,
}: {
  name: string;
  remaining: number;
  className: string;
  children: ReactNode;
  back?: ReactNode;
  isFlipped?: boolean;
  onFlip?: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const turnIcon = onFlip && (
    <LuRotateCw aria-hidden="true" className="absolute bottom-[10px] right-[12px] size-[18px] text-[#006fee]" />
  );

  return (
    <div className="relative min-w-0 [perspective:1200px]">
      <PileEdges remaining={remaining} />
      <motion.div
        animate={{ opacity: 1, x: 0, y: 0 }}
        className="relative [transform-style:preserve-3d]"
        initial={reduceMotion ? false : { opacity: 0, x: -10, y: 10 }}
        key={name}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <motion.div
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          className="relative [transform-style:preserve-3d]"
          initial={false}
          transition={{ duration: reduceMotion ? 0 : 0.5, ease: "easeInOut" }}
        >
          <article
            aria-hidden={isFlipped}
            aria-label={`Données de ${name}`}
            className={`relative [backface-visibility:hidden] ${className}`}
          >
            {children}
            {turnIcon}
          </article>
          {back && (
            <div
              aria-hidden={!isFlipped}
              className={`absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] ${className}`}
            >
              {/* Not in the page before it is turned over. */}
              {isFlipped && back}
              {turnIcon}
            </div>
          )}
        </motion.div>
        {onFlip && (
          <button
            aria-label={`Retourner la carte de ${name}`}
            className="absolute inset-0 cursor-pointer rounded-[20px]"
            onClick={onFlip}
            type="button"
          />
        )}
      </motion.div>
    </div>
  );
}

// The same card, small, going along the arrow into the program.
export function TravellingCard({ name }: { name: string }) {
  if (useReducedMotion()) {
    return null;
  }

  return (
    <motion.span
      animate={{ opacity: [0, 1, 1, 0], x: [-46, -20, 24, 52] }}
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 z-10 -ml-[15px] -mt-[19px] flex h-[38px] w-[30px] flex-col gap-[4px] rounded-[5px] border-[2px] border-[#006fee] bg-white p-[4px]"
      initial={{ opacity: 0, x: -46 }}
      key={name}
      transition={{ delay: 0.15, duration: 0.85, ease: "easeInOut" }}
    >
      <span className="h-[4px] rounded-full bg-[#18181b]" />
      <span className="h-[3px] rounded-full bg-[#c9bfae]" />
      <span className="h-[3px] w-[70%] rounded-full bg-[#c9bfae]" />
    </motion.span>
  );
}
