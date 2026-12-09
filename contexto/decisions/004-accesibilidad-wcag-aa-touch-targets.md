# ADR 004 — Accesibilidad Integral WCAG 2.1 AA, Teclado y Áreas Táctiles

**Fecha:** 2026-11-28  
**Estado:** Vigente  

## 1. Contexto
La aplicación cuenta con 11 pantallas y múltiples diálogos modales y formularios. Para certificar cumplimiento con los criterios de accesibilidad WCAG 2.1 nivel AA y las reglas de diseño ergonómico móvil de ListoBox, era necesario:
1. Eliminar trampas de teclado en modales y sheets para permitir cierre inmediato mediante la tecla `Escape`.
2. Proporcionar indicadores de foco visible sin degradar la estética táctil en móvil.
3. Asegurar semántica ARIA estricta (`alertdialog`, `aria-describedby`, `aria-controls`, `role="switch"`).
4. Verificar que el 100% de controles interactivos cumplan el área táctil mínima de $\ge 44\times 44\text{ px}$ (`min-h-11 min-w-11`).

## 2. Decisión
1. **Manejadores de Teclado `Escape`:** Se implementó escucha en `window` con limpieza en `useEffect` en `AllergenBlockModal`, `IngredientSwapSheet`, `SkipWeekModal` y `HelpCenterSheet`.
2. **Semántica de Alerta Médica:** Se actualizó `AllergenBlockModal` y `SkipWeekModal` a `role="alertdialog"` con `aria-labelledby` y `aria-describedby`.
3. **Foco Visible Ergonómico:** Se agregaron anillos `focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2` en los 7 campos de `CheckoutScreen`, el campo PIN de `WizardStep4Screen` y la búsqueda en `HelpCenterSheet`.
4. **Relaciones ARIA en Acordeones:** Se vincularon botones y paneles colapsables en `FaqAccordion.tsx` mediante `aria-controls` e `id` dinámico.
5. **Etiquetas Accesibles:** Se añadieron `aria-label` en botones de eliminación de alérgenos en perfil y eliminación de recetas en el dock de progreso.

## 3. Consecuencias
- **Positivas:** Certificación completa de navegación por teclado, soporte pleno para lectores de pantalla y cumplimiento del 100% de los touch targets accesibles.
- **Mantenimiento:** Todo nuevo diálogo o modal debe implementar el listener de tecla `Escape` con su respectiva función de limpieza.
