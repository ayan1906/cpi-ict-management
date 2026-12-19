import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { modalBackdrop, modalPanel } from "../lib/motionVariants";

export default function AnimatedModal({
  open,
  onClose,
  maxWidthClass = "max-w-lg",
  children,
}) {
  useEffect(() => {
    if (!open || !onClose) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdrop}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            variants={modalPanel}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className={`max-h-[90vh] w-full overflow-y-auto ${maxWidthClass} rounded-xl border border-gray-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#0d1f30]`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
