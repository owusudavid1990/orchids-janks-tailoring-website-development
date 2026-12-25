/**
 * Dark / light preference for the JANKS admin CRM only.
 * The public storefront never reads or writes this key.
 */

export const ADMIN_THEME_KEY = "janks-admin-theme";
export const ADMIN_THEME_ATTR = "data-janks-admin-theme";
export const ADMIN_THEME_EVENT = "janks-admin-theme";

export type AdminTheme = "dark" | "light";

export function isAdminPath(pathname: string | null | undefined): boolean {
  return typeof pathname === "string" && (pathname === "/admin" || pathname.startsWith("/admin/"));
}

/** Anything other than an explicit "light" stays on the existing dark CRM. */
export function normalizeAdminTheme(value: unknown): AdminTheme {
  return value === "light" ? "light" : "dark";
}

export function readAdminTheme(storage?: Pick<Storage, "getItem"> | null): AdminTheme {
  try {
    return normalizeAdminTheme(storage?.getItem(ADMIN_THEME_KEY));
  } catch {
    return "dark";
  }
}

export function writeAdminTheme(theme: AdminTheme, storage?: Pick<Storage, "setItem"> | null): AdminTheme {
  const next = normalizeAdminTheme(theme);
  try {
    storage?.setItem(ADMIN_THEME_KEY, next);
  } catch {
    // Private mode can refuse storage. The in-memory choice still applies.
  }
  return next;
}

export function applyAdminTheme(theme: AdminTheme, root?: HTMLElement | null): AdminTheme {
  const next = normalizeAdminTheme(theme);
  const node = root ?? (typeof document !== "undefined" ? document.documentElement : null);
  node?.setAttribute(ADMIN_THEME_ATTR, next);
  return next;
}

export function clearAdminTheme(root?: HTMLElement | null): void {
  const node = root ?? (typeof document !== "undefined" ? document.documentElement : null);
  node?.removeAttribute(ADMIN_THEME_ATTR);
}

export function toggleAdminTheme(theme: AdminTheme): AdminTheme {
  return theme === "light" ? "dark" : "light";
}

/**
 * Runs before first paint on /admin so a stored light preference does not
 * flash the dark CRM. Public routes leave the document untouched.
 */
export const ADMIN_THEME_BOOTSTRAP = `(function(){try{var p=location.pathname;if(p!=="/admin"&&p.indexOf("/admin/")!==0)return;var t=localStorage.getItem("${ADMIN_THEME_KEY}");document.documentElement.setAttribute("${ADMIN_THEME_ATTR}",t==="light"?"light":"dark");}catch(e){document.documentElement.setAttribute("${ADMIN_THEME_ATTR}","dark");}})();`;
