"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { contentImages } from "@/content/images";
import type { ServiceChapter as ServiceChapterType } from "@/content/home";

interface ServiceChapterProps {
  chapter: ServiceChapterType;
  isLast?: boolean;
}

export function ServiceChapter({ chapter, isLast = false }: ServiceChapterProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedMobile, setExpandedMobile] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(t);
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const activeImage = contentImages[chapter.subServices[activeIndex]?.imageKey];

  return (
    <section
      id={chapter.id}
      ref={sectionRef}
      className={cn(
        "border-border border-t transition-all duration-700 ease-out",
        !isLast && "border-b",
        visible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0",
      )}
      aria-label={`${chapter.number} — ${chapter.title}`}
    >
      <div className="container mx-auto px-4 py-16 md:px-6 md:py-24">
        <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2 md:gap-16">
          {/* Left: text */}
          <div>
            {/* Chapter number */}
            <span
              aria-hidden="true"
              className="text-decorative/40 font-serif text-[4rem] leading-none font-black select-none md:text-[6rem]"
            >
              {chapter.number}
            </span>

            {/* Title */}
            <h2 className="text-h1 text-foreground -mt-2 font-serif font-bold md:-mt-4">
              {chapter.title}
            </h2>

            {/* Description */}
            <p className="text-muted-foreground text-body mt-4 max-w-md leading-relaxed">
              {chapter.description}
            </p>

            {/* Sub-services */}
            <ul className="mt-10 space-y-0" role="list">
              {chapter.subServices.map((sub, i) => (
                <li
                  key={sub.title}
                  className="border-border/60 last:border-border/60 border-t last:border-b"
                >
                  {/* Desktop: hover to reveal image */}
                  <button
                    type="button"
                    className={cn(
                      "group flex w-full items-center justify-between py-4 text-left",
                      "transition-colors duration-200",
                      activeIndex === i ? "text-primary" : "text-foreground hover:text-primary",
                      "focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
                    )}
                    onMouseEnter={() => setActiveIndex(i)}
                    onFocus={() => setActiveIndex(i)}
                    onClick={() => setExpandedMobile(expandedMobile === i ? null : i)}
                    aria-expanded={expandedMobile === i}
                  >
                    <span className="text-h3 font-serif font-semibold tracking-wide">
                      {sub.title}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "text-label font-medium transition-transform duration-200",
                        activeIndex === i && "translate-x-1",
                      )}
                    >
                      →
                    </span>
                  </button>

                  {/* Mobile expand: image below the item */}
                  {expandedMobile === i && contentImages[sub.imageKey] && (
                    <div className="mb-4 overflow-hidden rounded-sm md:hidden">
                      <div className="relative h-48 w-full">
                        <Image
                          src={contentImages[sub.imageKey].src}
                          alt={contentImages[sub.imageKey].alt}
                          fill
                          className="object-cover"
                          style={{
                            objectPosition: contentImages[sub.imageKey].objectPosition,
                          }}
                          sizes="(max-width: 768px) 100vw"
                        />
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Right: image preview — desktop only */}
          <div className="bg-muted relative hidden aspect-[3/4] overflow-hidden rounded-sm md:block">
            {activeImage && (
              <Image
                key={activeIndex}
                src={activeImage.src}
                alt={activeImage.alt}
                fill
                className="object-cover transition-opacity duration-500"
                style={{ objectPosition: activeImage.objectPosition }}
                sizes="(min-width: 768px) 50vw"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
