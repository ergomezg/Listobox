"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "@phosphor-icons/react";
import { formatCOP } from "@/types/listobox";
import {
  MOTION_DURATION,
  MOTION_EASE,
  REDUCED_TRANSITION,
  useListoMotionReduced,
} from "@/lib/motion";

export type StickyDockVariant = "banner-cta" | "split-box" | "cta-disclaimer";

export interface StickyDockProps {
  variant?: StickyDockVariant;
  // Banner superior (Pasos 1, 2 y 4)
  topBannerText?: React.ReactNode;
  topBannerAlign?: "left" | "center";

  // Configuración de cuota / slots (Paso 3)
  splitConfig?: {
    headerTitle?: string;
    headerCountText?: string;
    selectedCount: number;
    targetCount: number;
    subtotalCOP: number;
    totalPortions: number;
  };

  // Props directas compatibles con versión anterior de StickyBoxDock (Paso 3)
  selectedCount?: number;
  targetCount?: number;
  subtotalCOP?: number;
  totalPortions?: number;

  // CTA Principal (Común a todas las pantallas)
  ctaText?: string;
  ctaLeftIcon?: React.ReactNode;
  ctaRightIcon?: React.ReactNode;
  ctaPriceBadge?: string;
  onContinue: () => void;
  isDisabled?: boolean;

  // Disclaimer legal inferior (Checkout)
  bottomDisclaimer?: string;

  // Clases extra opcionales
  className?: string;
}

