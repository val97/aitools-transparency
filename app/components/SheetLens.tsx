"use client";

import { motion } from "framer-motion";
import { type PointerEvent, type ReactNode, useRef, useState } from "react";
import { FiZoomIn } from "react-icons/fi";
import { logAction } from "@/app/lib/experimentCollection";

// A magnifying glass over a fact sheet: the sheet keeps its size, and a wide
// glass shows the lines under the mouse (or a finger) enlarged. It is as wide
// as the sheet's lines of text, so the group reads whole lines and only moves
// up and down.
const GLASS_HEIGHT = 190;
const GLASS_BORDER = 4;
// The width of the enlarged sheet: its text is then about 16 px high.
const ENLARGED_WIDTH = 750;
// The part of the sheet's width the glass shows, and where it starts: the lines
// of text. Near the right edge it slides to the end of the sheet (timeline).
const SHOWN_SHARE = 0.86;
const TEXT_START = 0.055;
const SLIDES_FROM = 0.8;
// How far the glass may go past the top and bottom of the sheet (the panel
// around it would cut it off further out).
const OVERHANG = 18;

type Spot = { x: number; y: number; width: number; height: number };

export function SheetLens({
  name,
  className = "",
  wrapperClassName = "",
  renderSheet,
}: {
  // The sheet's name in the time log (first use only).
  name: string;
  // The sheet's size and frame.
  className?: string;
  wrapperClassName?: string;
  // The sheet, filling its box. Drawn twice: on the page and inside the glass.
  renderSheet: (isInGlass: boolean) => ReactNode;
}) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const hasLogged = useRef(false);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;

    if (x < 0 || y < 0 || x > box.width || y > box.height) {
      setSpot(null);
      return;
    }

    if (!hasLogged.current) {
      hasLogged.current = true;
      logAction(`lens_used:${name}`);
    }

    setSpot({ x, y, width: box.width, height: box.height });
  };

  const enlargedWidth = spot ? Math.max(ENLARGED_WIDTH, spot.width * 1.35) : 0;
  const glassWidth = enlargedWidth * SHOWN_SHARE;
  const slide = spot ? Math.max(0, spot.x / spot.width - SLIDES_FROM) / (1 - SLIDES_FROM) : 0;
  const glass = spot && {
    zoom: enlargedWidth / spot.width,
    // Centred on the sheet; the line under the pointer stays under it.
    left: (spot.width - glassWidth) / 2,
    top: Math.min(Math.max(spot.y - GLASS_HEIGHT / 2, -OVERHANG), spot.height + OVERHANG - GLASS_HEIGHT),
    start: (TEXT_START + slide * (1 - SHOWN_SHARE - TEXT_START)) * enlargedWidth,
  };

  return (
    <div
      className={`relative touch-none select-none ${wrapperClassName}`}
      onPointerCancel={() => setSpot(null)}
      onPointerDown={follow}
      onPointerLeave={() => setSpot(null)}
      onPointerMove={follow}
      onPointerUp={(event) => event.pointerType !== "mouse" && setSpot(null)}
    >
      <div className={`relative overflow-hidden ${className}`}>
        {renderSheet(false)}
        {!spot && (
          <p className="absolute inset-x-0 bottom-[1.4%] mx-auto flex w-fit items-center gap-[6px] whitespace-nowrap rounded-full bg-[#2b1d14] px-[12px] py-[4px] text-[13px] font-semibold text-white">
            <FiZoomIn aria-hidden="true" className="text-[15px]" />
            Passez la souris pour lire
          </p>
        )}
      </div>
      {spot && glass && (
        <motion.div
          animate={{ opacity: 1 }}
          aria-hidden="true"
          className="pointer-events-none absolute z-20 overflow-hidden rounded-[16px] border-[#2b1d14] bg-white shadow-[0_0_0_2px_#fffaf0,0_10px_26px_rgba(0,0,0,0.4)]"
          data-lens
          initial={{ opacity: 0 }}
          style={{
            borderWidth: GLASS_BORDER,
            height: GLASS_HEIGHT,
            left: glass.left,
            top: glass.top,
            width: glassWidth,
          }}
          transition={{ duration: 0.12 }}
        >
          <div
            className="absolute"
            style={{
              height: spot.height * glass.zoom,
              left: -glass.start,
              top: spot.y - glass.top - GLASS_BORDER - spot.y * glass.zoom,
              width: enlargedWidth,
            }}
          >
            {renderSheet(true)}
          </div>
        </motion.div>
      )}
    </div>
  );
}
