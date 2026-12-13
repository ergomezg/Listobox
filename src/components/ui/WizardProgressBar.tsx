"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { ShieldCheck } from "@phosphor-icons/react";
import {
  MOTION_DURATION,
  MOTION_EASE,
  REDUCED_TRANSITION,
  useListoMotionReduced,
} from "@/lib/motion";

let lastTrackedWizardStep = 1;

interface WizardProgressBarProps {
  currentStep: 1 | 2 | 3 | 4;
  totalSteps?: number;
  label?: string;
  className?: string;
  onStepSelect?: (step: 1 | 2 | 3 | 4) => void;
}

export function WizardProgressBar({
  currentStep,
  totalSteps = 4,
  label = "Diseña tu semana",
  className = "",
  onStepSelect,
}: WizardProgressBarProps) {
  const reduced = useListoMotionReduced();
  const initialStepRef = useRef(lastTrackedWizardStep);

  useEffect(() => {
    lastTrackedWizardStep = currentStep;
  }, [currentStep]);

  const fromPercent = `${(initialStepRef.current / totalSteps) * 100}%`;
  const targetPercent = `${(currentStep / totalSteps) * 100}%`;

  return (
    <div className={`bg-sage-mist px-16 py-12 ${className}`}>
      <div className="flex items-center justify-between mb-8">
        <div className="inline-flex items-center gap-6 text-deep-forest text-body-sm font-bold">
          <ShieldCheck weight="regular" size={16} />
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-4">
          <motion.span
            key={currentStep}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={
              reduced
                ? REDUCED_TRANSITION
                : {
                    duration: MOTION_DURATION.moderate,
                    ease: MOTION_EASE.standard,
                  }
            }
            className="text-deep-forest text-body-sm font-bold"
          >
            Paso {currentStep} de {totalSteps}
          </motion.span>
        </div>
      </div>

      {/* Progress Bar Track with Interactive Step Segments (>= 44x44px touch targets) */}
      <div className="relative w-full h-8 bg-warm-sand rounded-full overflow-hidden">
        <motion.div
          initial={
            reduced ? { width: targetPercent, opacity: 0.7 } : { width: fromPercent }
          }
          animate={
            reduced ? { width: targetPercent, opacity: 1 } : { width: targetPercent }
          }
          transition={
            reduced
              ? REDUCED_TRANSITION
              : {
                  duration: MOTION_DURATION.moderate,
                  ease: MOTION_EASE.standard,
                }
          }
          className="h-full bg-deep-forest rounded-full"
        />
        {onStepSelect && (
          <div className="absolute -top-18 left-0 right-0 h-44 grid grid-cols-4">
            {([1, 2, 3, 4] as const).map((stepNum) => (
              <button
                key={stepNum}
                type="button"
                onClick={() => onStepSelect(stepNum)}
                className="min-h-11 min-w-11 h-44 w-full cursor-pointer"
                aria-label={`Ir al Paso ${stepNum} de ${totalSteps}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
