import Link from "next/link";
import { PRODUCT_NAME } from "@/config/constants";

export function Header() {
  return (
    <header className="border-border bg-background/80 sticky top-0 z-[var(--z-sticky)] border-b backdrop-blur">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="text-foreground font-semibold">
          {PRODUCT_NAME}
        </Link>
        <nav className="flex items-center gap-4">
          <Link href="/items" className="text-muted-foreground hover:text-foreground text-sm">
            Items
          </Link>
        </nav>
      </div>
    </header>
  );
}