export function StickyDock({
  variant,
  topBannerText,
  topBannerAlign = "left",
  splitConfig,
  selectedCount,
  targetCount,
  subtotalCOP,
  totalPortions,
  ctaText,
  ctaLeftIcon,
  ctaRightIcon,
  ctaPriceBadge,
  onContinue,
  isDisabled = false,
  bottomDisclaimer,
  className = "",
}: StickyDockProps) {
  const reduced = useListoMotionReduced();
  const resolvedSelectedCount =
    splitConfig?.selectedCount ?? selectedCount ?? 0;
  const prevCountRef = useRef(resolvedSelectedCount);
  const isAdding = resolvedSelectedCount >= prevCountRef.current;

  useEffect(() => {
    prevCountRef.current = resolvedSelectedCount;
  }, [resolvedSelectedCount]);

  // Inferir variante si no se especificó explícitamente
  const resolvedVariant: StickyDockVariant =
    variant ??
    (splitConfig || selectedCount !== undefined
      ? "split-box"
      : bottomDisclaimer
      ? "cta-disclaimer"
      : "banner-cta");

  // Render para Variante Paso 3 (Split Box con cuota de recetas)
  if (resolvedVariant === "split-box") {
    const activeSelectedCount =
      splitConfig?.selectedCount ?? selectedCount ?? 0;
    const activeTargetCount = splitConfig?.targetCount ?? targetCount ?? 4;
    const activeSubtotalCOP = splitConfig?.subtotalCOP ?? subtotalCOP ?? 0;
    const activeTotalPortions =
      splitConfig?.totalPortions ?? totalPortions ?? 8;

    const missingCount = Math.max(0, activeTargetCount - activeSelectedCount);
    const isIncomplete = activeSelectedCount < activeTargetCount;
    const slotsArray = Array.from({ length: activeTargetCount }, (_, i) => i);

    const ctaLabel =
      ctaText ??
      (isIncomplete
        ? missingCount === 1
          ? "Falta 1 receta"
          : `Faltan ${missingCount} recetas`
        : "Confirmar y continuar");

    return (
      <div className={`sticky bottom-0 z-30 px-12 pb-8 pt-4 ${className}`}>
        <div className="bg-deep-forest text-surface-white rounded-2xl p-14 shadow-xl border border-sage-mist/20 overflow-hidden">
          {/* Top Row: Label + Dots */}
          <div className="flex items-center justify-between gap-8 mb-8">
            <div className="flex items-center gap-6 text-caption min-w-0">
              <span className="text-lime-glow font-bold shrink-0">
                {splitConfig?.headerTitle ?? "Tu Caja Semanal"}
              </span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={activeSelectedCount}
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, y: isAdding ? 4 : -4 }
                  }
                  animate={
                    reduced ? { opacity: 1 } : { opacity: 1, y: 0 }
                  }
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, y: isAdding ? -4 : 4 }
                  }
                  transition={
                    reduced
                      ? REDUCED_TRANSITION
                      : {
                          duration: MOTION_DURATION.base,
                          delay: isAdding ? MOTION_DURATION.stagger : 0,
                          ease: isAdding
                            ? MOTION_EASE.standard
                            : MOTION_EASE.exit,
                        }
                  }
                  className="text-sage-mist truncate inline-block"
                >
                  {splitConfig?.headerCountText ??
                    `${activeSelectedCount} de ${activeTargetCount} recetas`}
                </motion.span>
              </AnimatePresence>
            </div>

            <div
              className="flex items-center gap-6 shrink-0"
              aria-label={`${activeSelectedCount} de ${activeTargetCount} recetas seleccionadas`}
            >
              {slotsArray.map((slotIdx) => {
                const isFilled = slotIdx < activeSelectedCount;
                return (
                  <motion.span
                    key={slotIdx}
                    animate={
                      reduced
                        ? { opacity: 1 }
                        : { scale: isFilled ? [1, 1.04, 1] : 1 }
                    }
                    transition={
                      reduced
                        ? REDUCED_TRANSITION
                        : {
                            duration: MOTION_DURATION.base,
                            delay: isFilled ? MOTION_DURATION.stagger : 0,
                            ease: isFilled
                              ? MOTION_EASE.standard
                              : MOTION_EASE.exit,
                          }
                    }
                    style={{
                      transitionProperty: "background-color",
                      transitionDuration: "var(--motion-duration-base)",
                      transitionTimingFunction: isFilled
                        ? "var(--motion-ease-standard)"
                        : "var(--motion-ease-exit)",
                    }}
                    className={`w-8 h-8 rounded-full inline-block ${
                      isFilled ? "bg-lime-glow" : "bg-sage-mist/30"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Bottom Row: Price + CTA */}
          <div className="flex items-center justify-between gap-8">
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-4">
                <span className="text-subheading font-extrabold text-surface-white whitespace-nowrap">
                  {formatCOP(activeSubtotalCOP)}
                </span>
                <span className="text-caption text-sage-mist font-bold shrink-0">
                  COP
                </span>
              </div>
              <p className="text-micro text-sage-mist truncate">
                {splitConfig?.headerCountText
                  ? splitConfig.headerCountText
                  : `${activeTotalPortions} porciones · Envío refrigerado`}
              </p>
            </div>

            <motion.button
              type="button"
              disabled={isIncomplete}
              whileTap={
                isIncomplete || reduced ? undefined : { scale: 0.97 }
              }
              transition={
                reduced
                  ? REDUCED_TRANSITION
                  : {
                      duration: MOTION_DURATION.instant,
                      ease: MOTION_EASE.standard,
                    }
              }
              style={{
                transitionProperty: "background-color, color, opacity",
                transitionDuration: "var(--motion-duration-instant)",
                transitionTimingFunction: "var(--motion-ease-standard)",
              }}
              onClick={() => {
                if (!isIncomplete) {
                  onContinue();
                }
              }}
              className="shrink-0 inline-flex items-center justify-center gap-6 px-14 py-10 rounded-full bg-lime-glow active:bg-lime-pill-inner text-forest-shadow text-caption font-extrabold min-h-11 min-w-11 whitespace-nowrap hover:opacity-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{ctaLabel}</span>
              <ArrowRight weight="bold" size={14} className="shrink-0" />
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  // Render para Variantes Banner + Full CTA (Pasos 1, 2, 4) y CTA + Disclaimer (Checkout)
  return (
    <div className={`sticky bottom-0 z-30 px-12 pb-8 pt-4 ${className}`}>
      <div className="bg-deep-forest text-surface-white rounded-2xl p-14 shadow-xl border border-sage-mist/20 overflow-hidden">
        {/* Top Banner (si existe) */}
        {topBannerText && (
          <div
            className={`mb-10 text-lime-glow text-caption font-bold leading-tight ${
              topBannerAlign === "center" ? "text-center" : "text-left"
            }`}
          >
            {topBannerText}
          </div>
        )}

        {/* Botón CTA Full Width */}
        <motion.button
          type="button"
          disabled={isDisabled}
          whileTap={isDisabled || reduced ? undefined : { scale: 0.97 }}
          transition={
            reduced
              ? REDUCED_TRANSITION
              : {
                  duration: MOTION_DURATION.instant,
                  ease: MOTION_EASE.standard,
                }
          }
          style={{
            transitionProperty: "background-color, color, opacity",
            transitionDuration: "var(--motion-duration-instant)",
            transitionTimingFunction: "var(--motion-ease-standard)",
          }}
          onClick={() => {
            if (!isDisabled) {
              onContinue();
            }
          }}
          className={`w-full inline-flex items-center rounded-full bg-lime-glow active:bg-lime-pill-inner text-forest-shadow min-h-11 min-w-11 hover:opacity-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            ctaPriceBadge
              ? "justify-between px-14 py-8"
              : "justify-center gap-8 px-16 py-12"
          }`}
        >
          {/* Lado izquierdo o centrado */}
          <div className="flex items-center gap-8 min-w-0">
            {ctaLeftIcon && <span className="shrink-0">{ctaLeftIcon}</span>}
            <span
              className={`font-extrabold text-forest-shadow truncate ${
                ctaPriceBadge ? "text-body-sm" : "text-body"
              }`}
            >
              {ctaText}
            </span>
          </div>

          {/* Badge de precio derecho (Pasos 4 y Checkout) */}
          {ctaPriceBadge ? (
            <span className="ml-6 px-10 py-4 rounded-full bg-lime-pill-inner text-forest-shadow text-caption font-extrabold inline-flex items-center gap-4 whitespace-nowrap shrink-0 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={ctaPriceBadge}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={
                    reduced
                      ? REDUCED_TRANSITION
                      : {
                          duration: MOTION_DURATION.moderate,
                          ease: MOTION_EASE.enter,
                        }
                  }
                  className="inline-block"
                >
                  {ctaPriceBadge}
                </motion.span>
              </AnimatePresence>
              <ArrowRight weight="bold" size={14} className="shrink-0" />
            </span>
          ) : (
            ctaRightIcon ?? (
              <ArrowRight weight="bold" size={16} className="shrink-0" />
            )
          )}
        </motion.button>

        {/* Disclaimer inferior legal (Checkout) */}
        {bottomDisclaimer && (
          <p className="mt-10 text-center text-micro text-sage-mist/85 leading-tight px-4">
            {bottomDisclaimer}
          </p>
        )}
      </div>
    </div>
  );
}

// Export para compatibilidad hacia atrás
export const StickyBoxDock = StickyDock;
