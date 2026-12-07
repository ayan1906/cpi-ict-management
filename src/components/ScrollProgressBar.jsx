import { motion, useScroll, useSpring } from "motion/react";

export default function ScrollProgressBar({ className = "" }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 right-0 left-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#010737] via-sky-500 to-indigo-500 dark:from-sky-400 dark:via-indigo-400 dark:to-emerald-400 ${className}`}
    />
  );
}
