"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Moon, Sun, Menu, X } from "lucide-react";
import { Logo } from "@/ui/brand/Logo";
import { WhatsAppIcon } from "@/ui/brand/icons";
import { cn } from "@/lib/utils";
import type { SiteSettings } from "@/services/site-settings";
import { useSiteSettings } from "@/features/site-settings/api/site-settings.queries";

interface NavClientProps {
  settings: SiteSettings;
}

const NAV_LINKS = [
  { label: "Services", href: "#services" },
  { label: "Portfolio", href: "#portfolio" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
] as const;

export function NavClient({ settings: serverSettings }: NavClientProps) {
  // Client-side fetch: visible in DevTools Network tab; falls back to SSR prop when backend is unreachable.
  const { data: liveSettings } = useSiteSettings();
  const settings = liveSettings ?? serverSettings;
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const lastScrollY = useRef(0);
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      if (y > 80) {
        setHidden(y > lastScrollY.current);
      } else {
        setHidden(false);
      }
      lastScrollY.current = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function toggleTheme() {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header
      className={cn(
        "border-border bg-background/90 sticky top-0 z-[var(--z-sticky)] border-b backdrop-blur-md",
        "transition-transform duration-300 ease-out will-change-transform",
        hidden && !menuOpen && "-translate-y-full",
      )}
    >
      {/* Skip link */}
      <a
        href="#main-content"
        className={cn(
          "sr-only focus:not-sr-only focus:absolute focus:z-50",
          "focus:top-4 focus:left-4 focus:rounded-md focus:px-4 focus:py-2",
          "focus:bg-primary focus:text-primary-foreground",
          "focus:ring-ring focus:ring-2 focus:ring-offset-2 focus:outline-none",
        )}
      >
        Skip to content
      </a>

      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        {/* Logo */}
        <Link href="/" aria-label="House of ANBAVA - Home">
          <Logo size="sm" />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-label text-muted-foreground hover:text-foreground tracking-widest uppercase transition-colors duration-200"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              mounted
                ? resolvedTheme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
                : "Toggle theme"
            }
            className={cn(
              "text-muted-foreground hover:text-foreground rounded-md p-2",
              "hover:bg-muted/50 transition-colors duration-200",
              "focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
            )}
          >
            {mounted && resolvedTheme === "dark" ? (
              <Sun size={18} aria-hidden />
            ) : (
              <Moon size={18} aria-hidden />
            )}
          </button>

          {/* WhatsApp CTA — desktop only */}
          {settings.contact.whatsapp && (
            <a
              href={`https://wa.me/${settings.contact.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Book via WhatsApp"
              className={cn(
                "hidden items-center gap-2 rounded-md md:inline-flex",
                "bg-primary text-label text-primary-foreground px-4 py-2 font-medium",
                "hover:bg-accent transition-colors duration-200",
                "focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
              )}
            >
              <WhatsAppIcon size={16} />
              Book Now
            </a>
          )}

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className={cn(
              "text-muted-foreground hover:text-foreground rounded-md p-2 md:hidden",
              "hover:bg-muted/50 transition-colors duration-200",
              "focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none",
            )}
          >
            {menuOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="border-border bg-background/95 border-t px-4 py-6 md:hidden"
        >
          <ul className="flex flex-col gap-1" role="list">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={closeMenu}
                  className={cn(
                    "text-h3 block py-3 font-serif font-semibold tracking-widest uppercase",
                    "text-foreground hover:text-primary transition-colors duration-200",
                    "border-border/50 border-b last:border-0",
                  )}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          {settings.contact.whatsapp && (
            <a
              href={`https://wa.me/${settings.contact.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Book via WhatsApp"
              className={cn(
                "mt-6 flex items-center justify-center gap-2 rounded-md",
                "bg-primary text-label text-primary-foreground px-6 py-3 font-medium",
                "focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none",
              )}
            >
              <WhatsAppIcon size={18} />
              Book Now
            </a>
          )}
        </nav>
      )}
    </header>
  );
}
