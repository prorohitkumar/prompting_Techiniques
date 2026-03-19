import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useDarkMode } from "../../context/DarkModeContext";

export default function Modal({
  open,
  title,
  children,
  onClose,
  maxWidthClass = "max-w-2xl",
}) {
  const { darkMode } = useDarkMode();

  useEffect(() => {
    if (!open) return;

    document.body.style.overflow = "hidden";

    const onEsc = (e) => {
      if (e.key === "Escape") onClose?.();
    };

    window.addEventListener("keydown", onEsc);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onEsc);
    };
  }, [open, onClose]);

  const overlay = darkMode ? "bg-black/70" : "bg-black/50";

  const panel = darkMode
    ? "bg-[#0b1220] border-white/10 text-gray-100 shadow-2xl"
    : "bg-white border-gray-200 text-gray-900 shadow-xl";

  const closeBtn = darkMode
    ? "hover:bg-white/10 text-gray-300"
    : "hover:bg-gray-100 text-gray-600";

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[20000] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          {/* backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className={`absolute inset-0 ${overlay}`}
          />

          {/* modal */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className={`relative w-full ${maxWidthClass} rounded-2xl border ${panel}`}
          >
            {/* header */}
            {title && (
              <div
                className={`flex items-center justify-between px-6 py-4 border-b ${darkMode ? "border-white/10" : "border-gray-200"
                  }`}
              >
                <h2 className="text-lg font-semibold">{title}</h2>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${closeBtn}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* body */}
            <div className="max-h-[75vh] overflow-y-auto custom-scroll px-6 py-6">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}