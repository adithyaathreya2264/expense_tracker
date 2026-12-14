/**
 * Centralized motion config for AeroSpend.
 * Import these variants rather than defining them inline across components.
 * All durations are in the 150–400ms range for snappy, premium feel.
 */

import type { Variants } from "framer-motion"

// ---------------------------------------------------------------------------
// Spring configs
// ---------------------------------------------------------------------------

export const springs = {
  /** Fast modal/overlay entrance */
  snappy: { type: "spring", stiffness: 380, damping: 30 } as const,
  /** Smooth card/list entrance */
  smooth: { type: "spring", stiffness: 260, damping: 26 } as const,
  /** Very gentle for progress bars */
  gentle: { type: "spring", stiffness: 180, damping: 24 } as const,
}

// ---------------------------------------------------------------------------
// Easing curves
// ---------------------------------------------------------------------------

/** Expo-out: fast start, graceful deceleration */
export const expoOut: [number, number, number, number] = [0.22, 1, 0.36, 1]

/** Standard ease-out */
export const easeOut: [number, number, number, number] = [0.16, 1, 0.3, 1]

// ---------------------------------------------------------------------------
// Page / card entrance
// ---------------------------------------------------------------------------

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: expoOut },
  },
}

// ---------------------------------------------------------------------------
// Stagger list containers and items
// ---------------------------------------------------------------------------

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0,
    },
  },
}

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: springs.smooth,
  },
  exit: {
    opacity: 0,
    x: -16,
    transition: { duration: 0.15, ease: "easeIn" },
  },
}

// ---------------------------------------------------------------------------
// Modal / dialog
// ---------------------------------------------------------------------------

/** Desktop modal: scale + fade */
export const modalContentDesktop: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: -4 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: springs.snappy,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -4,
    transition: { duration: 0.15, ease: "easeIn" },
  },
}

/** Mobile bottom-sheet: slide up */
export const modalContentMobile: Variants = {
  hidden: { y: "100%", opacity: 0.6 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 280, damping: 28 },
  },
  exit: {
    y: "100%",
    opacity: 0,
    transition: { duration: 0.2, ease: "easeIn" },
  },
}

/** Overlay backdrop */
export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 0.5, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
}

// ---------------------------------------------------------------------------
// Confirmation / alert dialog
// ---------------------------------------------------------------------------

export const confirmDialogVariants: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: "spring", stiffness: 400, damping: 30 },
  },
  exit: {
    opacity: 0,
    scale: 0.94,
    transition: { duration: 0.12 },
  },
}

// ---------------------------------------------------------------------------
// Toast
// ---------------------------------------------------------------------------

export const toastVariants: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 400, damping: 28 },
  },
  exit: {
    opacity: 0,
    y: 10,
    scale: 0.95,
    transition: { duration: 0.15, ease: "easeIn" },
  },
}
