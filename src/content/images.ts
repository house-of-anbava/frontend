export interface ImageMeta {
  src: string;
  alt: string;
  width: number;
  height: number;
  objectPosition: string;
}

export const contentImages: Record<string, ImageMeta> = {
  "wedding-hero": {
    src: "/images/placeholders/wedding-hero.jpg",
    alt: "Wedding",
    width: 4000,
    height: 6000,
    objectPosition: "50% 30%",
  },
  "bridal-portrait-1": {
    src: "/images/placeholders/bridal-portrait1.jpg",
    alt: "Wedding",
    width: 2624,
    height: 3936,
    objectPosition: "center top",
  },
  "bridal-portrait-2": {
    src: "/images/placeholders/bridal-portrait2.jpg",
    alt: "Wedding",
    width: 5304,
    height: 7952,
    objectPosition: "center top",
  },
  "bridal-portrait-3": {
    src: "/images/placeholders/bridal-portrait3.jpg",
    alt: "Wedding",
    width: 6720,
    height: 3780,
    objectPosition: "30% center",
  },
  "wedding-film": {
    src: "/images/placeholders/wedding-film.jpg",
    alt: "Wedding",
    width: 4672,
    height: 7008,
    objectPosition: "center 20%",
  },
  "wedding-film-2": {
    src: "/images/placeholders/wedding-film2.jpg",
    alt: "Wedding",
    width: 6720,
    height: 4480,
    objectPosition: "center center",
  },
  "commercial-photography": {
    src: "/images/placeholders/commercial-photography.jpg",
    alt: "Commercial",
    width: 3629,
    height: 4380,
    objectPosition: "center center",
  },
  // Product Photography: reuse commercial-photography with top-focused crop
  "product-photography": {
    src: "/images/placeholders/commercial-photography.jpg",
    alt: "Product",
    width: 3629,
    height: 4380,
    objectPosition: "center 25%",
  },
  // Model Photography: reuse bridal-portrait3 (landscape) — swap for dedicated file here
  "model-photography": {
    src: "/images/placeholders/bridal-portrait3.jpg",
    alt: "Model",
    width: 6720,
    height: 3780,
    objectPosition: "35% center",
  },
  "interview-studio": {
    src: "/images/placeholders/interview-studio.jpg",
    alt: "Studio",
    width: 6000,
    height: 4000,
    objectPosition: "center center",
  },
  "interview-studio-1": {
    src: "/images/placeholders/interview-studio1.jpg",
    alt: "Studio",
    width: 4000,
    height: 6000,
    objectPosition: "center top",
  },
  "studio-rental": {
    src: "/images/placeholders/studio-rental.jpg",
    alt: "Studio",
    width: 4000,
    height: 6000,
    objectPosition: "center center",
  },
};
