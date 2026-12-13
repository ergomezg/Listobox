"use client";

import { useReducedMotion } from "motion/react";

/**
 * Tokens de Motion oficiales — ListoBox Design System (Figma: Tokens — Motion, 180:408)
 *
 * Principios:
 * 1. El movimiento confirma, no decora.
 * 2. Poco recorrido: escala 0.97–1.04, desplazamiento <= 8px (salvo bottom sheets).
 * 3. Una animación por interacción; escalonado 40–60ms, máx. 5 elementos.
 * 4. Solo transform, opacity y color (excepción: ancho de barra de progreso).
 * 5. En el peligro no hay coreografía. Con prefers-reduced-motion todo pasa a fundido 100ms.
 */

export const MOTION_DURATION = {
  instant: 0.1,
  fast: 0.15,
  base: 0.22,
  moderate: 0.3,
  sheet: 0.36,
  sheetExit: 0.25,
  celebrate: 0.48,
  stagger: 0.06,
  staggerCelebrate: 0.04,
} as const;

export const MOTION_EASE = {
  standard: [0.2, 0, 0, 1] as const,
  enter: [0.05, 0.7, 0.1, 1] as const,
  exit: [0.3, 0, 0.8, 0.15] as const,
  gentle: [0.34, 1.3, 0.64, 1] as const,
};

export const MOTION_MAX_STAGGER = 5;

export const REDUCED_TRANSITION = {
  duration: MOTION_DURATION.instant,
  ease: MOTION_EASE.standard,
} as const;

export function clampStaggerDelay(index: number, step: number = MOTION_DURATION.stagger): number {
  const clampedIndex = Math.min(Math.max(index, 0), MOTION_MAX_STAGGER - 1);
  return clampedIndex * step;
}

export function useListoMotionReduced(): boolean {
  return Boolean(useReducedMotion());
}
