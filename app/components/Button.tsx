import { type ButtonHTMLAttributes, type ReactNode } from "react";

type ButtonTone = "herbivore" | "carnivore" | "default";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children?: ReactNode;
  variant?: ButtonTone;
  isActive?: boolean;
  isDisabled?: boolean;
};

export function Button({
  children,
  variant = "default",
  isActive = false,
  isDisabled = false,
  className,
  ...props
}: ButtonProps) {
  const variantStyles = {
    herbivore: "bg-[#b5650d] text-[#fcfcfc]",
    carnivore: "bg-[#6d3fc0] text-[#fcfcfc]",
    default: "bg-[#27272a] text-[#fcfcfc]",
  };

  return (
    <button
      type={props.type ?? "button"}
      disabled={isDisabled || props.disabled}
      className={`
        content-stretch flex items-center justify-center px-[16px] py-[11px] 
        rounded-[22px] max-h-[40px] min-h-[40px] w-full gap-[8px]
        font-['Inter:Medium',sans-serif] font-medium text-[24px] leading-[32px]
        transition-all duration-200
        ${variantStyles[variant]}
        ${isActive ? "scale-[1.02] shadow-[0_0_0_3px_rgba(24,24,27,0.14)]" : ""}
        ${isDisabled || props.disabled ? "cursor-not-allowed opacity-55" : ""}
        ${className || ""}
      `}
      {...props}
    >
      {children}
    </button>
  );
}
