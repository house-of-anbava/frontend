import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const wordmarkSize = { sm: "text-xl", md: "text-2xl", lg: "text-4xl" };
// Script sizes: sm = header (22px), md = footer (28px), lg = intro (36px)
const taglineSize = { sm: "text-[1.375rem]", md: "text-[1.75rem]", lg: "text-[2.25rem]" };

export function Logo({ className, size = "md" }: LogoProps) {
  return (
    <span
      aria-label="House of ANBAVA"
      className={cn("flex flex-col items-start leading-none select-none", className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "text-foreground font-serif font-black tracking-[0.25em] uppercase",
          wordmarkSize[size],
        )}
      >
        HOA
      </span>
      {/* Dancing Script 700 — title case matches the real studio sign */}
      <span
        aria-hidden="true"
        className={cn("font-script text-foreground leading-tight font-bold", taglineSize[size])}
        style={{ fontWeight: 700 }}
      >
        House of Anbava
      </span>
    </span>
  );
}
