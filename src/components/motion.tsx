"use client";

import { MotionConfig, motion, type HTMLMotionProps, type Transition, type Variants } from "motion/react";
import type { ReactNode } from "react";

/* Shared motion language for PassDown.
   Springs, not long easings. Short enters. Only transform + opacity. */

/** Snappy default for UI feedback (tabs, presses, small moves). */
export const spring: Transition = { type: "spring", stiffness: 520, damping: 38, mass: 0.7 };
/** Softer spring for content entering the page. */
export const softSpring: Transition = { type: "spring", stiffness: 300, damping: 30, mass: 0.8 };
/** Fast fade used for exits so they never hold up the next screen. */
export const quickFade: Transition = { duration: 0.12, ease: [0.4, 0, 1, 1] };

/** Wrap the app once: respects the OS "reduce motion" setting everywhere. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={softSpring}>
      {children}
    </MotionConfig>
  );
}

/** Parent of a staggered list. Children use `riseItem`. */
export const staggerList: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045, delayChildren: 0.02 } },
};

/** A list/card item that rises in, and shrinks away on removal. */
export const riseItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: softSpring },
  exit: { opacity: 0, scale: 0.97, transition: quickFade },
};

/** Button with a springy press. Styling comes from the .btn classes in globals.css. */
export function Button({ disabled, children, ...props }: HTMLMotionProps<"button">) {
  return (
    <motion.button
      {...props}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={spring}
    >
      {children}
    </motion.button>
  );
}

/** Fades + rises its content in on mount. */
export function FadeIn({
  children,
  delay = 0,
  className,
  y = 8,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...softSpring, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Animated "…" used while the AI is working. */
export function TypingDots({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1.5 rounded-full bg-current"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut", delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

/** Thin progress bar animated with scaleX (compositor-only). */
export function ProgressBar({ value, tone = "brand" }: { value: number; tone?: "brand" | "warning" }) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
      <motion.div
        className={`h-full w-full origin-left rounded-full ${tone === "warning" ? "bg-warning-600" : "bg-brand-500"}`}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped }}
        transition={softSpring}
      />
    </div>
  );
}

/** An error/notice line that animates in. */
export function Notice({
  children,
  tone = "danger",
}: {
  children: ReactNode;
  tone?: "danger" | "success" | "warning" | "neutral";
}) {
  const styles = {
    danger: "bg-danger-50 text-danger-700 border-danger-600/15",
    success: "bg-success-50 text-success-700 border-success-600/15",
    warning: "bg-warning-50 text-warning-700 border-warning-600/15",
    neutral: "bg-zinc-100 text-muted border-line",
  }[tone];
  return (
    <motion.div
      role={tone === "danger" ? "alert" : "status"}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: quickFade }}
      className={`rounded-xl border px-4 py-2.5 text-sm ${styles}`}
    >
      {children}
    </motion.div>
  );
}
