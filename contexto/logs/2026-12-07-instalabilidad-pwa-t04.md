# Resumen de Sesión — 2026-12-07 (Instalabilidad PWA T-04)

## 1. Objetivo
Completar el objetivo T-04 del Roadmap: habilitar la instalabilidad PWA nativa en Android y iOS con iconos oficiales, manifiesto tipado en Next.js 15 y Service Worker ligero para caché del *App Shell* offline.

## 2. Archivos Modificados / Creados
- `public/icons/`: Generación de `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` y `apple-touch-icon.png` (`180x180`).
- `src/app/manifest.ts`: Nuevo manifiesto tipado (`MetadataRoute.Manifest`, ruta `/manifest.webmanifest`); eliminado `public/manifest.json` duplicado.
- `src/app/layout.tsx`: Metadatos `appleWebApp`/`icons`, eliminación de `maximumScale: 1` y montaje de `<PwaRegister />`.
- `public/sw.js` y `src/components/ui/PwaRegister.tsx`: Service Worker versionado (`listobox-pwa-v1`) con *Network-First* para navegación, *Cache-First* para estáticos y registro seguro solo en producción.
- `next.config.ts`: Headers `Cache-Control: no-cache, no-store, must-revalidate` y `Service-Worker-Allowed: /` para `/sw.js`.
- `src/__tests__/pwa-manifest.test.ts`: 5 tests de contrato PWA y validación binaria de dimensiones PNG.
- `contexto/`: Creación de ADR-005, compresión/actualización de `state/actual.md` y `decisiones.md`.

## 3. Estado de Verificación
- `node --check public/sw.js`: Sintaxis válida (exit 0).
- `npm test`: **22/22 tests passing** (4 suites, 100% verde).
- `tsc --noEmit`: 0 errores de TypeScript estricto.
- `npm run build`: 5/5 rutas estáticas generadas (`/manifest.webmanifest` incluido; `/` mantiene `First Load JS: 200 kB`).
