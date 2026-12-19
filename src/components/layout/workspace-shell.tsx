"use client";

import React, { useState } from "react";
import { InstallApp } from "@/components/shared/sw-registrar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Droplets,
  Pill,
  Activity,
  Users,
  HeartHandshake,
  Bell,
  BarChart3,
  Watch,
  ShieldCheck,
  Settings,
  Wifi,
  WifiOff,
  Accessibility,
  Sun,
  Moon,
  ChevronDown,
  Menu,
  X,
  Info,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/lib/store";
import { getAgePolicy } from "@/lib/age-adaptive";
import type { LanguageCode } from "@/lib/types";
import { cn } from "@/lib/utils";

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    activeProfile,
    t,
    isOnline,
    supabaseReady,
    setActiveProfile,
    setLanguage,
    updateAccessibility,
  } = useApp();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [a11yMenuOpen, setA11yMenuOpen] = useState(false);
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);

  const policy = getAgePolicy(activeProfile.ageGroup);

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/water", label: t.nav.water, icon: Droplets },
    { href: "/medicines", label: t.nav.medicines, icon: Pill },
    { href: "/activity", label: t.nav.activity, icon: Activity },
    { href: "/family", label: t.nav.family, icon: Users },
    { href: "/caregivers", label: t.nav.caregivers, icon: HeartHandshake },
    { href: "/reminders", label: t.nav.reminders, icon: Bell },
    { href: "/analytics", label: t.nav.analytics, icon: BarChart3 },
    { href: "/wearables", label: t.nav.wearables, icon: Watch },
    { href: "/privacy", label: t.nav.privacy, icon: ShieldCheck },
    { href: "/settings", label: t.nav.settings, icon: Settings },
  ];

  const primaryBottomTabs = navItems.slice(0, 4);

  return (
    <div className="workspace min-h-screen flex bg-[var(--aq-bg)] text-[var(--aq-fg)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[var(--aq-border)] bg-[var(--aq-surface)] z-30 no-print">
        <div className="h-16 px-5 flex items-center border-b border-[var(--aq-border)] shrink-0">
          <Link href="/">
            <BrandLogo size="sm" showTagline />
          </Link>
        </div>

        {/* Active profile card */}
        <div className="p-3 border-b border-[var(--aq-border)] relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--aq-surface-muted)] hover:brightness-95 transition cursor-pointer text-left"
            aria-expanded={profileMenuOpen}
            title="Switch family profile"
          >
            <span
              className="h-10 w-10 rounded-xl text-white font-bold text-sm flex items-center justify-center shrink-0"
              aria-hidden="true" style={{ backgroundColor: `color-mix(in srgb, ${activeProfile.avatarColor} 75%, #06294a)` }}
            >
              {activeProfile.avatarInitials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[var(--aq-navy)] truncate">
                {activeProfile.fullName}
              </p>
              <p className="text-xs text-[var(--aq-muted)] truncate">{policy.label}</p>
            </div>
            <ChevronDown className="h-4 w-4 text-[var(--aq-muted)] shrink-0" />
          </button>

          {profileMenuOpen && (
            <div className="absolute left-3 right-3 top-[calc(100%-4px)] z-50 aq-card-elevated rounded-2xl p-2 space-y-1">
              {state.profiles.map((p) => {
                const selected = p.id === activeProfile.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setActiveProfile(p.id);
                      setProfileMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-2.5 p-2 rounded-xl text-left text-sm transition cursor-pointer",
                      selected
                        ? "bg-cyan-50 text-[#0891b2] font-semibold dark:bg-cyan-950/60"
                        : "hover:bg-[var(--aq-surface-muted)]"
                    )}
                  >
                    <span
                      className="h-8 w-8 rounded-lg text-white text-xs font-bold flex items-center justify-center shrink-0"
                      aria-hidden="true" style={{ backgroundColor: `color-mix(in srgb, ${p.avatarColor} 75%, #06294a)` }}
                    >
                      {p.avatarInitials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[var(--aq-navy)]">{p.fullName}</p>
                      <p className="text-[11px] text-[var(--aq-muted)]">
                        {p.ageYears} yrs · {getAgePolicy(p.ageGroup).group}
                      </p>
                    </div>
                  </button>
                );
              })}
              <Link
                href="/family"
                onClick={() => setProfileMenuOpen(false)}
                className="block text-center text-xs font-semibold text-[#0891b2] py-2 border-t border-[var(--aq-border)] mt-1 hover:underline"
              >
                Manage family profiles →
              </Link>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                aria-current={active ? "page" : undefined}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all",
                  active
                    ? "bg-[#0891b2] text-white shadow-sm dark:bg-[#22d3ee] dark:text-[#06202e] font-semibold"
                    : "text-[var(--aq-muted)] hover:bg-[var(--aq-surface-muted)] hover:text-[var(--aq-navy)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
          <InstallApp />
        </nav>

        <div className="p-3 border-t border-[var(--aq-border)] text-[11px] text-[var(--aq-muted)] space-y-1">
          <div className="flex items-center justify-between">
            <Badge variant={supabaseReady ? "teal" : "amber"}>
              {supabaseReady ? "Signed in" : t.common.demoBadge}
            </Badge>
            <Link href="/settings" className="text-[var(--aq-primary)] font-semibold hover:underline">
              Account
            </Link>
          </div>
          <p className="leading-snug pt-1">
            Wellness organizer only — not medical advice.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-16 border-b border-[var(--aq-border)] bg-[var(--aq-surface)]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="lg:hidden shrink-0 compact-brand" aria-label="AQUENTYRA home">
              <BrandLogo size="sm" />
            </Link>

            {/* Mobile compact profile selector */}
            <label className="lg:hidden sr-only" htmlFor="mobile-profile-select">
              Switch profile
            </label>
            <select
              id="mobile-profile-select"
              value={activeProfile.id}
              onChange={(e) => setActiveProfile(e.target.value)}
              className="lg:hidden h-9 rounded-xl border border-[var(--aq-border)] bg-[var(--aq-surface-muted)] px-2.5 text-xs font-semibold text-[var(--aq-navy)] max-w-[130px] truncate"
            >
              {state.profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName.split(" ")[0]}
                </option>
              ))}
            </select>

            <div className="hidden lg:flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
                  isOnline
                    ? "bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                    : "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200"
                )}
              >
                {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                {isOnline ? t.common.online : t.common.offline}
              </span>
              {state.pendingOfflineCount > 0 && (
                <Badge variant="amber">{state.pendingOfflineCount} pending sync</Badge>
              )}
              {activeProfile.guardianManaged && (
                <Badge variant="teal">Guardian-managed profile</Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            {/* Language switcher */}
            <label htmlFor="aq-lang-select" className="sr-only">
              Select language
            </label>
            <select
              id="aq-lang-select"
              value={state.language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="h-9 rounded-xl border border-[var(--aq-border)] bg-[var(--aq-surface)] px-2.5 text-xs font-semibold text-[var(--aq-navy)] cursor-pointer"
            >
              <option value="en">EN</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिन्दी</option>
            </select>

            {/* Dark mode quick button */}
            <button
              type="button"
              onClick={() => updateAccessibility({ darkMode: !state.accessibility.darkMode })}
              aria-label={state.accessibility.darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="h-9 w-9 rounded-xl border border-[var(--aq-border)] bg-[var(--aq-surface)] flex items-center justify-center text-[var(--aq-navy)] hover:bg-[var(--aq-surface-muted)] cursor-pointer"
            >
              {state.accessibility.darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Accessibility quick menu */}
            <button
              type="button"
              onClick={() => setA11yMenuOpen((v) => !v)}
              aria-label="Accessibility display options"
              aria-expanded={a11yMenuOpen}
              className="h-9 w-9 rounded-xl border border-[var(--aq-border)] bg-[var(--aq-surface)] flex items-center justify-center text-[var(--aq-navy)] hover:bg-[var(--aq-surface-muted)] cursor-pointer"
            >
              <Accessibility className="h-4 w-4" />
            </button>

            {a11yMenuOpen && (
              <div className="absolute right-0 top-11 z-50 w-64 aq-card-elevated rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[var(--aq-navy)]">Display &amp; Comfort</p>
                  <button
                    type="button"
                    onClick={() => setA11yMenuOpen(false)}
                    aria-label="Close accessibility menu"
                    className="p-1 text-[var(--aq-muted)] hover:text-[var(--aq-navy)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {[
                  { key: "largeText", label: "Large text" },
                  { key: "highContrast", label: "High contrast" },
                  { key: "reducedMotion", label: "Reduce motion" },
                  { key: "voiceReminders", label: "Voice reminders" },
                ].map((opt) => {
                  const checked = state.accessibility[opt.key as keyof typeof state.accessibility] as boolean;
                  return (
                    <label
                      key={opt.key}
                      className="flex items-center justify-between text-sm cursor-pointer"
                    >
                      <span>{opt.label}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          updateAccessibility({ [opt.key]: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#0891b2]"
                      />
                    </label>
                  );
                })}
                <label className="flex items-center justify-between text-sm cursor-pointer pt-1 border-t border-[var(--aq-border)]">
                  <span>Simplified mode</span>
                  <input
                    type="checkbox"
                    checked={state.accessibility.uiMode === "simplified"}
                    onChange={(e) =>
                      updateAccessibility({
                        uiMode: e.target.checked ? "simplified" : "standard",
                      })
                    }
                    className="h-4 w-4 accent-[#0891b2]"
                  />
                </label>
              </div>
            )}
          </div>
        </header>

        {/* Honest Demo Mode notice */}
        {!supabaseReady && (
          <div className="bg-cyan-50/90 dark:bg-cyan-950/40 border-b border-cyan-200/80 dark:border-cyan-900 px-4 sm:px-6 py-2 flex items-center justify-between gap-3 text-xs text-cyan-950 dark:text-cyan-100 no-print">
            <div className="flex items-center gap-2 min-w-0">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#0891b2]" />
              <span className="truncate">
                <strong>Preview mode.</strong> Use sample data only. Changes stay on this device.
              </span>
            </div>
            <Link
              href="/settings"
              className="font-semibold text-[#0891b2] dark:text-cyan-300 hover:underline shrink-0"
            >
              Settings
            </Link>
          </div>
        )}

        {/* Main View */}
        <main
          id="main-content" data-route={pathname}
          className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto"
        >
          <React.Fragment key={activeProfile.id}>{children}</React.Fragment>
        </main>

        <footer className="hidden lg:block px-8 py-4 border-t border-[var(--aq-border)] text-xs text-[var(--aq-muted)] max-w-6xl w-full mx-auto no-print">
          {t.common.medicalDisclaimer}
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--aq-border)] bg-[var(--aq-surface)]/95 backdrop-blur-md grid grid-cols-5 h-16 px-1 no-print"
      >
        {primaryBottomTabs.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              aria-current={active ? "page" : undefined}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold rounded-xl my-1 transition-colors",
                active
                  ? "text-[#0891b2] dark:text-cyan-300 bg-cyan-50/70 dark:bg-cyan-950/50"
                  : "text-[var(--aq-muted)]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={moreDrawerOpen}
          aria-haspopup="dialog"
          data-active={navItems.slice(4).some(item => pathname === item.href)}
          onClick={() => setMoreDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[var(--aq-muted)] rounded-xl my-1 cursor-pointer"
        >
          <Menu className="h-5 w-5" />
          <span>{t.nav.more}</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {moreDrawerOpen && (
        <dialog ref={element => { if (element && !element.open) element.showModal(); }}
          aria-label="More in AQUENTYRA" onClose={() => setMoreDrawerOpen(false)}
          className="aq-drawer"
          onClick={() => setMoreDrawerOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-[var(--aq-surface)] border-t border-[var(--aq-border)] p-5 space-y-4 max-h-[82vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="font-display text-lg font-bold text-[var(--aq-navy)]">
                More in AQUENTYRA
              </p>
              <button
                type="button"
                onClick={() => setMoreDrawerOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-xl hover:bg-[var(--aq-surface-muted)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {navItems.slice(4).map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreDrawerOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 p-3.5 rounded-2xl border text-sm font-semibold",
                      active
                        ? "bg-[#0891b2] text-white border-[#0891b2]"
                        : "border-[var(--aq-border)] bg-[var(--aq-surface-muted)] text-[var(--aq-navy)]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <InstallApp />
            <p className="text-[11px] text-[var(--aq-muted)] leading-snug pt-2 border-t border-[var(--aq-border)]">
              {t.common.medicalDisclaimer}
            </p>
          </div>
        </dialog>
      )}
    </div>
  );
}
