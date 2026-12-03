import { isValidElement } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatAccent = "lime" | "gold" | "forest" | "red";

export type StatCardProps = {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon | React.ReactNode;
  accent?: StatAccent;
  className?: string;
};

const barClass: Record<StatAccent, string> = {
  lime: "bg-[#F97316]",
  gold: "bg-[#F0C419]",
  forest: "bg-[#2563EB]",
  red: "bg-red-600",
};

const iconWellClass: Record<StatAccent, string> = {
  lime: "bg-[#FFF7ED] text-[#EA580C]",
  gold: "bg-[#FFF8E0] text-[#8A6A00]",
  forest: "bg-[#EFF6FF] text-[#2563EB]",
  red: "bg-red-50 text-red-700",
};

function renderIcon(icon: LucideIcon | React.ReactNode) {
  if (isValidElement(icon)) return icon;
  const Icon = icon as LucideIcon;
  return <Icon className="h-3.5 w-3.5" strokeWidth={2} />;
}

export function StatCard({
  label,
  value,
  icon,
  accent = "lime",
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[0.625rem] border border-[rgba(17,24,39,0.1)] bg-white p-3 shadow-none",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute bottom-0 left-0 top-0 w-0.5",
          barClass[accent],
        )}
      />
      <div className="flex items-start justify-between gap-2 pl-1.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#6B7280]">{label}</p>
          <p className="mt-0.5 text-lg font-extrabold tracking-tight text-[#111827] sm:text-xl">
            {value}
          </p>
        </div>
        {icon != null && (
          <div
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
              iconWellClass[accent],
            )}
          >
            {renderIcon(icon)}
          </div>
        )}
      </div>
    </div>
  );
}

export default StatCard;
