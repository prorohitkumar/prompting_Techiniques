import { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import { ChevronUp, ChevronDown, ChevronsUp, ChevronsDown } from "lucide-react";
import Button from "../../ui/Button";
import CancelButton from "../../ui/CancelButton";
import ModalContainer from "../../ui/ModalContainer";
import AppNotification from "../../ui/AppNotification";
import api from "../../../services/api";

const PositionInput = ({ index, total, onMove, darkMode }) => {
  const [val, setVal] = useState(index + 1);

  useEffect(() => {
    setVal(index + 1);
  }, [index]);

  const commit = () => {
    let num = parseInt(val, 10);
    if (!isNaN(num) && num !== index + 1) {
      onMove(index, num);
    } else {
      setVal(index + 1); // reset on invalid or no change
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className={`text-xs font-medium ${darkMode ? "text-gray-400" : "text-gray-500"}`}>Pos:</span>
      <input
        type="number"
        value={val}
        min={1}
        max={total}
        onChange={(e) => setVal(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className={`w-14 text-center rounded border px-1 py-1 text-sm font-semibold focus:outline-none focus:ring-1 ${
          darkMode
            ? "bg-gray-800 border-gray-600 text-gray-200 focus:ring-cyan-500"
            : "bg-white border-gray-300 text-gray-800 focus:ring-cyan-500"
        }`}
      />
    </div>
  );
};

const ReorderModal = ({
  isOpen,
  onClose,
  onRefresh,
  items: initialItems,
  type, // 'mcq', 'subjectivequestion', 'level'
  darkMode,
  endpoint,
}) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (isOpen && initialItems) {
      // Sort items by current order before showing
      const sorted = [...initialItems].sort((a, b) => {
        const numA = a.questionNum ?? a.levelNum ?? 0;
        const numB = b.questionNum ?? b.levelNum ?? 0;
        return numA - numB;
      });
      setItems(sorted);
    }
  }, [isOpen, initialItems]);

  const handleSaveOrder = async () => {
    setLoading(true);
    setNotification(null);

    const orders = items.map((item, index) => ({
      id: item._id,
      [type === "level" ? "levelNum" : "questionNum"]: index + 1,
    }));

    try {
      await api.post(endpoint, { orders });
      setNotification({
        message: "Order updated successfully!",
        type: "success",
      });
      setTimeout(() => {
        onRefresh?.();
        onClose?.();
      }, 1200);
    } catch (err) {
      console.error("Failed to reorder items:", err);
      setNotification({
        message: err.response?.data?.error || "Failed to update order",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMove = (currentIndex, newPosition) => {
    let newIndex = newPosition - 1;
    if (newIndex < 0) newIndex = 0;
    if (newIndex >= items.length) newIndex = items.length - 1;

    if (newIndex === currentIndex) return;

    const newItems = [...items];
    const [movedItem] = newItems.splice(currentIndex, 1);
    newItems.splice(newIndex, 0, movedItem);
    setItems(newItems);
  };

  if (!isOpen) return null;

  const getTitle = (item) => {
    if (type === "level") return item.levelName;
    return item.question || `Question ${item.questionNum}`;
  };

  return ReactDOM.createPortal(
    <ModalContainer
      open={isOpen}
      onClose={onClose}
      title="Reorder Items"
      darkMode={darkMode}
      width="max-w-4xl w-full"
      footerButtons={[
        {
          label: "Cancel",
          onClick: onClose,
          variant: "cancel",
        },
        {
          label: "Save Order",
          onClick: handleSaveOrder,
          loading: loading,
        },
      ]}
    >
      {notification && (
        <AppNotification
          {...notification}
          duration={1500}
          onClose={() => setNotification(null)}
        />
      )}

      <div className="flex flex-col gap-6 p-1">
        <p className={`text-sm opacity-80 leading-relaxed ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
          Change the order by manually setting the position number, or use the quick action buttons to move items up, down, to the top, or to the bottom. Changes will be saved permanently once you click <strong>Save Order</strong>.
        </p>

        <div className="flex flex-col gap-3">
          {items.map((item, index) => (
            <div
              key={item._id}
              className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border transition-colors duration-200 ${
                darkMode
                  ? "bg-gray-800/40 border-gray-700/50 text-gray-200 hover:bg-gray-800 hover:border-cyan-500/30 shadow-sm"
                  : "bg-white border-gray-200 text-gray-800 hover:bg-gray-50 hover:border-cyan-200 shadow-sm"
              }`}
            >
              <div className="flex items-center gap-4 flex-grow truncate">
                <div
                  className={`flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl text-sm font-bold shadow-inner ${
                    darkMode ? "bg-gray-700/80 text-cyan-400" : "bg-cyan-50 text-cyan-700"
                  }`}
                >
                  {index + 1}
                </div>

                <div className="flex-grow truncate text-sm sm:text-base font-semibold tracking-tight">
                  {getTitle(item)}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-6 flex-shrink-0 mt-2 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-gray-700/20">
                <PositionInput
                  index={index}
                  total={items.length}
                  onMove={handleMove}
                  darkMode={darkMode}
                />

                <div className="flex items-center gap-1">
                  <button
                    disabled={index === 0}
                    onClick={() => handleMove(index, 1)}
                    className={`p-1.5 rounded transition-colors ${
                      index === 0
                        ? darkMode
                          ? "text-gray-600 cursor-not-allowed"
                          : "text-gray-300 cursor-not-allowed"
                        : darkMode
                        ? "text-gray-400 hover:text-cyan-400 hover:bg-gray-700"
                        : "text-gray-500 hover:text-cyan-600 hover:bg-gray-100"
                    }`}
                    title="Move to Top"
                  >
                    <ChevronsUp size={16} />
                  </button>
                  <button
                    disabled={index === 0}
                    onClick={() => handleMove(index, index)}
                    className={`p-1.5 rounded transition-colors ${
                      index === 0
                        ? darkMode
                          ? "text-gray-600 cursor-not-allowed"
                          : "text-gray-300 cursor-not-allowed"
                        : darkMode
                        ? "text-gray-400 hover:text-cyan-400 hover:bg-gray-700"
                        : "text-gray-500 hover:text-cyan-600 hover:bg-gray-100"
                    }`}
                    title="Move Up"
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    disabled={index === items.length - 1}
                    onClick={() => handleMove(index, index + 2)}
                    className={`p-1.5 rounded transition-colors ${
                      index === items.length - 1
                        ? darkMode
                          ? "text-gray-600 cursor-not-allowed"
                          : "text-gray-300 cursor-not-allowed"
                        : darkMode
                        ? "text-gray-400 hover:text-cyan-400 hover:bg-gray-700"
                        : "text-gray-500 hover:text-cyan-600 hover:bg-gray-100"
                    }`}
                    title="Move Down"
                  >
                    <ChevronDown size={16} />
                  </button>
                  <button
                    disabled={index === items.length - 1}
                    onClick={() => handleMove(index, items.length)}
                    className={`p-1.5 rounded transition-colors ${
                      index === items.length - 1
                        ? darkMode
                          ? "text-gray-600 cursor-not-allowed"
                          : "text-gray-300 cursor-not-allowed"
                        : darkMode
                        ? "text-gray-400 hover:text-cyan-400 hover:bg-gray-700"
                        : "text-gray-500 hover:text-cyan-600 hover:bg-gray-100"
                    }`}
                    title="Move to Bottom"
                  >
                    <ChevronsDown size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalContainer>,
    document.body
  );
};

export default ReorderModal;
