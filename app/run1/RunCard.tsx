"use client";

import Image from "next/image";
import { useState } from "react";

const CARD_SOURCES = (name: string) => [`/data/run1/cards/${name}.png`, `/dino_sheets/${name}.png`];
const CARD_ASPECT = "aspect-[636/904]";

// The dinosaur's card, trying each source in turn.
export function RunCard({ name, className = "" }: { name: string; className?: string }) {
  const sources = CARD_SOURCES(name);
  const [sourceIndex, setSourceIndex] = useState(0);
  const source = sources[sourceIndex];

  return (
    <div className={`relative ${CARD_ASPECT} overflow-hidden rounded-[18px] bg-[#f3eee7] shadow-[-7px_7px_4px_0px_rgba(0,0,0,0.25)] ${className}`}>
      {source ? (
        <Image
          fill
          unoptimized
          alt={name}
          className="object-cover"
          sizes="320px"
          src={source}
          onError={() => setSourceIndex((current) => current + 1)}
        />
      ) : (
        <div className="flex h-full items-center justify-center p-4 text-center text-xl font-bold text-zinc-700">{name}</div>
      )}
    </div>
  );
}
