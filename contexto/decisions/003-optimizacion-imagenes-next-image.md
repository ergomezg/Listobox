# ADR 003 — Migración Integral a `next/image` y Optimización de LCP Móvil

**Fecha:** 2026-11-27  
**Estado:** Vigente  

## 1. Contexto
La aplicación contenía 18 instancias de etiquetas nativas `<img>` apuntando a URLs externas de Unsplash en formato JPEG sin compresión adaptativa. En dispositivos móviles con redes 3G/4G, esto causaba una transferencia de datos innecesaria (>300 KB–1 MB por imagen), riesgo de CLS (Cumulative Layout Shift) y un LCP (Largest Contentful Paint) potencialmente superior a 2.5s.

## 2. Decisión
1. Reemplazar el 100% de etiquetas `<img>` por el componente `<Image>` de `next/image` en toda la aplicación.
2. Utilizar el patrón responsivo estándar `fill` con wrappers de contención explícita (`relative overflow-hidden`) y propiedad `sizes` adaptada al contenedor móvil `max-w-md` (`(max-width: 448px) 100vw, 448px`).
3. Asignar `priority` explícito al Hero principal de `HomeGuestScreen` y al logotipo de marca en `TopNav.tsx` para inyectar `<link rel="preload">` y `fetchpriority="high"`.
4. Extender `RecipeCardProps` con la propiedad opcional `priority?: boolean` para permitir precarga del primer plato sobre el pliegue visual en catálogos.

## 3. Consecuencias
- **Positivas:** Reducción de hasta un 80% en bytes transferidos mediante conversión en vuelo a WebP/AVIF; erradicación total del CLS visual de imágenes; LCP proyectado $\le 1.8\text{s}$; cero etiquetas `<img>` residuales en `src/`.
- **Mantenimiento:** Nuevas imágenes añadidas a la UI deben usar siempre `<Image>` de `next/image` con contenedor `relative` y declarar sus dimensiones o propiedad `sizes`.
