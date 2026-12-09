# Resumen de Sesión — 2026-11-27 (Optimización LCP y Migración a next/image T-02)

## 1. Objetivo
Completar el objetivo T-02 del Roadmap: migración integral de todas las etiquetas HTML `<img>` a `<Image>` de `next/image` con compresión moderna WebP/AVIF, tamaños responsivos y priorización de precarga para el Largest Contentful Paint (LCP) móvil.

## 2. Archivos Modificados / Creados
- `src/components/ui/RecipeCard.tsx`: Migración de los 5 modos a `next/image` y agregado de prop `priority?: boolean`.
- `src/components/ui/TopNav.tsx`: Preload prioritario del imagotipo institucional con `next/image`.
- `src/components/screens/HomeGuestScreen.tsx`: Precarga prioritaria (`priority`, `fetchpriority="high"`) del Hero principal y pasos.
- `src/components/screens/WizardStep1Screen.tsx` a `WizardStep4Screen.tsx`: Envoltorios `relative` con `<Image fill>`.
- `src/components/ui/IngredientSwapSheet.tsx`: Foto principal y miniaturas circulares de opciones de proteína.
- `src/components/ui/AllergenBlockModal.tsx`: Miniatura de plato bloqueado.
- `src/components/screens/CheckoutScreen.tsx` y `CheckoutSuccessScreen.tsx`: Banners de garantía y empaque.
- `src/components/screens/CalendarScreen.tsx` y `ProfileScreen.tsx`: Timeline y avatar del usuario.
- `contexto/`: Creación de ADR-003, actualización de `state/actual.md`, `decisiones.md`.

## 3. Estado de Verificación
- `<img` residuales en `src/`: **0** (100% migradas).
- `npm test`: **17/17 tests passing** (0 regresiones en suites de cuota, alérgenos y precios).
- `tsc --noEmit`: 0 errores de TypeScript estricto.
- `npm run build`: Compilación de producción 100% exitosa con generación estática de 4/4 rutas (`First Load JS: 200 kB`).
