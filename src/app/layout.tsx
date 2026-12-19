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
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AQUENTYRA",
  },
};

export const viewport: Viewport = {
  themeColor: "#0891b2",
  width: "device-width",
  initialScale: 1,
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
          <ServiceWorkerRegistrar />
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
