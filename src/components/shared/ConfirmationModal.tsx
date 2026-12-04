import { useEffect } from "react";
import { cn } from "@/lib/utils";

export type ConfirmationModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  destructive?: boolean;
  className?: string;
};

export function ConfirmationModal({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  destructive = false,
  className,
}: ConfirmationModalProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  if (!open) return null;

  const handleConfirm = async () => {
    await onConfirm();
    onOpenChange(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center"
      role="presentation"
      onClick={() => onOpenChange(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-modal-title"
        className={cn(
          "animate-fade-in w-full rounded-t-xl bg-white p-5 sm:mx-4 sm:max-w-md sm:rounded-xl",
          className,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mx-auto mb-4 h-1 w-10 rounded-full bg-[rgba(17,24,39,0.12)] sm:hidden"
          aria-hidden
        />
        <h2
          id="confirmation-modal-title"
          className="font-display text-lg font-bold tracking-tight text-[#111827]"
        >
          {title}
        </h2>
        {description != null && description !== "" && (
          <div className="mt-2 text-sm leading-relaxed text-[#6B7280]">
            {description}
          </div>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="min-h-[48px] rounded-2xl border border-[rgba(17,24,39,0.12)] bg-white px-5 text-sm font-semibold text-[#111827] transition hover:bg-[#FFF7ED] active:scale-[0.985]"
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={cn(
              "min-h-[48px] rounded-2xl px-5 text-sm font-bold text-white transition active:scale-[0.985]",
              destructive
                ? "bg-red-700 hover:bg-red-800"
                : "bg-[#0F2744] hover:bg-[#0A1C33]",
            )}
            onClick={() => void handleConfirm()}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmationModal;
