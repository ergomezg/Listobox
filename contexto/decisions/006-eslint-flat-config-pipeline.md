# ADR 006 — Migración de `next lint` a ESLint 9 Flat Config y Pipeline `npm run check`

**Fecha:** 2026-12-09  
**Estado:** Vigente  

## 1. Contexto
El script `"lint": "next lint"` se encontraba deprecado en Next.js 15.5 (será eliminado en Next.js 16) y se bloqueaba solicitando configuración interactiva al no existir archivo de configuración ESLint ni dependencias instaladas. Además, reglas binarias críticas de `contexto/reglas.md` (prohibición de librerías de iconos distintas a Phosphor, `any`, `@ts-ignore` y `<img>`) dependían únicamente de inspección manual.

## 2. Decisión
1. **ESLint 9 Flat Config (`eslint.config.mjs`):** Instalar `eslint@^9`, `eslint-config-next@^15.5.0` y `@eslint/eslintrc@^3` únicamente en `devDependencies`, extendiendo `next/core-web-vitals` y `next/typescript` mediante `FlatCompat`.
2. **Enforcement Automático de Reglas Duras:** Declarar en nivel `"error"`:
   - `@typescript-eslint/no-explicit-any` y `@typescript-eslint/ban-ts-comment` (Regla #15).
   - `@next/next/no-img-element` (blinda ADR-003).
   - `no-restricted-imports` bloqueando `lucide-react`, `react-icons`, `@heroicons/*` y `@mui/icons-material` (Regla #11).
3. **Política Cero Advertencias y Pipeline Unificado (`package.json`):**
   - `"lint": "eslint . --max-warnings=0"`
   - `"typecheck": "tsc --noEmit"`
   - `"check": "npm run typecheck && npm run lint && npm test"`
4. **Remediación Inicial:** Eliminación de 2 imports no usados (`ArrowRight` en `CheckoutScreen.tsx`, `ShoppingBag` en `StickyBoxDock.tsx`) e integración de `isRecipeBlockedByAllergen` dentro de `useMemo` en `ListoBoxContext.tsx` para resolver `react-hooks/exhaustive-deps`.

## 3. Consecuencias
- **Positivas:** Pipeline determinista y listo para CI/CD con un solo comando (`npm run check`), 0 errores y 0 warnings, cero sobrecarga en bundle de producción (`First Load JS: 200 kB`).
- **Mantenimiento:** Toda contribución nueva debe pasar `npm run check` antes de considerarse terminada (DoD).
