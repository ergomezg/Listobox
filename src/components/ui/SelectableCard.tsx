"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle, ShieldWarning } from "@phosphor-icons/react";
import {
  MOTION_DURATION,
  MOTION_EASE,
  REDUCED_TRANSITION,
  useListoMotionReduced,
} from "@/lib/motion";

interface SelectableCardProps {
  selected: boolean;
  onSelect: () => void;
  variant:
    | "household"
    | "meals-count"
    | "allergen"
    | "cooking-time"
    | "delivery-day";
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badgeText?: string;
}

const BASE_COLOR_TRANSITION: React.CSSProperties = {
  transitionProperty: "background-color, color, opacity",
  transitionDuration: "var(--motion-duration-base)",
  transitionTimingFunction: "var(--motion-ease-standard)",
};

export function SelectableCard({
  selected,
  onSelect,
  variant,
  title,
  subtitle,
  icon,
  badgeText,
}: SelectableCardProps) {
  const reduced = useListoMotionReduced();

  if (variant === "household") {
    return (
      <button
        type="button"
        onClick={onSelect}
        style={BASE_COLOR_TRANSITION}
        className={`flex flex-col justify-between p-16 rounded-2xl text-left min-h-11 min-w-11 cursor-pointer ${
          selected
            ? "bg-deep-forest text-surface-white"
            : "bg-surface-white/15 text-deep-forest hover:bg-warm-sand/60"
        }`}
      >
        <div className="flex items-center justify-between gap-8 w-full">
          <span
            className={`text-subheading font-bold ${
              selected ? "text-surface-white" : "text-deep-forest"
            }`}
          >
            {title}
          </span>
          <AnimatePresence initial={false}>
            {selected && (
              <motion.span
                key="household-check"
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                transition={
                  reduced
                    ? REDUCED_TRANSITION
                    : {
                        duration: MOTION_DURATION.base,
                        ease: MOTION_EASE.gentle,
                      }
                }
                className="inline-flex shrink-0"
              >
                <CheckCircle
                  weight="fill"
                  size={20}
                  className="text-surface-white shrink-0"
                />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {subtitle && (
          <span
            className={`mt-6 text-caption ${
              selected ? "text-sage-mist" : "text-slate-gray"
            }`}
          >
            {subtitle}
          </span>
        )}
      </button>
    );
  }

  if (variant === "meals-count") {
    return (
      <button
        type="button"
        onClick={onSelect}
        style={BASE_COLOR_TRANSITION}
        className={`flex flex-col items-center justify-center py-14 px-12 rounded-2xl min-h-11 min-w-11 cursor-pointer ${
          selected
            ? "bg-deep-forest text-surface-white"
            : "bg-surface-white/15 text-deep-forest hover:bg-warm-sand/60"
        }`}
      >
        <span className="text-heading-sm font-extrabold">{title}</span>
        {subtitle && (
          <span
            className={`text-caption font-bold mt-2 ${
              selected ? "text-surface-white" : "text-deep-forest"
            }`}
          >
            {subtitle}
          </span>
        )}
      </button>
    );
  }

  if (variant === "allergen") {
    return (
      <button
        type="button"
        onClick={onSelect}
        style={BASE_COLOR_TRANSITION}
        className={`flex flex-col justify-between p-16 rounded-2xl text-left min-h-11 min-w-11 cursor-pointer ${
          selected
            ? "bg-deep-forest text-surface-white"
            : "bg-warm-sand text-deep-forest hover:opacity-95"
        }`}
      >
        <div className="flex items-center justify-between w-full mb-14">
          <span
            className={selected ? "text-surface-white" : "text-deep-forest"}
          >
            {icon}
          </span>
          <AnimatePresence mode="wait" initial={false}>
            {selected ? (
              <motion.span
                key="vetado"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={
                  reduced
                    ? REDUCED_TRANSITION
                    : {
                        duration: MOTION_DURATION.base,
                        ease: MOTION_EASE.standard,
                      }
                }
                className="inline-flex items-center gap-4 px-8 py-2 rounded-md bg-lime-glow text-forest-shadow text-micro font-extrabold uppercase"
              >
                <ShieldWarning weight="bold" size={12} />
                <span>{badgeText ?? "VETADO"}</span>
              </motion.span>
            ) : (
              <motion.span
                key="unselected-dot"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={
                  reduced
                    ? REDUCED_TRANSITION
                    : {
                        duration: MOTION_DURATION.base,
                        ease: MOTION_EASE.standard,
                      }
                }
                className="w-16 h-16 rounded-full bg-cream-canvas inline-block"
              />
            )}
          </AnimatePresence>
        </div>

        <div>
          <span
            className={`block text-body font-bold leading-tight ${
              selected ? "text-surface-white" : "text-deep-forest"
            }`}
          >
            {title}
          </span>
          {subtitle && (
            <span
              className={`block text-caption mt-4 ${
                selected ? "text-sage-mist" : "text-slate-gray"
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      </button>
    );
  }

  if (variant === "cooking-time") {
    return (
      <button
        type="button"
        onClick={onSelect}
        style={BASE_COLOR_TRANSITION}
        className={`flex flex-col justify-between p-16 rounded-2xl text-left min-h-11 min-w-11 cursor-pointer ${
          selected
            ? "bg-deep-forest text-surface-white"
            : "bg-warm-sand text-forest-shadow hover:opacity-95"
        }`}
      >
        <div className="flex items-center justify-between w-full mb-12">
          <span className={selected ? "text-lime-glow" : "text-deep-forest"}>
            {icon}
          </span>
          <span
            style={BASE_COLOR_TRANSITION}
            className={`w-12 h-12 rounded-full inline-block ${
              selected ? "bg-lime-glow" : "bg-cream-canvas"
            }`}
          />
        </div>
        <div>
          <span
            className={`block text-body font-bold ${
              selected ? "text-surface-white" : "text-forest-shadow"
            }`}
          >
            {title}
          </span>
          {subtitle && (
            <span
              className={`block text-caption mt-2 ${
                selected ? "text-sage-mist" : "text-slate-gray"
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      </button>
    );
  }

  // delivery-day
  return (
    <button
      type="button"
      onClick={onSelect}
      style={BASE_COLOR_TRANSITION}
      className={`flex flex-col justify-between p-12 rounded-lg text-left min-h-11 min-w-11 cursor-pointer ${
        selected
          ? "bg-deep-forest text-surface-white"
          : "bg-warm-sand text-forest-shadow hover:opacity-95"
      }`}
    >
      <div className="flex items-center gap-6">
        <span
          style={BASE_COLOR_TRANSITION}
          className={`w-8 h-8 rounded-full inline-block shrink-0 ${
            selected ? "bg-lime-glow" : "bg-slate-gray"
          }`}
        />
        <span
          className={`text-body-sm font-bold ${
            selected ? "text-surface-white" : "text-deep-forest"
          }`}
        >
          {title}
        </span>
      </div>
      {subtitle && (
        <span
          className={`text-caption mt-2 pl-14 ${
            selected ? "text-lime-glow font-bold" : "text-slate-gray"
          }`}
        >
          {subtitle}
        </span>
      )}
    </button>
  );
}
