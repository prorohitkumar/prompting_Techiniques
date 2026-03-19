
import { useDarkMode } from "../../context/DarkModeContext";

const CustomScroll = ({ className = "", style = {}, children, ...props }) => {
  const { darkMode } = useDarkMode();
  const thumbColor = darkMode ? "#4b5563" : "#cbd5e1"; // dark: gray-600, light: slate-300
  return (
    <div
      className={`custom-scroll ${className}`}
      style={style}
      {...props}
    >
      <style>{`
        .custom-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scroll::-webkit-scrollbar-thumb {
          background-color: ${thumbColor};
          border-radius: 4px;
        }
        .custom-scroll::-webkit-scrollbar-thumb:hover {
          background-color: ${thumbColor};
        }
        .custom-scroll {
          scrollbar-width: thin;
          scrollbar-color: ${thumbColor} transparent;
        }
      `}</style>
      {children}
    </div>
  );
};

export default CustomScroll;
