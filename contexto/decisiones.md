# Índice de Decisiones Vigentes — ListoBox PWA

> Detalle completo y razonamiento en `contexto/decisions/001-arquitectura-y-ux-mvp.md`.

## Decisiones de Arquitectura y Estado
1. **D-01 (Navegación SPA en cliente con persistencia LocalStorage):**
   - Las 8 pantallas del flujo (`ScreenId`) se orquestan desde `src/app/page.tsx` y `src/context/ListoBoxContext.tsx` (`useReducer`).
   - El estado completo se sincroniza en `localStorage` bajo `listobox_mvp_state_v2` para garantizar la Regla de Negocio #6 (transición *Guest-to-User* sin pérdida de datos ni recargas).
2. **D-02 (Reconciliación de Tokens Desktop vs. Mobile en Tailwind v4):**
   - `docs/DESIGN.md` definía solo 9 colores base pensados para web desktop. Se extendió `@theme` en `src/app/globals.css` con los tokens semánticos exigidos por `docs/PRD.md` y `docs/figma-refs/` (`danger-*`, `surface-card`, `whatsapp-green`, `bottom-nav`, `text-heading-mobile`, y spacing `1:1 px`).
3. **D-03 (Sheet de Swap integrado en el flujo de `MobileShell`):**
   - Cuando `swapSheetRecipeId` está activo, `IngredientSwapSheet` se monta en el contenedor principal mientras `MobileShell` atenúa `TopNav` (`brightness-50 pointer-events-none`) y oculta `BottomNav`, replicando fielmente `05 - Bottomsheet cambio ingrediente.png`.

## Decisiones de Producto y UX (Aprobadas)
4. **D-04 (CTAs explícitos "Continuar" en Wizard Pasos 1 y 2):**
   - Además de la navegación por `WizardProgressBar`, se añadieron botones primarios `<PillButton variant="lime">Continuar</PillButton>` al final de `WizardStep1Screen` y `WizardStep2Screen` para evitar callejones sin salida en móvil.
5. **D-05 (UX Pruning P1–P3 en Catálogo y `RecipeCard`):**
   - **P1/P2:** Recetas con títulos y descripciones únicas en `RECIPES_CATALOG` (`src/mocks/listoboxData.ts`).
   - **P3:** Eliminación de tiempos de preparación duplicados en la fila de metadatos de tarjetas bloqueadas por alérgeno (el tiempo se muestra una sola vez en el badge sobre la foto).
6. **D-06 (Checkout Local Unificado + Pantalla de Éxito):**
   - `CheckoutScreen.tsx` integra selector interactivo para los 4 medios de pago colombianos del PRD (`tarjeta`, `pse`, `nequi`, `daviplata`) y redirige a `CheckoutSuccessScreen.tsx` (Orden `#LK-84920`) antes de pasar a `HomeActiveScreen.tsx`.
7. **D-07 (Pausa Semanal / Skip Week con Modal de Confirmación):**
   - Tocar `Pausar semana` en `ProfileScreen`, `CalendarScreen` o `HomeActiveScreen` abre `SkipWeekModal.tsx` (`$0 COP` esta semana y próxima entrega activa) antes de activar `isWeekSkipped`.
8. **D-08 (Coexistencia de Pestañas Raíz en `BottomNav` y Onboarding Wizard):**
   - Las pestañas `Inicio`, `Mi Caja`, `Calendario` y `Perfil` navegan a sus vistas dedicadas (`home-guest`/`home-active`, `my-box`, `calendar`, `profile`) reseteando el scroll de `<main>` a `0`, sin reiniciar el estado de `selectedSlots` ni romper el Onboarding Wizard.
9. **D-09 (Centro de Ayuda Unificado en `HelpCenterSheet`):**
   - Tanto el botón `?` de `TopNav` como los accesos de soporte en `ProfileScreen` y `CalendarScreen` abren `HelpCenterSheet.tsx` reutilizando `FaqAccordion.tsx`.
10. **D-10 (Unificación de Barras Flotantes en `StickyDock`):**
   - Se unificó el dock flotante en `StickyDock` (`StickyBoxDock.tsx`) para los Pasos 1, 2, 3, 4 del Wizard y Checkout con banners de estado contextuales, badges dinámicos de precio y prevención de solapamiento mediante `pb-120` en `<main>`.
11. **D-11 (Blindaje Automatizado con Vitest y Extracción de `calculateListoBoxPricing`):**
   - Se incorporó `vitest` + `@vitejs/plugin-react` en `devDependencies` para pruebas unitarias sin impacto en el bundle de producción (ADR 002).
   - Se desacopló la función pura `calculateListoBoxPricing(state)` en `ListoBoxContext.tsx` y se blindaron con 17 tests la cuota de caja, recálculos COP, swaps, cupones y bloqueo vital de alérgenos.
12. **D-12 (Migración Integral a `next/image` y Optimización LCP con `priority`):**
   - Se reemplazaron las 18 etiquetas `<img>` nativas por `<Image>` de `next/image` con compresión dinámica a WebP/AVIF y contenedores `relative` (ADR 003).
   - Se habilitó `priority` en el Hero de `HomeGuestScreen` y en el logotipo de `TopNav`, y se añadió la prop `priority?: boolean` en `RecipeCard.tsx` para optimizar el LCP en móviles.
13. **D-13 (Accesibilidad Integral WCAG AA, Teclado `Escape` y Foco Visible):**
   - Se incorporó soporte de teclado `Escape` con limpieza de listeners en los 4 modales/sheets y semántica `alertdialog` en alertas de seguridad vital (ADR 004).
   - Se implementaron anillos de foco accesible `focus-within:ring-2` en formularios de checkout/onboarding y vinculación `aria-controls` en acordeones de soporte.
14. **D-14 (Instalabilidad PWA Nativa sin Plugins de Terceros):**
   - Se reemplazó `public/manifest.json` por `src/app/manifest.ts` (`/manifest.webmanifest`) con iconos PNG oficiales (`192`, `512`, `maskable`, `apple-touch-icon` `180`) y metadatos `appleWebApp` en `layout.tsx`, removiendo `maximumScale: 1` (ADR 005).
   - Se implementó `public/sw.js` (`listobox-pwa-v1`), `PwaRegister.tsx` (registro solo en producción) y headers anti-caché en `next.config.ts`.
15. **D-15 (ESLint 9 Flat Config Estricto y Pipeline Unificado `npm run check`):**
   - Se reemplazó `next lint` deprecado por `eslint.config.mjs` (`next/core-web-vitals` + `next/typescript` + bloqueo en error de `any`, `@ts-ignore`, `<img>` e iconos fuera de Phosphor) con `--max-warnings=0` (ADR 006).
   - Se formalizaron los scripts `"typecheck"` y `"check": "npm run typecheck && npm run lint && npm test"` en `package.json`.
16. **D-16 (Arquitectura Fase P2: Supabase + Auth Híbrido + Adaptador Wompi):**
   - Se definió ejecutar `T-07` (Supabase PostgreSQL + RLS + Google OAuth / Magic Link + Route Handlers `/api/*`) antes de `T-06` (adaptador Wompi + simulador Sandbox local), preservando *Guest-First* y degradación segura sin `.env.local` (ADR 007).
