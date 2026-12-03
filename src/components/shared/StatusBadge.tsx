import { cn } from "@/lib/utils";

export type StatusTone =
  | "success"
  | "pending"
  | "danger"
  | "neutral"
  | "info";

export type StatusBadgeProps = {
  children?: React.ReactNode;
  status?: React.ReactNode;
  tone?: StatusTone;
  className?: string;
};

const toneClass: Record<StatusTone, string> = {
  success: "bg-[#FFF7ED] text-[#EA580C]",
  pending: "bg-[#FFF8E0] text-[#8A6A00]",
  danger: "bg-red-50 text-red-700",
  neutral: "bg-gray-100 text-gray-700",
  info: "bg-blue-50 text-blue-700",
};

export function StatusBadge({
  children,
  status,
  tone = "neutral",
  className,
}: StatusBadgeProps) {
  const content = children ?? status;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-medium uppercase",
        toneClass[tone],
        className,
      )}
    >
      {content}
    </span>
  );
}

export default StatusBadge;
