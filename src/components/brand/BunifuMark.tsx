import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

export type BunifuMarkProps = {
  className?: string;
  title?: string;
  glyphOnly?: boolean;
};

/** Bunifu mark — blue tile + open book + orange node */
export function BunifuMark({
  className,
  title = BRAND.name,
  glyphOnly = false,
}: BunifuMarkProps) {
  const { blue, orange, nearWhite, ink } = BRAND.colors;
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("h-9 w-9", className)}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      {!glyphOnly ? <rect width="40" height="40" rx="10" fill={blue} /> : null}
      <path
        d="M20 11.5c-5.2-2.4-9.2-1.6-11.5.2v16.2c2.6-1.8 6.8-2.6 11.5-.6"
        fill="none"
        stroke={glyphOnly ? ink : nearWhite}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 11.5c5.2-2.4 9.2-1.6 11.5.2v16.2c-2.6-1.8-6.8-2.6-11.5-.6"
        fill="none"
        stroke={glyphOnly ? ink : nearWhite}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 12v15.5"
        fill="none"
        stroke={glyphOnly ? ink : nearWhite}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="30.5" cy="10.5" r="3.2" fill={orange} />
    </svg>
  );
}

export function NavBunifuMark({ className, title }: Omit<BunifuMarkProps, "glyphOnly">) {
  return <BunifuMark className={className} title={title} glyphOnly />;
}

export default BunifuMark;
