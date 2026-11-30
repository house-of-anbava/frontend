import type { Metadata } from "next";
import Image from "next/image";
import { getSiteSettings } from "@/services/site-settings";
import { heroContent, serviceChapters } from "@/content/home";
import { ServiceChapter } from "./_components/ServiceChapter";
import { InstagramIcon, WhatsAppIcon, EmailIcon } from "@/ui/brand/icons";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: settings.brand.name,
    description: `${settings.brand.tagline} — ${settings.brand.name}`,
  };
}

export default async function HomePage() {
  const settings = await getSiteSettings();

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section
        aria-label="Hero"
        className="relative flex min-h-[calc(100svh-4rem)] items-end overflow-hidden pb-16 md:pb-24"
      >
        {/* Giant decorative HOA letters behind the image */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center select-none"
        >
          <span className="text-decorative/25 dark:text-decorative/15 font-serif text-[32vw] leading-none font-black tracking-[0.1em]">
            HOA
          </span>
        </div>

        {/* Hero image */}
        <div className="absolute inset-0 z-10">
          <Image
            src="/images/placeholders/wedding-hero.jpg"
            alt="Wedding"
            fill
            priority
            className="object-cover"
            style={{ objectPosition: "50% 30%" }}
            sizes="100vw"
          />
          {/* Soft gradient: strong at bottom for text legibility, fades out top */}
          <div
            aria-hidden="true"
            className="from-background/95 via-background/35 absolute inset-0 bg-gradient-to-t to-transparent"
          />
          {/* Subtle vignette on sides */}
          <div
            aria-hidden="true"
            className="from-background/30 absolute inset-0 bg-gradient-to-r via-transparent to-transparent"
          />
        </div>

        {/* Hero text content */}
        <div className="relative z-20 container mx-auto px-4 md:px-6">
          <div style={{ animation: "slideUp 0.8s 0.2s ease-out both" }}>
            <h1
              className="text-foreground font-serif leading-[1.1] font-bold whitespace-pre-line"
              style={{ fontSize: "clamp(2.5rem, 7vw, 5rem)" }}
            >
              {heroContent.headline.split("\n")[0]}
              <br />
              <span className="text-primary">{heroContent.headline.split("\n")[1]}</span>
            </h1>
            <p className="text-muted-foreground text-body mt-4 max-w-md leading-relaxed">
              {heroContent.subheadline}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href={heroContent.ctaHref}
                className="bg-primary text-label text-primary-foreground hover:bg-accent focus-visible:ring-ring inline-flex items-center rounded-md px-6 py-3 font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                {heroContent.cta}
              </a>
              {settings.contact.whatsapp && (
                <a
                  href={`https://wa.me/${settings.contact.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Contact via WhatsApp"
                  className="border-border bg-background/60 text-label text-foreground hover:bg-background focus-visible:ring-ring inline-flex items-center gap-2 rounded-md border px-6 py-3 font-medium backdrop-blur-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <WhatsAppIcon size={18} />
                  WhatsApp Us
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────────── */}
      <div id="services" aria-label="Our Services">
        {serviceChapters.map((chapter, i) => (
          <ServiceChapter
            key={chapter.id}
            chapter={chapter}
            isLast={i === serviceChapters.length - 1}
          />
        ))}
      </div>

      {/* ── Portfolio placeholder ─────────────────────────────────── */}
      <section
        id="portfolio"
        aria-label="Portfolio"
        className="border-border border-t py-24 text-center"
      >
        <div className="container mx-auto px-4 md:px-6">
          <h2 className="text-h2 text-foreground font-serif font-bold">Portfolio</h2>
          <p className="text-muted-foreground text-body mt-4">Coming soon.</p>
        </div>
      </section>

      {/* ── About placeholder ────────────────────────────────────── */}
      <section id="about" aria-label="About" className="border-border bg-surface border-t py-24">
        <div className="container mx-auto px-4 text-center md:px-6">
          <h2 className="text-h2 text-foreground font-serif font-bold">About Us</h2>
          {/* DRAFT */}
          <p className="text-muted-foreground text-body mx-auto mt-4 max-w-xl">
            {settings.brand.tagline}
          </p>
        </div>
      </section>

      {/* ── Contact ──────────────────────────────────────────────── */}
      <section id="contact" aria-label="Contact" className="border-border border-t py-24">
        <div className="container mx-auto px-4 text-center md:px-6">
          <h2 className="text-h2 text-foreground font-serif font-bold">Get in Touch</h2>
          <p className="text-muted-foreground text-body mx-auto mt-4 max-w-md">
            Ready to work together? Reach out and let&apos;s create something extraordinary.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {settings.contact.email && (
              <a
                href={`mailto:${settings.contact.email}`}
                className="bg-primary text-label text-primary-foreground hover:bg-accent focus-visible:ring-ring inline-flex items-center gap-2 rounded-md px-6 py-3 font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <EmailIcon size={18} />
                Email Us
              </a>
            )}
            {settings.contact.whatsapp && (
              <a
                href={`https://wa.me/${settings.contact.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contact via WhatsApp"
                className="border-border text-label text-foreground hover:bg-muted focus-visible:ring-ring inline-flex items-center gap-2 rounded-md border px-6 py-3 font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <WhatsAppIcon size={18} />
                WhatsApp
              </a>
            )}
            {settings.contact.instagram && (
              <a
                href={`https://instagram.com/${settings.contact.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Follow on Instagram @${settings.contact.instagram}`}
                className="border-border text-label text-foreground hover:bg-muted focus-visible:ring-ring inline-flex items-center gap-2 rounded-md border px-6 py-3 font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <InstagramIcon size={18} />
                Instagram
              </a>
            )}
          </div>
          {/* Address / map — only when backend provides it */}
          {settings.contact.address && (
            <p className="text-muted-foreground text-body-sm mx-auto mt-6 max-w-xs">
              {settings.contact.mapUrl ? (
                <a
                  href={settings.contact.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground underline transition-colors"
                >
                  {settings.contact.address}
                </a>
              ) : (
                settings.contact.address
              )}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
