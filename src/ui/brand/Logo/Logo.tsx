import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const wordmarkSize = { sm: "text-xl", md: "text-2xl", lg: "text-4xl" };
const taglineSize = { sm: "text-sm", md: "text-base", lg: "text-xl" };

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
      <span
        aria-hidden="true"
        className={cn("font-script text-muted-foreground leading-tight", taglineSize[size])}
      >
        House of ANBAVA
      </span>
    </span>
  );
}
