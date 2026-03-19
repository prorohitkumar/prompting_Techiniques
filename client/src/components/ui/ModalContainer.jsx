import { motion } from "framer-motion";
import { X } from "lucide-react";
import AppNotification from "./AppNotification.jsx";
import Button from "./Button.jsx";
import CancelButton from "./CancelButton.jsx";

/**
 * Reusable modal wrapper with animation, notifications, and footer.
 * Props:
 *  open, onClose, title, darkMode
 *  children — modal body
 *  width, height — layout
 *  notification — { message, type }
 *  error — string
 *  footerButtons — array of button configs:
 *     [{ label, onClick, loading?, variant?: 'cancel' | 'primary' }]
 */
export default function ModalContainer({
  open,
  onClose,
  title,
  darkMode,
  children,
  width = "w-[92vw]",
  height = "h-full sm:max-h-[90vh]",
  notification,
  error,
  footerButtons = [],
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="absolute inset-0 pointer-events-auto" onClick={onClose} />
      <motion.div
        onClick={(e) => e.stopPropagation()}
        className={`relative sm:rounded-xl shadow-2xl overflow-hidden border flex flex-col ${width} ${height} ${darkMode ? "bg-[#16161a] border-gray-700" : "bg-white border-gray-200"}`}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ type: "spring", stiffness: 250, damping: 20 }}
      >
        {/* Header */}
        <div
          className={`flex justify-between items-center px-6 py-4 border-b flex-shrink-0 ${darkMode ? "border-gray-700" : "border-gray-200"}`}
        >
          <h2 className={darkMode ? "text-gray-100" : "text-gray-900"}>{title}</h2>
          <button
            onClick={onClose}
            className={`cursor-pointer ${darkMode ? "text-gray-400 hover:text-gray-200" : "text-gray-500 hover:text-gray-700"}`}
          >
            <X size={20} />
          </button>
        </div>

        {/* AppNotification */}
        {notification && (
          <div className="px-6 pt-3">
            <AppNotification
              message={notification.message}
              type={notification.type}
              duration={2200}
              onClose={notification.onClose}
            />
          </div>
        )}

        {/* Content (scrollable) */}
        <div className="flex-1 overflow-y-auto custom-scroll">
          <div className="p-6">{children}</div>
        </div>

        {/* Inline error (bottom, above footer) */}
        {error && (
          <div className="px-6 text-sm text-red-500 flex items-center py-2">
            {error}
          </div>
        )}

        {/* Footer (optional) */}
        {footerButtons.length > 0 && (
          <div
            className={`flex justify-end gap-3 p-6 border-t flex-shrink-0 ${darkMode ? "border-gray-700" : "border-gray-200"}`}
          >
            {footerButtons.map((btn, idx) =>
              btn.variant === "cancel" ? (
                <CancelButton key={idx} onClick={btn.onClick}>
                  {btn.label}
                </CancelButton>
              ) : (
                <Button key={idx} onClick={btn.onClick} loading={btn.loading}>
                  {btn.label}
                </Button>
              )
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
