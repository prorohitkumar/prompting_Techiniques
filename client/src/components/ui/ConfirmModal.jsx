import { motion, AnimatePresence } from "framer-motion";
import ReactDOM from "react-dom";
import { themeColors } from "../../constant/themeColors.js";
import CancelButton from "./CancelButton.jsx";
import { X, Trash2 } from "lucide-react";

/**
 * Reusable confirmation modal with blurred background and theme support.
 * Mobile-friendly but keeps compact button layout (no full-width buttons).
 */
export default function ConfirmModal({
    open,
    onClose,
    onConfirm,
    title = "Confirm",
    message = "Are you sure?",
    confirmText = "Confirm",
    cancelText = "Cancel",
    darkMode = false,
}) {
    const modalBg = themeColors.modal[darkMode ? "dark" : "light"];
    const closeBtn = themeColors.closeBtn[darkMode ? "dark" : "light"];
    const btnBg = themeColors.btnBg[darkMode ? "dark" : "light"];

    const dangerBtn = darkMode
        ? "bg-red-700 text-white border-red-500 hover:bg-red-800"
        : "bg-red-600 text-white border-red-600 hover:bg-red-700";

    const adminBtn = darkMode
        ? "bg-blue-700 text-white border-blue-500 hover:bg-blue-800 transition duration-200"
        : "bg-blue-600 text-white border-blue-400 hover:bg-blue-700 transition duration-200";

    const isDelete = /^deleting\.*$|^delete$/i.test(confirmText.trim());

    const btnCancelBg = darkMode
        ? "border-gray-600 bg-transparent text-gray-300 hover:bg-gray-700 transition duration-200"
        : "border-gray-400 bg-transparent text-gray-500 hover:bg-gray-200 transition duration-200";

    return ReactDOM.createPortal(
        <AnimatePresence>
            {open && (
                <motion.div
                    className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6"
                    exit={{ opacity: 0 }}
                >
                    {/* Blurred background */}
                    <motion.div
                        className="absolute inset-0 z-[1000] bg-black/40 backdrop-blur-sm"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                    />

                    {/* Modal box */}
                    <motion.div
                        className={`relative z-[1001] w-full max-w-sm sm:max-w-md mx-auto rounded-xl border p-5 sm:p-6 shadow-lg ${modalBg}`}
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    >
                        <button
                            className={`absolute top-3 right-3 text-xl sm:text-2xl ${closeBtn}`}
                            onClick={onClose}
                            aria-label="Close"
                            type="button"
                        >
                            <X size={20} />
                        </button>

                        <div className="flex items-center gap-2 mb-3 justify-center sm:justify-start">
                            {isDelete && (
                                <Trash2 className={`w-5 h-5 ${darkMode ? "text-rose-400" : "text-rose-600"}`} />
                            )}
                            <h2 className="text-lg sm:text-xl font-bold text-center sm:text-left break-words">
                                {title}
                            </h2>
                        </div>
                        <p className="mb-6 text-sm sm:text-base text-center sm:text-left break-words leading-relaxed">
                            {message}
                        </p>

                        {/* Buttons: keep inline, just make spacing flexible */}
                        <div className="flex flex-wrap gap-3 justify-center sm:justify-end">
                            <button
                                className={`px-4 py-2 rounded font-semibold border ${isDelete ? dangerBtn : adminBtn} cursor-pointer`}
                                onClick={onConfirm}
                                type="button"
                            >
                                {confirmText}
                            </button>
                            <CancelButton
                                onClick={onClose}
                                className={btnCancelBg}
                            />
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
