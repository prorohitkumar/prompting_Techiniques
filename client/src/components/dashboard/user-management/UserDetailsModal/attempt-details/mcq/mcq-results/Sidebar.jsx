import { useState, useEffect, useRef } from "react";
import {
  X,
  Menu,
  CheckCircle2,
  XCircle,
  MinusCircle,
  FolderKanban,
  FileQuestion,
  ClipboardList,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import Shimmer from "../../../../../../ui/Shimmer.jsx";

const QuestionSidebar = ({
  modalMode,
  questions = [],
  loading = false,
  categories = [],
  darkMode,
  activeCategory,
  onSelectCategory,
  onRetake,
  onNextSection,
}) => {
  const [open, setOpen] = useState(false);
  const sidebarRef = useRef(null);

  // Close sidebar when clicking outside (mobile)
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  // Helper for smooth scroll to a question element
  const handleScrollToQuestion = (questionNum) => {
    const target = document.getElementById(`question-${questionNum}`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      setOpen(false); // auto-close sidebar on mobile after click
    }
  };

  const bg = darkMode ? "bg-[#0b0f1a]" : "bg-[#f8fafc]";
  const border = darkMode ? "border-gray-800" : "border-gray-300";

  // Hide entire sidebar if there's only one section (clean UI)
  const showCategories = Array.isArray(categories) && categories.length > 1;

  return (
    <>
      {/* Mobile Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm sm:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={`fixed sm:sticky left-0 top-0 sm:top-16 z-50 sm:z-10 
          ${modalMode ? 'h-[100vh]' : 'h-[100dvh]  sm:h-[calc(100dvh-4rem)]'} overflow-y-auto custom-scroll
          flex flex-col w-72 sm:w-64 border-r ${bg} ${border} p-4 
          transition-transform duration-300 ease-in-out
          ${open
            ? "translate-x-0 shadow-2xl"
            : "-translate-x-[110%] sm:translate-x-0"
          }
          rounded-r-lg sm:rounded-none`}
      >
        {/* Close (mobile) */}
        <button
          className={`absolute top-4 right-4 sm:hidden cursor-pointer ${darkMode
            ? "text-gray-400 hover:text-gray-200"
            : "text-gray-500 hover:text-gray-700"
            }`}
          onClick={() => setOpen(false)}
        >
          <X size={22} />
        </button>


        {/* Action Buttons Pinned here */}
        {!modalMode && (
          <div className="flex flex-col gap-2 mb-6 mt-2">
            <button
              onClick={onRetake}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md cursor-pointer bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 active:bg-blue-600 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <RotateCcw size={16} className="opacity-90" />
              <span>Retake Assessment</span>
            </button>
            <button
              onClick={onNextSection}
              className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-md text-xs font-bold transition-all border shadow-sm cursor-pointer
                ${darkMode
                  ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-400 hover:bg-emerald-600/30"
                  : "bg-emerald-100/50 border-emerald-200 text-emerald-700 hover:bg-emerald-200"
                }`}
            >
              <span className="text-left line-clamp-1">Next Section</span>
              <ArrowRight size={14} className="flex-shrink-0" />
            </button>
          </div>
        )}

        {/* Header */}
        {showCategories && (
          <>
            <div className="flex items-center gap-2 mb-4">
              <FolderKanban
                size={20}
                className={darkMode ? "text-blue-500" : "text-blue-600"}
              />
              <h2 className={`font-semibold text-lg ${darkMode ? "text-gray-100" : "text-gray-900"}`}>Categories</h2>
            </div>

            {/* Category Buttons */}
            <div className="flex flex-col gap-2 mb-4">
              {categories.length === 0 ? (
                <p className="text-sm text-gray-400">No categories</p>
              ) : (
                categories.map((s) => {
                  const active = activeCategory === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => onSelectCategory(active ? null : s.id)}
                      className={`w-full text-left px-4 py-3 rounded-md border transition cursor-pointer flex justify-between items-center transition-all duration-200 ${active
                        ? darkMode
                          ? "bg-blue-600/20 border-blue-500/50 text-blue-400"
                          : "bg-blue-100 border-blue-200 text-blue-700"
                        : darkMode
                          ? "bg-gray-900 border-gray-700 text-gray-400 hover:bg-gray-800 hover:text-gray-300"
                          : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                        }`}
                    >
                      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                        <span className="truncate font-medium text-sm">
                          {s.name}
                        </span>
                      </div>
                      <span className="text-xs font-bold shrink-0 ml-2">
                        {s.score}%
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* Questions */}
        <div className="flex items-center gap-2 mb-2 mt-3">
          <ClipboardList
            size={20}
            className={darkMode ? "text-blue-500/80" : "text-blue-600"}
          />
          <h3 className={`font-semibold text-lg ${darkMode ? "text-gray-100" : "text-gray-900"}`}>Question Review</h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {loading ? (
            // shimmer placeholders while loading
            <>
              {[...Array(8)].map((_, i) => (
                <Shimmer
                  key={i}
                  className="h-9 w-10 rounded-md"
                  style={{ borderRadius: "6px" }}
                />
              ))}
            </>
          ) : questions.length === 0 ? (
            <div className="flex flex-col items-center justify-center w-full h-64">
              <FileQuestion size={24} className="mb-1" />
              <span className="text-xs text-gray-400">No Questions</span>
            </div>
          ) : (
            questions.map((q, idx) => {
              const qNum = q.questionNum ?? q.index ?? idx + 1;
              let icon, color, bg;

              if (q.isCorrect === true) {
                icon = <CheckCircle2 size={12} />;
                color = "text-emerald-500";
                bg = darkMode
                  ? "bg-emerald-500/10 border-emerald-500/40"
                  : "bg-emerald-50 border-emerald-200";
              } else if (q.isCorrect === false) {
                icon = <XCircle size={12} />;
                color = "text-red-500";
                bg = darkMode
                  ? "bg-red-500/10 border-red-500/40"
                  : "bg-red-50 border-red-200";
              } else {
                icon = <MinusCircle size={12} />;
                color = "text-gray-500";
                bg = darkMode
                  ? "bg-gray-800 border-gray-700"
                  : "bg-gray-50 border-gray-300";
              }

              return (
                <div
                  key={qNum}
                  title={`Question ${idx + 1}`}
                  onClick={() => handleScrollToQuestion(qNum)}
                  className={`flex items-center justify-center gap-1 rounded-md font-semibold text-xs py-2 px-2 border ${color} ${bg} cursor-pointer transition-all hover:scale-[1.03]`}
                >
                  {icon}
                  <span className="ml-0.5">{`Q${idx + 1}`}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Floating toggle for mobile */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className={`fixed bottom-5 left-5 sm:hidden z-50 cursor-pointer p-3 rounded-full shadow-lg
            ${darkMode ? "bg-blue-600 text-white" : "bg-blue-600 text-white"}
            hover:scale-105 active:scale-95 transition-all`}
        >
          <Menu size={22} />
        </button>
      )}
    </>
  );
};

export default QuestionSidebar;
