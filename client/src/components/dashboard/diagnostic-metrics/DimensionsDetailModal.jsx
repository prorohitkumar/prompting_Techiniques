import ReactDOM from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

const DimensionsDetailModal = ({ open, onClose, metric, darkMode }) => {
  if (!open || !metric) return null;

  return ReactDOM.createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* background overlay click */}
          <div
            className="absolute inset-0 pointer-events-auto"
            onClick={onClose}
          />

          {/* modal content */}
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 250, damping: 20 }}
            className={`relative rounded-xl shadow-2xl overflow-hidden border flex flex-col w-[90vw] max-w-2xl max-h-[85vh] ${darkMode
              ? "bg-[#16161a] border-gray-700 text-gray-100"
              : "bg-white border-gray-200 text-gray-900"
              }`}
          >
            {/* Header */}
            <div
              className={`flex justify-between items-center px-6 py-4 border-b flex-shrink-0 ${darkMode ? "border-gray-700" : "border-gray-200"
                }`}
            >
              <h2 className="text-lg font-semibold pr-4 break-words">
                {metric.name}
              </h2>

              <button
                onClick={onClose}
                className={`cursor-pointer ${darkMode
                  ? "text-gray-400 hover:text-gray-200"
                  : "text-gray-500 hover:text-gray-700"
                  }`}
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto custom-scroll">
              <div className="p-6 space-y-6">
                <div>
                  <h4
                    className={`text-xs font-bold uppercase tracking-wider mb-2 ${darkMode ? "text-gray-500" : "text-gray-400"
                      }`}
                  >
                    Dimension
                  </h4>

                  <p className="text-sm font-medium text-indigo-500">
                    {metric.dimensions}
                  </p>
                </div>

                <div>
                  <h4
                    className={`text-xs font-bold uppercase tracking-wider mb-2 ${darkMode ? "text-gray-500" : "text-gray-400"
                      }`}
                  >
                    Description
                  </h4>

                  <p
                    className={`text-sm leading-relaxed whitespace-pre-line ${darkMode ? "text-gray-300" : "text-gray-700"
                      }`}
                  >
                    {metric.description}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default DimensionsDetailModal;