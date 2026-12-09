# ADR 005 — Instalabilidad PWA Nativa en Next.js 15 (Manifest, Iconos y Service Worker)

**Fecha:** 2026-12-07  
**Estado:** Vigente  

## 1. Contexto
El archivo heredado `public/manifest.json` carecía de array `icons`, `id`, `scope` y soporte para iOS (`apple-touch-icon` y `appleWebApp`). Además, la app no contaba con Service Worker ni caché de *App Shell* ante cortes de conectividad móvil, y `viewport` incluía `maximumScale: 1` (penalizado por Lighthouse PWA/A11y).

## 2. Decisión
1. **Manifiesto Tipado Nativo (`src/app/manifest.ts`):** Reemplazar `public/manifest.json` por `src/app/manifest.ts` (`MetadataRoute.Manifest`), generando `/manifest.webmanifest` como única fuente de verdad validada por TypeScript.
2. **Iconos Oficiales PNG (`public/icons/`):** Generar 4 iconos con paleta *Sweetgreen Farm-Stand* (`#00473c` + `#e6ff55` + `#f4f3e7`): `icon-192.png` (`any`), `icon-512.png` (`any`), `icon-maskable-512.png` (`maskable`, respetando *safe zone* del 80%) y `apple-touch-icon.png` (`180x180`, opaco para iOS Safari).
3. **Metadatos iOS y Zoom Accesible (`src/app/layout.tsx`):** Configurar `appleWebApp` e `icons`, y remover `maximumScale: 1` de `viewport`.
4. **Service Worker Nativo Ligero (`public/sw.js` + `PwaRegister.tsx` + `next.config.ts`):** Descartar plugins de terceros (`next-pwa`) en favor de un SW nativo versionado (`listobox-pwa-v1`) registrado solo en producción: *Network-First* para navegación (`/`) con fallback offline en `es-CO` y *Cache-First* para `/_next/static/` e iconos. Se agregan headers `Cache-Control: no-cache, no-store, must-revalidate` en `next.config.ts` para evitar SW obsoletos en caché.

## 3. Consecuencias
- **Positivas:** Cumplimiento completo de criterios de instalabilidad Android/iOS, resiliencia básica offline preservando `localStorage` (`listobox_mvp_state_v2`), cero dependencias nuevas y **0 kB** de incremento en el First Load JS de `/` (`200 kB`).
- **Mantenimiento:** Al modificar la estrategia de caché o activos críticos del *App Shell*, incrementar `CACHE_NAME` en `public/sw.js` para purgar cachés previos en `activate`.
