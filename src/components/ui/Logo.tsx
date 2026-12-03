import { BunifuMark } from "@/components/brand/BunifuMark";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  className?: string;
  variant?: "default" | "white";
}

const markSize = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-14 w-14",
  xl: "h-16 w-16",
} as const;

const textSizes = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
  xl: "text-xl",
} as const;

const subtitleSizes = {
  sm: "text-[10px]",
  md: "text-[11px]",
  lg: "text-xs",
  xl: "text-xs",
} as const;

/** Bunifu lockup — forest tile + B mark (never IOUX U). */
const Logo = ({
  size = "md",
  showText = false,
  className = "",
  variant = "default",
}: LogoProps) => {
  if (showText) {
    return (
      <div className={cn("flex items-center gap-3", className)}>
        <BunifuMark className={cn(markSize[size], "shrink-0")} />
        <div className="flex min-w-0 flex-col text-left">
          <span
            className={cn(
              "font-display font-bold leading-tight tracking-tight",
              variant === "white" ? "text-white" : "text-[#111827]",
              textSizes[size],
            )}
          >
            {BRAND.name}
          </span>
          <span
            className={cn(
              "truncate font-medium leading-snug",
              variant === "white" ? "text-white/65" : "text-[#6B7280]",
              subtitleSizes[size],
            )}
          >
            University platform
          </span>
        </div>
      </div>
    );
  }

  return <BunifuMark className={cn(markSize[size], className)} />;
};

export default Logo;
