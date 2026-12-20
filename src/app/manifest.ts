import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AQUENTYRA — Every Drop Counts.",
    short_name: "AQUENTYRA",
    description:
      "Small Habits. Healthier Lives. Track water, activity and personal reminders.",
    id: "/dashboard",
    scope: "/",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f6fbfd",
    theme_color: "#0891b2",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
