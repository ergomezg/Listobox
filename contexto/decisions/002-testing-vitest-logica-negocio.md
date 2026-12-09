# ADR 002 — Suite de Pruebas Unitarias Automatizadas (Vitest + React)

**Fecha:** 2026-11-26  
**Estado:** Vigente  

## 1. Contexto
El MVP de ListoBox PWA cuenta con 11 pantallas y reglas complejas de negocio: control estricto de cuota (3–5 recetas), recálculos financieros en COP (swaps, cupones, precio unitario por porción) y, críticamente, bloqueo síncrono de seguridad médica por veto de alérgenos. No existía una suite automatizada de pruebas para prevenir regresiones ante cambios en UI o estado.

## 2. Decisión
1. Instalar `vitest`, `@vitejs/plugin-react` y `happy-dom` como dependencias de desarrollo (`devDependencies`), sin afectar el bundle de producción (mantiene 192 kB First Load JS).
2. Configurar `vitest.config.mts` con plugin `@vitejs/plugin-react` para procesar JSX bajo `"jsx": "preserve"` de Next.js y mapeo `@/*` a `./src/*`.
3. Exportar `listoboxReducer` y desacoplar la función pura `calculateListoBoxPricing(state)` en `ListoBoxContext.tsx`.
4. Estructurar 3 suites de pruebas automatizadas:
   - `src/__tests__/state-quota.test.ts`: Cuota, selección de plan, navegación SPA y persistencia `localStorage`.
   - `src/__tests__/allergens-safety.test.ts`: Veto médico síncrono, purga de recetas y reemplazo por alternativas seguras.
   - `src/__tests__/financial-cop.test.ts`: Subtotales COP, sobrecostos de swaps, descuentos de cupones y pausa semanal.

## 3. Consecuencias
- **Positivas:** 100% de las reglas críticas blindadas contra regresiones con 17 tests unitarios en $\sim 2$ segundos. Cero impacto en runtime.
- **Mantenimiento:** Cualquier nueva regla de negocio o cálculo de precios en COP debe incorporar su caso de prueba correspondiente.
