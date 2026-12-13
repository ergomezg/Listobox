"use client";

import React, { useEffect, useRef } from "react";
import { WizardProgressBar } from "@/components/ui/WizardProgressBar";

export interface WizardStepLayoutProps {
  currentStep: 1 | 2 | 3 | 4;
  totalSteps?: number;
  label?: string;
  onStepSelect?: (step: 1 | 2 | 3 | 4) => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentClassName?: string;
}

export function WizardStepLayout({
  currentStep,
  totalSteps = 4,
  label = "Diseña tu semana",
  onStepSelect,
  children,
  footer,
  contentClassName = "px-16 pt-16 pb-24",
}: WizardStepLayoutProps) {
  const contentScrollRef = useRef<HTMLDivElement>(null);

  // Reiniciar el scroll del contenido dinámico al cambiar de paso
  useEffect(() => {
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [currentStep]);

  return (
    <div className="w-full h-full flex flex-col min-h-0 bg-cream-canvas overflow-hidden">
      {/* 1. Stepper Superior Absolutamente Fijo (Cero Scroll en Cabecera) */}
      <header className="sticky top-0 z-20 shrink-0 bg-sage-mist border-b border-warm-sand">
        <WizardProgressBar
          currentStep={currentStep}
          totalSteps={totalSteps}
          label={label}
          onStepSelect={onStepSelect}
        />
      </header>

      {/* 2. Scroll Exclusivo para el Contenido Dinámico del Paso */}
      <div
        ref={contentScrollRef}
        className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar ${contentClassName}`}
      >
        {children}
      </div>

      {/* 3. Dock Inferior Fijo de Acción */}
      {footer && <footer className="shrink-0 z-20">{footer}</footer>}
    </div>
  );
}
