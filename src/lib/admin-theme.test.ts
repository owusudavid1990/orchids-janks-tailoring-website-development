import assert from "node:assert/strict";
import { describe, it } from "node:test";
import fs from "node:fs";
import path from "node:path";
import {
  ADMIN_THEME_BOOTSTRAP,
  ADMIN_THEME_KEY,
  applyAdminTheme,
  clearAdminTheme,
  isAdminPath,
  normalizeAdminTheme,
  readAdminTheme,
  toggleAdminTheme,
  writeAdminTheme,
} from "./admin-theme.ts";

function memoryStorage(initial?: Record<string, string>) {
  const data = { ...(initial ?? {}) };
  return {
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key: string, value: string) {
      data[key] = value;
    },
    data,
  };
}

describe("admin theme preference", () => {
  it("defaults to the existing dark CRM and only accepts light as the other choice", () => {
    assert.equal(ADMIN_THEME_KEY, "janks-admin-theme");
    assert.equal(normalizeAdminTheme(undefined), "dark");
    assert.equal(normalizeAdminTheme(null), "dark");
    assert.equal(normalizeAdminTheme("dark"), "dark");
    assert.equal(normalizeAdminTheme("LIGHT"), "dark");
    assert.equal(normalizeAdminTheme("system"), "dark");
    assert.equal(normalizeAdminTheme("light"), "light");
    assert.equal(readAdminTheme(memoryStorage()), "dark");
    assert.equal(readAdminTheme(memoryStorage({ [ADMIN_THEME_KEY]: "nope" })), "dark");
    assert.equal(readAdminTheme(memoryStorage({ [ADMIN_THEME_KEY]: "light" })), "light");
  });

  it("persists the choice and toggles between dark and light", () => {
    const storage = memoryStorage();
    assert.equal(writeAdminTheme("light", storage), "light");
    assert.equal(storage.data[ADMIN_THEME_KEY], "light");
    assert.equal(readAdminTheme(storage), "light");
    assert.equal(toggleAdminTheme("light"), "dark");
    assert.equal(toggleAdminTheme("dark"), "light");
    assert.equal(writeAdminTheme("dark", storage), "dark");
    assert.equal(readAdminTheme(storage), "dark");
  });

  it("stays on /admin and leaves the public storefront alone", () => {
    assert.equal(isAdminPath("/admin"), true);
    assert.equal(isAdminPath("/admin/clients"), true);
    assert.equal(isAdminPath("/admin/clients/example/orders/1/invoice"), true);
    assert.equal(isAdminPath("/"), false);
    assert.equal(isAdminPath("/products"), false);
    assert.equal(isAdminPath("/category"), false);
    assert.equal(isAdminPath("/administrator"), false);
    assert.equal(ADMIN_THEME_BOOTSTRAP.includes('p!=="/admin"'), true);
    assert.equal(ADMIN_THEME_BOOTSTRAP.includes('p.indexOf("/admin/")!==0'), true);
    assert.equal(ADMIN_THEME_BOOTSTRAP.includes(ADMIN_THEME_KEY), true);
  });

  it("applies and clears the document attribute used to avoid a flash", () => {
    const root = {
      attrs: {} as Record<string, string>,
      setAttribute(name: string, value: string) {
        this.attrs[name] = value;
      },
      removeAttribute(name: string) {
        delete this.attrs[name];
      },
    };
    applyAdminTheme("light", root as unknown as HTMLElement);
    assert.equal(root.attrs["data-janks-admin-theme"], "light");
    applyAdminTheme("dark", root as unknown as HTMLElement);
    assert.equal(root.attrs["data-janks-admin-theme"], "dark");
    clearAdminTheme(root as unknown as HTMLElement);
    assert.equal(root.attrs["data-janks-admin-theme"], undefined);
  });

  it("wires the toggle into the admin shell and keeps print paper light", () => {
    const root = process.cwd();
    const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
    const adminLayout = fs.readFileSync(path.join(root, "src/app/admin/layout.tsx"), "utf8");
    const themeUi = fs.readFileSync(path.join(root, "src/components/admin/AdminTheme.tsx"), "utf8");
    const navigation = fs.readFileSync(path.join(root, "src/components/Navigation.tsx"), "utf8");
    const css = fs.readFileSync(path.join(root, "src/app/admin/admin-theme.css"), "utf8");
    const invoice = fs.readFileSync(path.join(root, "src/app/admin/clients/[id]/orders/[orderId]/invoice/page.tsx"), "utf8");

    assert.equal(layout.includes("ADMIN_THEME_BOOTSTRAP"), true);
    assert.equal(adminLayout.includes("AdminThemeProvider"), true);
    assert.equal(themeUi.includes("writeAdminTheme"), true);
    assert.equal(themeUi.includes("AdminThemeToggle"), true);
    assert.equal(themeUi.includes("Switch to light mode"), true);
    assert.equal(navigation.includes("AdminThemeToggle"), true);
    assert.equal(css.includes('data-janks-admin-theme="light"'), true);
    assert.equal(css.includes("@media print"), true);
    assert.equal(invoice.includes("print:bg-white"), true);
  });
});
