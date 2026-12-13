# Log de Sesión — 2026-12-13 (Consolidación UX, Wizard, Checkout y Motion)

## Objetivo
Resolver el estado de múltiples worktrees/ramas con cambios sin commitear acumulados sobre el commit viejo `2413454`, sincronizar `main` con `origin/main` (`f2615bd`) y portar selectivamente los cambios válidos sin romper `next/image`, WCAG AA ni Supabase Auth.

## Acciones y Commits Consolidados en `main` (`origin/main`)
- Respaldo previo de 5 ramas útiles (`backup/wizard-step-layout`, `auditoria_integral_proyecto_estado`, `simplificar_experiencia_usuario_nuevo`, `definir_propuesta_valor_app`, `figma_motion_spec_implementation`).
- `8bd292c` — Hero de propuesta de valor en `HomeGuestScreen.tsx`.
- `c90d882` — Blindaje táctil + desglose de cupón `-15%` en `CheckoutScreen.tsx`, `AllergenBlockModal.tsx` dinámico, `contactPhone` en `listobox.ts` / `listoboxData.ts`.
- `b308760` — Retorno SPA seguro en `src/app/page.tsx`, toggle *"Sin alergias"* en `WizardStep2Screen.tsx` y estado de reserva en `WizardStep4Screen.tsx`.
- `7a222b8` — `WizardStepLayout.tsx` + ajustes de scroll en `MobileShell.tsx`, `PullToRefreshContainer.tsx`, `WizardProgressBar.tsx` y pasos 1–4.
- `21117c3` — Especificación de motion Figma (`motion@^15.0.2`, `src/lib/motion.ts`, `globals.css` y 12 componentes/pantallas con `prefers-reduced-motion`).
- Limpieza y poda de 15 worktrees limpios en Git.

## Decisiones / Descartes
- Se descartaron `auth_google_fastlogin_flow` (subía `next` a `16.5.1` y chocaba con Supabase Auth), `test_registro_login` (auth en `localStorage` y `vitest.config.ts` duplicado) y `auditoria_estado_proyecto` (superada por `auditoria_integral_proyecto_estado` y Vitest).

## Verificación
- `npm run check`: `tsc --noEmit` (0 errores), `eslint . --max-warnings=0` (0 warnings), `vitest run` (8 archivos, 40/40 tests en verde).
