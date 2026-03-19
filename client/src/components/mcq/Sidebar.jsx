import { useState, useEffect, useRef } from "react";
import Shimmer from "../ui/Shimmer";
import {
  Menu,
  X,
  CheckCircle2,
  Circle,
  Folder,
  FolderOpen,
  ClipboardList,
  Send,
  FileQuestion,
  FolderKanban,
  ArrowRight,
} from "lucide-react";

const ExamSidebar = ({
  mcqs,
  answers,
  activeQuestion,
  darkMode,
  onSubmit,
  submitting,
  presentFolderIds, // now just folder names (strings)
  selectedFolder,
  setSelectedFolder,
  loading,
  onJump,
}) => {
  const [open, setOpen] = useState(false);
  const listRef = useRef(null);
  const sidebarRef = useRef(null);

  // Auto-scroll active question into view
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const activeBtn = list.querySelector(`[data-active="true"]`);
    if (activeBtn) {
      activeBtn.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "smooth",
      });
    }
  }, [activeQuestion]);

  // Close when clicking outside (mobile)
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const bg = darkMode ? "bg-[#0b0f1a]" : "bg-[#f8fafc]";
  const border = darkMode ? "border-gray-800" : "border-gray-300";

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm sm:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={`fixed sm:sticky left-0 top-0 sm:top-16 z-50 sm:z-10 h-[100dvh] sm:h-[calc(100dvh-4rem)]
          flex flex-col w-72 sm:w-64 border-r ${bg} ${border} px-4 pt-4 transition-transform duration-300 ease-in-out
          ${open ? "translate-x-0 shadow-2xl" : "-translate-x-[110%] sm:translate-x-0"}
          overflow-y-auto overflow-x-hidden custom-scroll`}
      >
        {/* Close (mobile only) */}
        <button
          className={`absolute top-4 right-4 sm:hidden cursor-pointer ${darkMode
            ? "text-gray-400 hover:text-gray-200"
            : "text-gray-500 hover:text-gray-700"
            }`}
          onClick={() => setOpen(false)}
        >
          <X size={22} />
        </button>

        {/* Jump Button Section */}
        <div className="mb-6 mt-2">
          <button
            onClick={onJump}
            className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-md text-xs font-bold transition-all border shadow-sm cursor-pointer
              ${darkMode
                ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-400 hover:bg-emerald-600/30"
                : "bg-emerald-100/50 border-emerald-200 text-emerald-700 hover:bg-emerald-200"
              }`}
          >
            <span className="text-left line-clamp-1">Next Section</span>
            <ArrowRight size={14} className="flex-shrink-0" />
          </button>
        </div>

        {/* Header: Category */}
        {presentFolderIds.length > 1 && (
          <>
            <div className="flex items-center gap-2 mb-3">
              <FolderKanban
                size={20}
                className={darkMode ? "text-blue-500/80" : "text-blue-600"}
              />
              <h2 className={`font-semibold text-lg ${darkMode ? "text-gray-100" : "text-gray-900"}`}>Categories</h2>
            </div>

            <div className="flex flex-col gap-2 mb-4">
              {presentFolderIds.map((folder) => {
                const isActive = folder.id === selectedFolder;

                return (
                  <button
                    key={folder.id}
                    onClick={() => {
                      if (!isActive) setSelectedFolder(folder.id);
                    }}
                    className={`w-full cursor-pointer text-left px-4 py-3 rounded-md border flex justify-between items-center transition-all duration-200 ${isActive
                      ? darkMode
                        ? "bg-blue-600/10 border-blue-500/50 text-blue-400"
                        : "bg-blue-50 border-blue-200 text-blue-700"
                      : darkMode
                        ? "bg-gray-900 border-gray-700 text-gray-400 hover:bg-gray-800 hover:text-gray-300"
                        : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      {isActive ? (
                        <FolderOpen size={18} className="text-blue-500 flex-shrink-0" />
                      ) : (
                        <Folder size={18} className="text-gray-400 flex-shrink-0" />
                      )}
                      <span className="text-sm font-medium line-clamp-1">{folder.name}</span>
                    </div>
                    {isActive && (
                      <span className={`text-[0.65rem] font-bold uppercase tracking-tight ${darkMode ? "text-blue-400" : "text-blue-600"}`}>
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Header: Questions */}
        <div className="flex items-center gap-2 mb-2 mt-3">
          <ClipboardList
            size={20}
            className={darkMode ? "text-blue-500/80" : "text-blue-600"}
          />
          <h3 className={`font-semibold text-lg ${darkMode ? "text-gray-100" : "text-gray-900"}`}>Questions</h3>
        </div>

        {/* Question list */}
        <div ref={listRef} className="flex flex-wrap gap-2 mb-4 pr-1">
          {loading ? (
            <>
              {[...Array(8)].map((_, i) => (
                <Shimmer
                  key={i}
                  className="h-9 w-10 rounded-md"
                  style={{ borderRadius: "6px" }}
                />
              ))}
            </>
          ) : mcqs.length === 0 ? (
            // no questions
            <div className="flex flex-col items-center justify-center w-full text-center py-8 px-2">
              <FileQuestion
                size={40}
                className={darkMode ? "text-gray-500" : "text-gray-400"}
              />
              <p
                className={`text-sm font-medium ${darkMode ? "text-gray-400" : "text-gray-600"
                  }`}
              >
                No questions available yet.
              </p>
            </div>
          ) : (
            // questions
            mcqs.map((q, i) => {
              const answered = answers[q._id]?.length > 0;
              const active = activeQuestion === i;

              const bgColor = active
                ? darkMode
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                  : "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                : answered
                  ? darkMode
                    ? "bg-emerald-500/10 border border-emerald-500/40 text-emerald-400"
                    : "bg-emerald-50 border border-emerald-200 text-emerald-700"
                  : darkMode
                    ? "bg-gray-900 border border-gray-800 text-gray-400 hover:border-gray-700 hover:bg-gray-800"
                    : "bg-white border border-gray-300 text-gray-500 hover:bg-gray-50 hover:border-gray-400";

              return (
                <button
                  key={q._id}
                  data-active={active ? "true" : "false"}
                  onClick={() => {
                    const el = document.getElementById(`question-${q._id}`);
                    if (el)
                      el.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                    if (window.innerWidth < 640) setOpen(false);
                  }}
                  className={`h-10 min-w-[2.5rem] cursor-pointer flex items-center justify-center rounded-lg text-xs font-bold transition-all duration-200 active:scale-95 ${bgColor}`}
                  title={`Question ${i + 1}`}
                >
                  {answered ? (
                    <CheckCircle2 size={12} className="flex-shrink-0" />
                  ) : (
                    <Circle size={12} className="flex-shrink-0" />
                  )}
                  <span className="ml-1">{i + 1}</span>
                </button>
              );
            })
          )}
        </div>

        {/* Submit Button (sticky at sidebar bottom) */}
        <div
          className={`sticky bottom-0 left-0 w-full p-4 mt-auto z-20
            ${darkMode ? "bg-[#0b0f1a]/90" : "bg-[#f8fafc]/90"} backdrop-blur-sm`}
        >
          <button
            onClick={onSubmit}
            disabled={submitting || mcqs.length === 0}
            className={`w-full cursor-pointer px-6 py-2.5 rounded-md font-semibold transition text-sm flex items-center justify-center gap-2
      ${darkMode
                ? "bg-blue-600 text-white hover:bg-blue-500"
                : "bg-blue-500 text-white hover:bg-blue-600"
              }`}
          >
            <Send size={16} />
            {submitting ? "Submitting..." : "Submit All"}
          </button>
        </div>
      </div>

      {/* Floating toggle (mobile only) */}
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

export default ExamSidebar;
