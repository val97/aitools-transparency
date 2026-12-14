"use client";

import { Tooltip } from "@heroui/react";

type TourTipContentProps = {
  label: string;
  onDismiss: () => void;
  placement?: "top" | "right" | "bottom" | "left";
  // Width, padding, corners and type, as each step had them.
  plainClassName: string;
};

// The small bubble of a step-page tour tip, C1 to C3 only. C4 to C7 have none:
// Prof. Morel's scenes and the pages' own lines say what to do.
export function TourTipContent({ label, onDismiss, placement = "top", plainClassName }: TourTipContentProps) {
  return (
    <Tooltip.Content
      className={`z-[90] ${plainClassName} break-normal border border-[#dedee0] bg-white leading-[1.35] text-[#24324a] shadow-[0_12px_28px_rgba(0,0,0,0.18)]`}
      placement={placement}
      showArrow
      onClick={onDismiss}
    >
      <Tooltip.Arrow className="text-white [&_[data-slot=overlay-arrow]]:fill-white [&_[data-slot=overlay-arrow]]:stroke-[#dedee0]" />
      <p>{label}</p>
    </Tooltip.Content>
  );
}
