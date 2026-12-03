import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { BunifuMark } from "@/components/brand/BunifuMark";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

type SiteNavProps = {
  /** Transparent over full-bleed hero; fades to solid white on scroll */
  overlay?: boolean;
};

const LINKS = [
  { label: "Modules", to: "/#modules" },
  { label: "How it works", to: "/#how" },
];

/**
 * Marketing SiteNav — §24
 * progress = clamp(scrollY/180, 0, 1); active = lime pill always.
 */
export function SiteNav({ overlay = false }: SiteNavProps) {
  const location = useLocation();
  const [progress, setProgress] = useState(overlay ? 0 : 1);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!overlay) {
      setProgress(1);
      return;
    }
    const onScroll = () => setProgress(Math.min(1, Math.max(0, window.scrollY / 180)));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheetOpen]);

  useEffect(() => {
    setSheetOpen(false);
  }, [location.pathname, location.hash]);

  const scrolled = progress > 0.72;
  const shadow =
    progress > 0.08 ? `0 8px 28px rgba(17,24,39,${0.07 * progress})` : "none";
  const blur = progress > 0.05 ? `blur(${12 * progress}px)` : "none";

  const isActive = (to: string) => {
    if (to.includes("#")) {
      const hash = `#${to.split("#")[1]}`;
      return location.pathname === "/" && location.hash === hash;
    }
    return location.pathname === to;
  };

  return (
    <>
      <nav
        className={cn("nav", overlay && "on-hero", scrolled && "scrolled")}
        style={{
          ["--nav-progress" as string]: String(progress),
          boxShadow: overlay ? shadow : undefined,
          backdropFilter: overlay ? blur : undefined,
          WebkitBackdropFilter: overlay ? blur : undefined,
        }}
      >
        <div className="nav-inner">
          <Link to="/" className="brand">
            <BunifuMark className="h-7 w-7 sm:h-8 sm:w-8" />
            <span className="brand-name">{BRAND.name}</span>
          </Link>

          <div className="nav-links">
            {LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn("nav-link", isActive(link.to) && "active")}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="nav-right">
            <Link to="/login" className="sign-in max-[900px]:hidden">
              Sign in
            </Link>
            <Link to="/login?mode=signup" className="btn btn-dark">
              Get started
              <span className="node" aria-hidden>
                →
              </span>
            </Link>
            <button
              type="button"
              className="burger"
              aria-label="Open menu"
              aria-expanded={sheetOpen}
              onClick={() => setSheetOpen(true)}
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </nav>

      {sheetOpen ? (
        <div className="nav-sheet" role="dialog" aria-modal="true">
          <div className="flex items-center justify-between gap-3 pb-4">
            <Link to="/" className="brand" onClick={() => setSheetOpen(false)}>
              <BunifuMark className="h-7 w-7 sm:h-8 sm:w-8" />
              <span className="brand-name" style={{ color: "#FFFFFF" }}>
                {BRAND.name}
              </span>
            </Link>
            <button
              type="button"
              className="burger"
              aria-label="Close menu"
              onClick={() => setSheetOpen(false)}
              style={{ background: "rgba(255,255,255,0.1)" }}
            >
              <X className="h-5 w-5 text-white" strokeWidth={1.75} />
            </button>
          </div>
          {LINKS.map((link) => (
            <Link key={link.to} to={link.to} onClick={() => setSheetOpen(false)}>
              {link.label}
            </Link>
          ))}
          <Link to="/login" onClick={() => setSheetOpen(false)}>
            Sign in
          </Link>
          <Link
            to="/login?mode=signup"
            className="btn btn-lime mt-4 inline-flex"
            onClick={() => setSheetOpen(false)}
          >
            Get started
            <span className="node" aria-hidden>
              →
            </span>
          </Link>
        </div>
      ) : null}
    </>
  );
}

export default SiteNav;
