import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: 1 | 2 | 3 | 4;
};

/**
 * IntersectionObserver reveal — adds `.in` to `.reveal` when visible.
 * Pair with `.reveal` / `.reveal-delay-N` in bunifu-marketing.css.
 */
export function Reveal({ children, className, delay }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("in");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        "reveal",
        delay ? `reveal-delay-${delay}` : undefined,
        className,
      )}
    >
      {children}
    </div>
  );
}

export default Reveal;
