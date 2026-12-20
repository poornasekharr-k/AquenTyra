import { useSyncExternalStore, type ComponentProps } from "react";

function navigate(path: string, replace = false) {
  if (!/^\/(?!\/)/.test(path)) return;
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin) return;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  window.dispatchEvent(new Event("popstate"));
}

const router = { push: navigate, replace: (path: string) => navigate(path, true) };
export function useRouter() { return router; }

function subscribe(fn: () => void) {
  window.addEventListener("popstate", fn);
  return () => window.removeEventListener("popstate", fn);
}

export function usePathname() {
  return useSyncExternalStore(subscribe, () => location.pathname);
}

export default function Link({ href = "/", onClick, ...rest }: ComponentProps<"a">) {
  return <a {...rest} href={href} onClick={e => {
    onClick?.(e);
    if (e.defaultPrevented || !href.startsWith("/")) return;
    e.preventDefault();
    navigate(href === "/" ? "/dashboard" : href);
  }} />;
}
