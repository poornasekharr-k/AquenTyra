"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { BrandLogo } from "./brand-logo";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const InstallContext = createContext<(() => void) | null>(null);

export function InstallApp() {
  const open = useContext(InstallContext);
  return open ? (
    <button type="button" onClick={open} className="aq-install no-print">
      <Download size={18} aria-hidden="true" /> Install App
    </button>
  ) : null;
}

const instructions = {
  apple: ["Open this page in Safari on your iPhone or iPad.", "Tap Share, then Add to Home Screen. Scroll down if needed.", "Turn on Open as Web App if shown, then tap Add."],
  android: ["Open this page in Chrome on your Android phone or tablet.", "Tap the three-dot menu and choose Add to Home screen or Install app.", "Choose Install if offered, then confirm."],
  desktop: ["In Chrome or Edge, choose the install icon in the address bar or Install AQUENTYRA in the browser menu.", "In Safari on Mac, choose File, then Add to Dock.", "If installation is unavailable, bookmark this page or try another supported browser."],
};

export function ServiceWorkerRegistrar({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<keyof typeof instructions>("desktop");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => setMessage("Offline support is unavailable in this browser session."));
    }
    const mode = matchMedia("(display-mode: standalone)");
    function complete() {
      setInstalled(true);
      setPrompt(null);
      dialog.current?.close();
    }
    function available(event: Event) {
      event.preventDefault();
      setPrompt(event as InstallEvent);
      setInstalled(false);
    }
    function checkMode() {
      if (mode.matches || (navigator as Navigator & { standalone?: boolean }).standalone) complete();
    }
    checkMode();
    mode.addEventListener("change", checkMode);
    window.addEventListener("beforeinstallprompt", available);
    window.addEventListener("appinstalled", complete);
    return () => {
      mode.removeEventListener("change", checkMode);
      window.removeEventListener("beforeinstallprompt", available);
      window.removeEventListener("appinstalled", complete);
    };
  }, []);

  function open() {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setPlatform(apple ? "apple" : /Android/.test(navigator.userAgent) ? "android" : "desktop");
    if (!window.isSecureContext) setMessage("Use a secure HTTPS connection to install the app.");
    dialog.current?.showModal();
  }

  async function install() {
    if (!prompt) return;
    setPrompt(null);
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") dialog.current?.close();
      else setMessage("Installation cancelled. You can still install from the browser menu.");
    } catch {
      setMessage("Use the browser menu to install instead.");
    }
  }

  return (
    <InstallContext.Provider value={installed ? null : open}>
      {children}
      <dialog className="aq-install-dialog aq-card" ref={dialog} aria-labelledby="install-title">
        <div className="flex items-center justify-between">
          <BrandLogo size="sm" />
          <button type="button" aria-label="Close installation instructions"
            onClick={() => dialog.current?.close()} className="grid size-11 place-items-center"><X /></button>
        </div>
        <h2 id="install-title" className="font-display font-bold text-2xl mt-4">Install AQUENTYRA</h2>
        <p className="my-3">{process.env.NEXT_PUBLIC_SAMPLE_ONLY === "true" ? "Open the synthetic demo from your home screen." : "Open your wellness dashboard from your home screen or desktop."}</p>
        {prompt && <button className="aq-install" type="button" onClick={install}><Download size={18}/> Install now</button>}
        <p role="status">{message}</p>
        <div className="flex flex-wrap gap-1 my-3">
          {(["apple","android","desktop"] as const).map(key => (
            <button key={key} type="button" className="rounded-xl px-3 min-h-11 font-semibold text-sm"
              aria-pressed={platform === key} onClick={() => setPlatform(key)}>
              {{apple:"iPhone / iPad",android:"Android",desktop:"Desktop"}[key]}
            </button>
          ))}
        </div>
        <ol className="list-decimal pl-5 space-y-2">
          {instructions[platform].map(text => <li key={text}>{text}</li>)}
        </ol>
        <p className="mt-5 text-sm text-[var(--aq-muted)]">{process.env.NEXT_PUBLIC_SAMPLE_ONLY === "true" ? "Sample entries reset on refresh. No alerts are sent." : "Records require internet. Keep the app open for reminders. Background alerts can be delayed or missed."}</p>
      </dialog>
    </InstallContext.Provider>
  );
}
