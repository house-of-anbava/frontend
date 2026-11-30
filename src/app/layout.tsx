import type { Metadata } from "next";
import { Playfair_Display, Inter, Dancing_Script } from "next/font/google";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { env } from "@/config/env";
import { getSiteSettings } from "@/services/site-settings";
import { buildThemeCss } from "@/lib/theme";
import { Providers } from "./providers";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Dancing Script 700 chosen over Pinyon Script: heavier stroke weight is legible
// at header size (~20px), whereas Pinyon Script is too thin for display use.
const dancing = Dancing_Script({
  variable: "--font-pinyon",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
    title: {
      default: settings.brand.name,
      template: `%s — ${settings.brand.name}`,
    },
    description: `${settings.brand.tagline} — ${settings.brand.name}`,
    icons: {
      icon: "/favicon.svg",
      shortcut: "/favicon.svg",
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  const themeCss = buildThemeCss(settings.theme);

  return (
    <html
      lang="en"
      className={`${playfair.variable} ${inter.variable} ${dancing.variable} h-full`}
      suppressHydrationWarning
    >
      {/*
       * Server-rendered theme override: only validated #RRGGBB hex values reach
       * this string (see buildThemeCss). Rendered before <body> so there is no
       * colour flash. Omitted entirely when the fallback palette is identical to
       * globals.css (empty string from buildThemeCss).
       */}
      {themeCss && <style id="hoa-theme">{themeCss}</style>}
      <body
        className="bg-background text-foreground flex min-h-full flex-col antialiased"
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
