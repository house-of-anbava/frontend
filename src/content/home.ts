export const heroContent = {
  // DRAFT
  headline: "Every moment,\na masterpiece.",
  // DRAFT
  subheadline: "Crafting timeless visual stories for weddings, brands and studios.",
  cta: "Explore Our Work",
  ctaHref: "#services",
} as const;

export interface SubService {
  title: string;
  imageKey: string;
}

export interface ServiceChapter {
  number: string;
  id: string;
  title: string;
  // DRAFT
  description: string;
  subServices: SubService[];
}

export const serviceChapters: ServiceChapter[] = [
  {
    number: "01",
    id: "weddings",
    title: "Weddings",
    // DRAFT
    description:
      "We document the unscripted moments — the laughter, the tears, the quiet glances — that make your wedding uniquely yours.",
    subServices: [
      { title: "Wedding Photography", imageKey: "bridal-portrait-1" },
      { title: "Wedding Films", imageKey: "wedding-film" },
    ],
  },
  {
    number: "02",
    id: "commercial",
    title: "Commercial",
    // DRAFT
    description:
      "Precision-crafted imagery that communicates your brand's story with clarity and confidence.",
    subServices: [
      { title: "Commercial Photography", imageKey: "commercial-photography" },
      { title: "Product Photography", imageKey: "product-photography" },
      { title: "Model Photography", imageKey: "model-photography" },
    ],
  },
  {
    number: "03",
    id: "studio",
    title: "Studio",
    // DRAFT
    description:
      "Professional-grade studio spaces designed for creators, podcasters and interviewers.",
    subServices: [
      { title: "Interviews & Podcast", imageKey: "interview-studio-1" },
      { title: "Studio Rentals", imageKey: "studio-rental" },
    ],
  },
];
