"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/ui/brand/Logo";

const SESSION_KEY = "hoa.intro-seen";

export function IntroReveal() {
  const [phase, setPhase] = useState<"hidden" | "visible" | "done">("hidden");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      return;
    }

    const showTimer = setTimeout(() => setPhase("visible"), 0);
    const hideTimer = setTimeout(() => setPhase("done"), 2000);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden" || phase === "done") return null;

  return (
    <div
      aria-hidden="true"
      style={{
        animation:
          phase === "visible"
            ? "fadeIn 0.5s ease-out forwards, fadeOut 0.5s 1.5s ease-in forwards"
            : undefined,
      }}
      className="bg-background pointer-events-none fixed inset-0 z-[900] flex flex-col items-center justify-center"
    >
      <Logo size="lg" />
    </div>
  );
}
