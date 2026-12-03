import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}

/**
 * Portal page hero — §26
 * Flat forest bar, lime 4×16 tick, white title, optional actions. No photo, no sheen.
 */
export function PageHeader({ title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("page-hero", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="page-hero__tick mt-1.5" aria-hidden />
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold leading-tight tracking-tight text-white sm:text-lg">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-0.5 max-w-3xl text-xs font-medium leading-snug text-white/65">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2 pl-3.5 sm:pl-0">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
