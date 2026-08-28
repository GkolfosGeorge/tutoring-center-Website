"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

// Shared "fade + blur-in" scroll effect used across the public site (homepage
// sections, success-stories cards). Kept in one place so the timing/intensity
// can be retuned without touching each usage — keep it diakritiko
// (~0.8-1.2s), not showy.
const DURATION = 1;

const variants: Variants = {
  hidden: { opacity: 0, filter: "blur(8px)", y: 16 },
  visible: { opacity: 1, filter: "blur(0px)", y: 0 },
};

export default function ScrollReveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li";
}) {
  const MotionTag = as === "li" ? motion.li : motion.div;
  return (
    <MotionTag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
      variants={variants}
      transition={{ duration: DURATION, delay, ease: "easeOut" }}
    >
      {children}
    </MotionTag>
  );
}
