import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AQUENTYRA — Your Personal Wellness Companion",
    short_name: "AQUENTYRA",
    description:
      "Small Habits. Healthier Days. Personal and family wellness companion for hydration, medicine routines, activity, and reminders.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f6fbfd",
    theme_color: "#0891b2",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
