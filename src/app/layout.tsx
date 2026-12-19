import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./wellness.css";
import { AppProvider } from "@/lib/store";
import { ServiceWorkerRegistrar } from "@/components/shared/sw-registrar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AQUENTYRA — Your Personal Wellness Companion",
    template: "%s | AQUENTYRA",
  },
  description:
    "Small Habits. Healthier Days. An all-in-one personal and family wellness companion for hydration, medicine schedules, physical activity, and calm daily routines across every age group.",
  applicationName: "AQUENTYRA",
  icons: { apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }] },
  appleWebApp: {
    startupImage: [
      [390,844,3], [393,852,3], [430,932,3], [375,812,3], [375,667,2],
      [414,896,2], [768,1024,2], [820,1180,2], [834,1194,2], [1024,1366,2],
    ].map(([width,height,scale]) => ({
      url: "/icons/start-" + width * scale + ".png",
      media: "(device-width: " + width + "px) and (device-height: " + height +
        "px) and (-webkit-device-pixel-ratio: " + scale + ") and (orientation: portrait)",
    })),
    capable: true,
    statusBarStyle: "default",
    title: "AQUENTYRA",
  },
};

export const viewport: Viewport = {
  themeColor: "#0891b2",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakartaSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <a href="#main-content" className="aq-skip-link">
          Skip to main content
        </a>
        <AppProvider>
          <ServiceWorkerRegistrar>{children}</ServiceWorkerRegistrar>
        </AppProvider>
      </body>
    </html>
  );
}
