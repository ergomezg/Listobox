# Resumen de Sesión — 2026-12-09 (Linter Estricto y Pipeline T-05)

## 1. Objetivo
Completar el objetivo T-05 del Roadmap (cierre de fase NEXT / P1): migrar de `next lint` deprecado a ESLint 9 Flat Config con enforcement automático de reglas de ListoBox y pipeline único `npm run check`.

## 2. Archivos Modificados / Creados
- `eslint.config.mjs`: Configuración plana ESLint 9 (`next/core-web-vitals`, `next/typescript`, bloqueo de `any`, `@ts-ignore`, `<img>` e iconos externos).
- `package.json` y `package-lock.json`: Instalación de `eslint@^9`, `eslint-config-next@^15.5.0`, `@eslint/eslintrc@^3` en `devDependencies`; scripts `lint`, `typecheck` y `check`.
- `src/components/screens/CheckoutScreen.tsx`: Eliminación de import sin usar `ArrowRight`.
- `src/components/ui/StickyBoxDock.tsx`: Eliminación de import sin usar `ShoppingBag`.
- `src/context/ListoBoxContext.tsx`: Integración de `isRecipeBlockedByAllergen` dentro de `useMemo` (`react-hooks/exhaustive-deps`).
- Pulido visual tras QA en vivo (`390×844`): paridad de precio `discountedTotalCOP` en `WizardStep3Screen.tsx`, `flex-wrap` y etiqueta completa `+ N Receta(s)` en `BoxProgressSummary.tsx`, pill de una sola línea en `TopNav.tsx` y corrección ortográfica `"Has"` en `WizardStep1Screen.tsx` / `WizardStep2Screen.tsx`.
- `contexto/`: Creación de ADR-006, actualización de `decisiones.md` y `state/actual.md`.

## 3. Estado de Verificación
- Prueba negativa (`--stdin`): Rechaza `lucide-react`, `any`, `@ts-ignore` y `<img>` con exit code 1.
- `npm run check`: `typecheck` (0 errores) + `lint --max-warnings=0` (0/0) + `test` (22/22 tests).
- `npm run build`: 5/5 rutas estáticas generadas (`First Load JS /`: 200 kB).
