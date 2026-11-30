import type { ReactNode } from "react";
import { Header } from "./_components/Header";
import { Footer } from "./_components/Footer";
import { IntroReveal } from "./_components/IntroReveal";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <IntroReveal />
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1" id="main-content">
          {children}
        </main>
        <Footer />
      </div>
    </>
  );
}
