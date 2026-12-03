import { cn } from "@/lib/utils";

export type EmptyStateProps = {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
};

export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn("portal-empty", className)}>
      <p className="text-sm font-bold text-[#111827]">{title}</p>
      {description != null && description !== "" && (
        <p className="mt-1.5 text-[11px] font-medium leading-relaxed text-[#6B7280]">
          {description}
        </p>
      )}
      {action != null && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export default EmptyState;
