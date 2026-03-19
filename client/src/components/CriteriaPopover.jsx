import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useDarkMode } from "../context/DarkModeContext";

export default function CriteriaPopover({ label, criteriaKey, description, children }) {
  const [show, setShow] = useState(false);
  const { darkMode } = useDarkMode();
  const [triggerRef, setTriggerRef] = useState(null);
  const [coords, setCoords] = useState({ left: 0, bottom: 0 });

  const outerBoxClass = darkMode
    ? "bg-[#000] border border-gray-700 text-white"
    : "bg-white border border-gray-400 text-black";

  const arrowClass = darkMode
    ? "bg-[#000] border-t border-l border-gray-700"
    : "bg-white border-t border-l border-gray-400";

  const innerBoxClass = darkMode ? "bg-black text-white" : "bg-white text-black";

  function handleShow() {
    setShow(true);
    if (triggerRef) {
      const rect = triggerRef.getBoundingClientRect();
      setCoords({
        left: rect.left + rect.width / 2,
        bottom: window.innerHeight - rect.bottom + rect.height * 1,
      });
    }
  }

  function handleHide() {
    setShow(false);
  }

  useEffect(() => {
    if (!show) return;
    function handleTouchOutside(e) {
      if (triggerRef && !triggerRef.contains(e.target)) setShow(false);
    }
    document.addEventListener("touchstart", handleTouchOutside, { passive: true });
    return () => document.removeEventListener("touchstart", handleTouchOutside);
  }, [show, triggerRef]);

  return (
    <span
      className="inline-block align-middle"
      ref={setTriggerRef}
      onMouseEnter={handleShow}
      onMouseLeave={handleHide}
      onFocus={handleShow}
      onBlur={handleHide}
    >
      {children}

      {show && triggerRef &&
        createPortal(
          <div
            className="fixed z-[10110]"
            style={{
              left: coords.left,
              bottom: coords.bottom,
              transform: "translateX(-50%)",
              pointerEvents: "none",
            }}
          >
            <div
              className={`relative rounded-lg shadow-lg z-10 ${outerBoxClass}`}
              style={{ pointerEvents: "auto" }}
            >
              <div className={`relative rounded-md w-[230px] p-2 z-20 ${innerBoxClass}`}>
                <div className="font-semibold mb-1">{label}</div>
                <div className="text-xs leading-snug">
                  {description || "No description available"}
                </div>
              </div>

              <div
                className={`absolute left-1/2 -translate-x-1/2 translate-y-1/2 w-3 h-3 rotate-225 z-19 ${arrowClass}`}
                style={{ bottom: 0 }}
              />
            </div>
          </div>,
          document.body
        )}
    </span>
  );
}
