import { useState, useEffect, useRef } from "react";
import {
  Menu,
  X,
  Folder,
  FolderOpen,
  FolderKanban,
  ClipboardList,
  CheckCircle2,
  Circle,
  FileQuestion,
  ArrowRight,
} from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext.jsx";
import Shimmer from "../ui/Shimmer.jsx";

const SubjectiveSidebar = ({
  userObj,
  groupedQuestions,
  folderNames,
  selectedFolder,
  setSelectedFolder,
  completed,
  selectedQuestion,
  setSelectedQuestion,
  loading,
  attemptsInfo,
  onJump,
}) => {
  const { darkMode } = useDarkMode();
  const [open, setOpen] = useState(false);
  const sidebarRef = useRef(null);
  const listRef = useRef(null);

  // scroll active question into view
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const activeEl = list.querySelector(`[data-active="true"]`);
    if (activeEl) {
      activeEl.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "smooth",
      });
    }
  }, [selectedQuestion]);

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const handleClick = (e) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  // Auto-select the first category and its first question by default
  useEffect(() => {
    if (!loading && folderNames.length > 0) {
      const firstFolder = folderNames[0];
      const firstQuestion = groupedQuestions[firstFolder]?.[0];

      if (!selectedFolder) {
        setSelectedFolder(firstFolder);
      }

      if (!selectedQuestion && firstQuestion) {
        setSelectedQuestion(firstQuestion);
      }
    }
  }, [loading, folderNames, groupedQuestions, selectedFolder, selectedQuestion]);

  // when category changes, auto-select its first question
  useEffect(() => {
    if (selectedFolder && groupedQuestions[selectedFolder]) {
      const firstQuestion = groupedQuestions[selectedFolder][0];
      if (firstQuestion) {
        setSelectedQuestion(firstQuestion);
      }
    }
  }, [selectedFolder, groupedQuestions]);

  const bg = darkMode ? "bg-[#0b0f1a]" : "bg-[#f8fafc]";
  const border = darkMode ? "border-gray-800" : "border-gray-300";

  return (
    <>
      {/* Overlay (mobile) */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm sm:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={`fixed sm:sticky left-0 top-0 sm:top-[4rem] z-50 sm:z-10 h-[100dvh] sm:h-[calc(100dvh-4rem)]
        flex flex-col w-[18rem] sm:w-72 border-r ${bg} ${border} px-4 pt-5 pb-20 transition-transform duration-300 ease-in-out
        ${open ? "translate-x-0 shadow-xl" : "-translate-x-[110%] sm:translate-x-0"}
        sm:rounded-none overflow-y-auto overflow-x-hidden custom-scroll`}
      >
        {/* Close button (mobile only) */}
        <button
          className={`absolute top-4 right-4 sm:hidden cursor-pointer ${darkMode
            ? "text-gray-400 hover:text-gray-200"
            : "text-gray-500 hover:text-gray-700"
            }`}
          onClick={() => setOpen(false)}
        >
          <X size={22} />
        </button>

        {/* CATEGORY HEADER */}
        {folderNames.length > 1 && (
          <>
            <div className="flex items-center gap-2 mb-3">
              <FolderKanban
                size={20}
                className={darkMode ? "text-blue-500/80" : "text-blue-600"}
              />
              <h2 className={`font-semibold text-lg ${darkMode ? "text-slate-200" : "text-slate-900"}`}>Categories</h2>
            </div>

            <div className="flex flex-col gap-2 mb-8">
              {folderNames.map((fname, i) => {
                const active = fname === selectedFolder;
                return (
                  <button
                    key={fname}
                    onClick={() => setSelectedFolder(fname)}
                    className={`w-full cursor-pointer text-left px-4 py-3 rounded-md border flex justify-between items-center transition-all duration-200 ${active
                      ? darkMode
                        ? "bg-blue-600/10 border-blue-500/50 text-blue-400"
                        : "bg-blue-50 border-blue-200 text-blue-700"
                      : darkMode
                        ? "bg-gray-900 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-300"
                        : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      {active ? (
                        <FolderOpen size={16} className="text-blue-500" />
                      ) : (
                        <Folder size={16} className="text-gray-400" />
                      )}
                      <span className="text-sm font-medium line-clamp-1">
                        {fname}
                      </span>
                    </div>
                    {active && (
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

        {/* QUESTION HEADER */}
        <div className="flex items-center gap-2 mb-2 mt-3">
          <ClipboardList
            size={20}
            className={darkMode ? "text-blue-500/80" : "text-blue-600"}
          />
          <h3 className={`font-semibold text-lg ${darkMode ? "text-slate-200" : "text-slate-900"}`}>Questions</h3>
        </div>

        {/* QUESTIONS */}
        <div ref={listRef} className="flex flex-col gap-3">
          {loading ? (
            [...Array(6)].map((_, i) => (
              <Shimmer key={i} className="h-20 w-full rounded-lg" />
            ))
          ) : (groupedQuestions[selectedFolder] || []).length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <FileQuestion
                size={40}
                className={darkMode ? "text-gray-500" : "text-gray-400"}
              />
              <p
                className={`text-sm font-medium ${darkMode ? "text-gray-400" : "text-gray-600"
                  }`}
              >
                No questions found
              </p>
            </div>
          ) : (
            (groupedQuestions[selectedFolder] || []).map((q) => {
              const done = completed.includes(q._id);
              const active = selectedQuestion?._id === q._id;
              const isSuperAdmin = userObj?.role && userObj.role.toLowerCase() === '5up3radm1n';

              const base =
                "p-4 rounded-md border cursor-pointer transition-all duration-200 text-left relative overflow-hidden group";
              const style = active
                ? darkMode
                  ? "border-blue-500/50 bg-blue-500/15"
                  : "border-blue-400 bg-blue-200/50 shadow-sm"
                : done
                  ? darkMode
                    ? "border-emerald-500 bg-emerald-900/60"
                    : "border-emerald-300 bg-emerald-100"
                  : darkMode
                    ? "border-gray-700 bg-gray-900/40 hover:border-gray-700 hover:bg-gray-900/60"
                    : "border-gray-400 bg-white hover:border-gray-400 hover:bg-gray-50";

              return (
                <div
                  key={q._id}
                  data-active={active ? "true" : "false"}
                  onClick={() => {
                    setSelectedQuestion(q);
                    if (window.innerWidth < 640) setOpen(false);
                  }}
                  className={`${base} ${style}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[0.7rem] font-semibold flex items-center gap-2 ${active ? 'text-blue-500' : (darkMode ? 'text-gray-500' : 'text-gray-500')}`}>
                      <Circle
                        size={10}
                        strokeWidth={active ? 3 : 2}
                        className={
                          done
                            ? "text-emerald-500"
                            : active
                              ? "text-blue-500"
                              : darkMode
                                ? "text-gray-700"
                                : "text-gray-300"
                        }
                      />
                      Question {q.questionNum}
                    </span>

                    {done && (
                      <CheckCircle2
                        size={14}
                        className="text-emerald-500"
                      />
                    )}
                  </div>

                  {/* QUESTION TEXT */}
                  <p
                    className={`text-xs line-clamp-2 leading-relaxed font-medium transition-colors ${darkMode
                      ? done
                        ? "text-gray-500"
                        : active ? "text-gray-200" : "text-gray-400"
                      : done
                        ? "text-gray-400"
                        : active ? "text-gray-900" : "text-gray-600"
                      }`}
                  >
                    {q.question}
                  </p>

                  {attemptsInfo?.[q._id] && !isSuperAdmin && (
                    <div className="mt-3 flex items-center justify-between text-[0.65rem] font-medium border-t border-gray-800/20 pt-2 opacity-60">
                      <span className={darkMode ? "text-gray-500" : "text-gray-400"}>Score tracking</span>
                      <span className={darkMode ? "text-gray-300" : "text-gray-600"}>
                        {attemptsInfo[q._id].attemptsUsed} / {attemptsInfo[q._id].maxAttempts}
                      </span>
                    </div>
                  )}
                </div>
              );

            })
          )}
        </div>
      </div>

      {/* Floating toggle (mobile) */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className={`fixed bottom-5 left-5 sm:hidden z-50 cursor-pointer p-3 rounded-full shadow-lg ${darkMode ? "bg-blue-600 text-white" : "bg-blue-600 text-white"
            } hover:scale-105 active:scale-95 transition-all`}
        >
          <Menu size={22} />
        </button>
      )}
    </>
  );
};

export default SubjectiveSidebar;
