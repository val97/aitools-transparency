import { type ReactNode } from "react";
import { asDiet, DIET_COLORS, DIET_LABELS } from "@/app/lib/uiStyle";

// A flat label for a diet: square corners, no shadow, never white text on a
// solid fill, so it cannot be mistaken for a button.
export function DietTag({
  diet,
  size = "md",
  block = false,
  children,
}: {
  diet: unknown;
  size?: "sm" | "md" | "lg";
  // Full width, for counts such as "Carnivores : 4".
  block?: boolean;
  // Replaces the default "Carnivore" / "Herbivore".
  children?: ReactNode;
}) {
  const resolvedDiet = asDiet(diet);
  const colors = DIET_COLORS[resolvedDiet];

  return (
    <span
      className={`${block ? "flex w-full" : "inline-flex"} items-center justify-center whitespace-nowrap rounded-[6px] font-semibold ${
        {
          sm: "min-h-[22px] px-[8px] text-[12px]",
          md: "min-h-[28px] px-[10px] text-[14px]",
          lg: "min-h-[34px] px-[12px] text-[18px]",
        }[size]
      }`}
      style={{ backgroundColor: colors.tint, color: colors.text, boxShadow: `inset 0 0 0 1px ${colors.ring}` }}
    >
      {children ?? DIET_LABELS[resolvedDiet]}
    </span>
  );
}
