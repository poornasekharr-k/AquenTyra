import { createRoot } from "react-dom/client";
import { useEffect, type ComponentType } from "react";
import { App } from "@capacitor/app";
import { createClient } from "@/lib/supabase/client";
import { AppProvider } from "@/lib/store";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { usePathname } from "./navigation";
import Dashboard from "@/app/(workspace)/dashboard/page";
import Water from "@/app/(workspace)/water/page";
import Activity from "@/app/(workspace)/activity/page";
import Medicines from "@/app/(workspace)/medicines/page";
import Profile from "@/app/(workspace)/settings/page";
import Reminders from "@/app/(workspace)/reminders/page";
import Analytics from "@/app/(workspace)/analytics/page";
import Caregivers from "@/app/(workspace)/caregivers/page";
import Family from "@/app/(workspace)/family/page";
import Privacy from "@/app/(workspace)/privacy/page";
import Wearables from "@/app/(workspace)/wearables/page";
import Login from "@/app/auth/login/page";
import Register from "@/app/auth/register/page";
import Forgot from "@/app/auth/forgot-password/page";
import Reset from "@/app/auth/reset-password/page";
import Onboarding from "@/app/onboarding/page";

const routes: Record<string, ComponentType> = {
  "/dashboard": Dashboard, "/water": Water, "/activity": Activity,
  "/medicines": Medicines, "/settings": Profile, "/reminders": Reminders,
  "/analytics": Analytics, "/caregivers": Caregivers, "/family": Family,
  "/privacy": Privacy, "/wearables": Wearables, "/onboarding": Onboarding,
  "/auth/login": Login, "/auth/register": Register,
  "/auth/forgot-password": Forgot, "/auth/reset-password": Reset,
};

function Screen() {
  const path = usePathname();
  const Page = routes[path] ?? Dashboard;
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  if (path.startsWith("/auth/") || path === "/onboarding") return <Page />;
  return <WorkspaceShell><Page /></WorkspaceShell>;
}

const db = createClient();
let exchanging = false;
async function handleLink(raw: string) {
  const url = new URL(raw);
  if (url.protocol !== "app.aquentyra.wellness:" || url.host !== "auth" ||
      !["/onboarding", "/reset-password"].includes(url.pathname) || exchanging) return;
  const code = url.searchParams.get("code");
  exchanging = true;
  try {
    if (!code) throw new Error();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) throw error;
    location.replace(url.pathname === "/onboarding" ? "/onboarding" : "/auth/reset-password");
  } catch {
    exchanging = false;
    location.replace(url.pathname === "/onboarding" ? "/auth/login" : "/auth/forgot-password?error=invalid_link");
  }
}

async function start() {
  // Only the native entry point handles app links. Never load remote HTML in the bridge.
  await App.addListener("appUrlOpen", ({ url }) => void handleLink(url));
  const launch = await App.getLaunchUrl();
  if (launch?.url && location.pathname === "/") await handleLink(launch.url);
  if (exchanging) return;
  const { data: { session } } = await db.auth.getSession();
  if (!routes[location.pathname] || (!session && !location.pathname.startsWith("/auth/"))) {
    history.replaceState(null, "", session ? "/dashboard" : "/auth/login");
  }
  createRoot(document.getElementById("root")!).render(<AppProvider><Screen /></AppProvider>);
}

void start().catch(() => {
  document.getElementById("root")!.textContent = "Unable to start AQUENTYRA. Please reopen the app.";
});
