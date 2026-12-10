import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import manifest from "@/app/manifest";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

describe("T-04: Instalabilidad PWA — Manifiesto, Iconos Adaptativos y Service Worker", () => {
  it("debe cumplir con los metadatos obligatorios de marca e instalabilidad standalone", () => {
    const data = manifest();

    expect(data.id).toBe("/");
    expect(data.short_name).toBe("ListoBox");
    expect(data.start_url).toBe("/");
    expect(data.scope).toBe("/");
    expect(data.display).toBe("standalone");
    expect(data.lang).toBe("es-CO");
    expect(data.background_color).toBe("#f4f3e7");
    expect(data.theme_color).toBe("#00473c");
  });

  it("debe declarar iconos PNG 192x192, 512x512 y variante maskable válidos en disco", () => {
    const data = manifest();
    const icons = data.icons ?? [];

    expect(icons.length).toBeGreaterThanOrEqual(3);
    expect(icons.some((i) => i.sizes === "192x192" && i.purpose === "any")).toBe(true);
    expect(icons.some((i) => i.sizes === "512x512" && i.purpose === "any")).toBe(true);
    expect(icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable")).toBe(true);

    for (const icon of icons) {
      const relativeSrc = icon.src.replace(/^\//, "");
      const fullPath = path.join(PUBLIC_DIR, relativeSrc);
      expect(fs.existsSync(fullPath)).toBe(true);

      const dims = readPngDimensions(fullPath);
      expect(`${dims.width}x${dims.height}`).toBe(icon.sizes);
    }
  });

  it("debe incluir apple-touch-icon.png de 180x180 para iOS Safari", () => {
    const appleIconPath = path.join(PUBLIC_DIR, "icons", "apple-touch-icon.png");
    expect(fs.existsSync(appleIconPath)).toBe(true);

    const dims = readPngDimensions(appleIconPath);
    expect(dims).toEqual({ width: 180, height: 180 });
  });

  it("no debe mantener public/manifest.json heredado duplicado", () => {
    const legacyPath = path.join(PUBLIC_DIR, "manifest.json");
    expect(fs.existsSync(legacyPath)).toBe(false);
  });

  it("debe contar con Service Worker public/sw.js con manejadores install, activate, fetch y exclusión de /api y /auth", () => {
    const swPath = path.join(PUBLIC_DIR, "sw.js");
    expect(fs.existsSync(swPath)).toBe(true);

    const content = fs.readFileSync(swPath, "utf8");
    expect(content).toContain("listobox-pwa-v2");
    expect(content).toContain('addEventListener("install"');
    expect(content).toContain('addEventListener("activate"');
    expect(content).toContain('addEventListener("fetch"');
    expect(content).toContain('url.pathname.startsWith("/api/")');
    expect(content).toContain('url.pathname.startsWith("/auth/")');
  });
});
