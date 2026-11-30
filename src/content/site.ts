/**
 * Fallback site settings — used when the backend is unreachable or returns
 * an invalid response. The theme values here mirror globals.css so the page
 * renders correctly with no API at all.
 */
export const fallbackSiteSettings = {
  brand: {
    name: "House of ANBAVA",
    tagline: "Wedding, commercial and studio photography and film.",
  },
  contact: {
    phone: "+91 7306729781",
    whatsapp: "917306729781",
    email: "hemanthkumar2946@gmail.com",
    instagram: "hemanthkumar2946",
    address: null as string | null,
    mapUrl: null as string | null,
  },
  social: {
    youtube: null as string | null,
    facebook: null as string | null,
  },
  theme: {
    light: {
      background: "#EEE6D9",
      surface: "#F6F0E6",
      text: "#4E2418",
      muted: "#7A6558",
      border: "#DAD0C6",
      primary: "#8A5530",
      accent: "#98623A",
    },
    dark: {
      background: "#1E120C",
      surface: "#2B1A12",
      text: "#EEE6D9",
      muted: "#A8968A",
      border: "#4A3123",
      primary: "#C58B5C",
      accent: "#C58B5C",
    },
  },
  updated_at: null as string | null,
};
