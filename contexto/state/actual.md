# Estado Actual del Proyecto — ListoBox PWA

**Última actualización:** 2026-12-10  
**Versión:** MVP 2.0.0 → Fase LATER (P2) en progreso (`feat/p2-backend-supabase-auth`)

## 1. Hecho (Implementado y Funcional)
- **Fase P2-A · T-07 Fundación Backend Supabase, Auth y Sync Híbrido (100% Completado en `feat/p2-backend-supabase-auth`):**
  - **T-07.1:** ADR-007 aprobado, Regla #20 actualizada, `.env.example`, migración SQL `supabase/migrations/202612100001_initial_listobox_schema.sql` (7 tablas + RLS con `(select auth.uid())`), `supabase/seed.sql` y 5 tests (`supabase-schema.test.ts`).
  - **T-07.2:** `@supabase/supabase-js`, `@supabase/ssr` y `zod`; `src/lib/supabase/{config,client,server}.ts`, `src/lib/domain/{pricing,validation}.ts`, `/auth/callback`, `POST /api/guest/claim` y 5 tests (`guest-claim-api.test.ts`).
  - **T-07.3:** Route Handlers `GET/PUT /api/box`, `GET/PATCH /api/profile` (purga síncrona en servidor de recetas con alérgenos vetados), `POST /api/subscription/skip` (`$0 COP`) y 5 tests (`domain-apis.test.ts`).
  - **T-07.4:** Adaptador `src/lib/sync/cloudSync.ts` (lazy import de Supabase, PCI Scope Zero), sincronización híbrida en `ListoBoxContext.tsx`, exclusión `/api/*` y `/auth/*` en `public/sw.js` (`listobox-pwa-v2`) y 3 tests (`cloud-sync.test.ts`).
- **Fases NOW (P0) y NEXT (P1) — Fusionadas en `origin/main` (`e689afb`, PR #1):**
  - **T-01 (Tests):** Vitest + `calculateListoBoxPricing` desacoplado (40/40 tests en verde en 8 suites).
  - **T-02 (LCP & Imágenes):** 100% de las 18 etiquetas `<img>` migradas a `next/image` + pulido visual de QA móvil (`390×844`).
  - **T-03 (WCAG AA):** Tecla `Escape` con limpieza en los 4 modales/sheets, `role="alertdialog"`, `focus-within:ring-2`, `aria-controls` y 100% de touch targets `>= 44x44px`.
  - **T-04 (PWA):** 4 iconos PNG en `public/icons/`, `src/app/manifest.ts`, `public/sw.js` (`listobox-pwa-v1`), `PwaRegister.tsx` y headers anti-caché en `next.config.ts`.
  - **T-05 (Linter & Pipeline):** `eslint.config.mjs` (ESLint 9 Flat Config, `--max-warnings=0`) y `npm run check`.
- **Núcleo MVP v2.0.0 (`src/`):**
  - Next.js 15 + React 19 + TypeScript estricto + Tailwind v4 (`globals.css`), `ListoBoxContext.tsx` (`localStorage` `listobox_mvp_state_v2`), 11 pantallas conectadas y 4 modales/sheets.

## 2. Pendiente (Fase LATER / P2)
- [ ] **[T-06] Integración Pasarela Wompi (Fase P2-B):** Adaptador servidor Wompi (firma SHA-256 + simulador Sandbox local), webhook idempotente `/api/webhooks/wompi`, conexión de `CheckoutScreen` y remoción de CVC/tarjeta de `localStorage`.

## 3. Blockers Actuales
- Ninguno. `npm run check` pasa con 0 errores y 0 warnings (`tsc` 0, `eslint` 0, 40/40 tests) y `next build` genera 10 rutas (`First Load JS /`: 201 kB).
