# Estado Actual del Proyecto — ListoBox PWA

**Última actualización:** 2026-12-09  
**Versión:** MVP 2.0.0 (Release 1 / V0)

## 1. Hecho (Implementado y Funcional)
- **Pipeline de Calidad Estática y ESLint 9 Estricto (T-05 - 100% Completado):**
  - Migración desde `next lint` deprecado hacia `eslint.config.mjs` (`eslint@^9`, `eslint-config-next@^15.5.0`, `@eslint/eslintrc`) con `--max-warnings=0` y bloqueo automático de `any`, `@ts-ignore`, `<img>` e iconos ajenos a `@phosphor-icons/react`.
  - Remediación de 3 warnings reales (`CheckoutScreen.tsx`, `StickyBoxDock.tsx`, `useMemo` en `ListoBoxContext.tsx`) y formalización de `npm run typecheck` y `npm run check` en `package.json`.
- **Instalabilidad PWA y Soporte Offline Básico (T-04 - 100% Completado):**
  - Iconos PNG oficiales en `public/icons/` (`192`, `512`, `maskable`, `apple-touch-icon` `180`), `src/app/manifest.ts` (`/manifest.webmanifest`), metadatos iOS en `layout.tsx` sin `maximumScale: 1`, `public/sw.js` (`listobox-pwa-v1`), `PwaRegister.tsx` y headers anti-caché en `next.config.ts`.
- **Calidad, Rendimiento y Accesibilidad P0 (T-01, T-02, T-03 - 100% Completados):**
  - **T-01 (Tests):** Vitest + `@vitejs/plugin-react`, `calculateListoBoxPricing` desacoplado y 22/22 pruebas totales en verde (4 suites: cuota, alérgenos, finanzas COP, PWA).
  - **T-02 (LCP & Imágenes):** 100% de las 18 etiquetas `<img>` migradas a `next/image` (WebP/AVIF, `priority` en Hero y `TopNav`).
  - **T-03 (WCAG AA):** Tecla `Escape` con limpieza en los 4 modales/sheets, `role="alertdialog"`, `focus-within:ring-2` en formularios, `aria-controls` en FAQs y 100% de controles con `min-h-11 min-w-11`.
- **Núcleo MVP v2.0.0 (`src/`):**
  - Infraestructura Next.js 15 + React 19 + TypeScript estricto + Tailwind v4 (`globals.css` `@theme`, `fonts.ts` `Plus Jakarta Sans`), `MobileShell`, `TopNav`, `BottomNav`, `PullToRefreshContainer` y `StickyBoxDock` unificado (`pb-120`).
  - Estado global `ListoBoxContext.tsx` (`useReducer` + `localStorage` `listobox_mvp_state_v2`), catálogo en `listoboxData.ts`, 11 pantallas conectadas y 4 modales/sheets.

## 2. Pendiente / Oportunidades de Mejora Detectadas (Fase LATER / P2)
- [ ] **[T-06] Integración con Pasarela de Pagos (Later / P2):** Conexión real Wompi / PSE API.
- [ ] **[T-07] Backend y Sincronización en la Nube (Later / P2):** Autenticación y persistencia remota.

## 3. Blockers Actuales
- Ninguno. `npm run check` pasa con 0 errores y 0 warnings (`tsc` 0, `eslint` 0, 22/22 tests) y `next build` genera 5/5 rutas estáticas (`First Load JS /`: 200 kB).
