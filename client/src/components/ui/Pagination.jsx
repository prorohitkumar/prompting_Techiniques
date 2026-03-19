import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext";

function Pagination({ currentPage, totalPages, onPageChange }) {
  const { darkMode } = useDarkMode();

  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];
    let lastPage;

    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - delta && i <= currentPage + delta)
      ) {
        range.push(i);
      }
    }

    for (let i of range) {
      if (lastPage) {
        if (i - lastPage === 2) {
          rangeWithDots.push(lastPage + 1);
        } else if (i - lastPage > 2) {
          rangeWithDots.push("...");
        }
      }
      rangeWithDots.push(i);
      lastPage = i;
    }

    return rangeWithDots;
  };

  const buttonBase = `
  px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-colors duration-150 cursor-pointer
  border
  ${darkMode
      ? "bg-[#1e1f26] text-gray-200 border-gray-700 hover:bg-gray-700"
      : "bg-neutral-100 text-gray-800 border-gray-300 hover:bg-gray-200"
    }
`;

  const activeClass = darkMode
    ? "!bg-blue-500/70 !text-white !border-blue-500 hover:!bg-blue-500 hover:!text-white"
    : "!bg-blue-200/70 !text-blue-800 !border-blue-400 hover:!bg-blue-200 hover:!text-blue-900";

  const disabledClass = `
  opacity-50 cursor-not-allowed
  ${darkMode
      ? "bg-[#1e1f26] text-gray-500 border border-gray-700"
      : "bg-gray-100 text-gray-400 border border-gray-200"
    }
`;

  return (
    <div className="flex justify-center flex-wrap mt-4 gap-2 max-w-full">
      {/* Prev */}
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className={`${buttonBase} ${currentPage === 1 ? disabledClass : ""}`}
      >
        <ChevronLeft size={16} />
      </button>

      {/* Page Numbers */}
      {getPageNumbers().map((num, idx) =>
        num === "..." ? (
          <span
            key={`dots-${idx}`}
            className={`px-3 py-2 text-sm ${darkMode ? "text-gray-400" : "text-gray-400"
              } bg-transparent select-none`}
          >
            ...
          </span>
        ) : (
          <button
            type="button"
            key={num}
            onClick={() => onPageChange(num)}
            className={`${buttonBase} ${currentPage === num ? activeClass : ""
              }`}
          >
            {num}
          </button>
        )
      )}

      {/* Next */}
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={`${buttonBase} ${currentPage === totalPages ? disabledClass : ""
          }`}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

export default Pagination;
