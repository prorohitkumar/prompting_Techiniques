import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import Button from "../../../ui/Button";
import { X, Folder, LayoutGrid, Filter, List, SortAsc } from "lucide-react";

export default function FolderDetailsModal({
  open,
  onClose,
  folder,
  darkMode,
  area,
  addItem,
  addItemButtonText,
  items,
  extraButtons,
  onReorder,
  allFolders = []
}) {
  const [filterFolderId, setFilterFolderId] = useState("all");
  const [filterBloomsLevel, setFilterBloomsLevel] = useState("all");
  const [viewMode, setViewMode] = useState("grid");

  useEffect(() => {
    if (!open || !folder) return;
    setFilterFolderId("all");
    setFilterBloomsLevel("all");
  }, [open, folder]);

  if (!open || !folder) return null;

  const isSection = ['mcq', 'subjectivequestion', 'level'].includes(folder?.area);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${darkMode ? "bg-black/60" : "bg-black/30"
        } backdrop-blur-sm`}
    >
      {/* Overlay for click-outside-to-close */}
      <div className="absolute inset-0 w-full h-full" onClick={onClose} />

      {/* Modal Panel */}
      <motion.div
        className={`relative md:w-[97vw] max-md:w-full md:h-[95vh] max-md:h-full overflow-y-auto custom-scroll sm:rounded-lg shadow-2xl p-4 sm:p-6 border ${folder.isMaster
          ? darkMode
            ? "bg-[#1c1917] border-amber-900/50 shadow-[0_0_50px_rgba(251,191,36,0.1)]"
            : "bg-[#fffdfa] border-amber-200 shadow-[0_0_50px_rgba(251,191,36,0.05)]"
          : darkMode
            ? "bg-[#151618] border-neutral-700/70"
            : "bg-cyan-50 border-cyan-200"
          }`}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <h3
            className={`text-base sm:text-lg font-bold flex items-center gap-2 ${folder.isMaster
              ? darkMode ? "text-amber-400" : "text-amber-700"
              : darkMode ? "text-cyan-400" : "text-cyan-900"
              }`}
          >
            {isSection ? <LayoutGrid className="w-[1.2rem] h-[1.2rem] sm:w-[1.3rem] sm:h-[1.3rem]" /> : <Folder className="w-[1.2rem] h-[1.2rem] sm:w-[1.3rem] sm:h-[1.3rem]" />}
            {isSection ? (folder.isMaster ? "Master Repository" : "Category Details") : (folder.isMaster ? "Master Repository" : "Folder Details")}
          </h3>
          <button
            onClick={onClose}
            className={`${darkMode
              ? "text-gray-400 cursor-pointer hover:text-gray-200"
              : "text-gray-500 hover:text-gray-700"
              }`}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Folder Info */}
        <div
          className={`mb-6 space-y-2 text-sm ${darkMode ? "text-gray-300" : "text-gray-800"
            }`}
        >
          <div>
            <h4
              className={`font-semibold mb-[0.25rem] ${folder.isMaster
                ? darkMode ? "text-amber-500" : "text-amber-700"
                : darkMode ? "text-blue-400" : "text-blue-800"
                }`}
            >
              Name
            </h4>
            <p className="break-words font-medium">{folder.name}</p>
          </div>

          {folder.description && (
            <div>
              <h4
                className={`font-semibold mb-[0.25rem] ${folder.isMaster
                  ? darkMode ? "text-amber-500" : "text-amber-700"
                  : darkMode ? "text-blue-400" : "text-blue-800"
                  }`}
              >
                Description
              </h4>
              <p className="break-words whitespace-pre-line opacity-90">
                {folder.description}
              </p>
            </div>
          )}
        </div>

        {/* Items Section */}
        <div className="mt-6">
          <div className="mb-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h4
                className={`font-semibold text-sm sm:text-base ${folder.isMaster
                  ? darkMode ? "text-amber-300" : "text-amber-800"
                  : darkMode ? "text-cyan-300" : "text-cyan-800"
                  }`}
              >
                {isSection
                  ? area === "level" ? "Items in this Game" : "Items in this Section"
                  : "System Prompts in this Folder"}
              </h4>
              {area !== "prompt" && (
                <p
                  className={`text-xs italic ${darkMode ? "text-gray-400" : "text-gray-500"
                    } max-w-2xl leading-relaxed`}
                >
                  {folder.active ? (
                    <>
                      Only <span className="font-semibold">active</span> items are visible to learners.{" "}
                      <span className="font-semibold">Inactive</span> items are hidden but can be reactivated anytime.
                    </>
                  ) : (
                    <>
                      <span className="font-semibold">
                        This section is currently{" "}
                        <span className="text-red-400">inactive</span>, so{" "}
                        nothing under it will be visible to learners.
                      </span>
                    </>
                  )}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
              {folder.isMaster && allFolders.length > 0 && (
                <div className="flex items-center gap-2">
                  <Filter size={16} className={darkMode ? "text-amber-400" : "text-amber-600"} />
                  <select
                    value={filterFolderId}
                    onChange={(e) => setFilterFolderId(e.target.value)}
                    className={`text-sm rounded-md border p-1.5 w-auto max-w-xs focus:outline-none focus:ring-1 ${darkMode
                      ? "bg-gray-800 border-gray-700 text-gray-200 focus:ring-amber-500"
                      : "bg-white border-gray-300 text-gray-700 focus:ring-amber-500"
                      }`}
                  >
                    <option value="all">All Categories</option>
                    <option value="unassigned" className={`${darkMode ? "text-gray-400" : "text-gray-600"} font-medium italic`}
                    >Unassigned (Master Only)
                    </option>
                    {allFolders.filter(f => !f.isMaster).map(f => (
                      <option key={f._id} value={f._id}>{f.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {folder.isMaster && area === "mcq" && (
                <div className="flex items-center gap-2">
                  <Filter size={16} className={darkMode ? "text-amber-400" : "text-amber-600"} />
                  <select
                    value={filterBloomsLevel}
                    onChange={(e) => setFilterBloomsLevel(e.target.value)}
                    className={`text-sm rounded-md border p-1.5 w-auto max-w-xs focus:outline-none focus:ring-1 ${darkMode
                      ? "bg-gray-800 border-gray-700 text-gray-200 focus:ring-amber-500"
                      : "bg-white border-gray-300 text-gray-700 focus:ring-amber-500"
                      }`}
                  >
                    <option value="all">All Bloom Levels</option>
                    <option value="remember">Remember</option>
                    <option value="understand">Understand</option>
                    <option value="apply">Apply</option>
                    <option value="analyze">Analyze</option>
                    <option value="evaluate">Evaluate</option>
                  </select>
                </div>
              )}

              {/* View Mode Toggle */}
              <div className={`flex items-center gap-1 border rounded-md p-1 ${darkMode ? "border-gray-700 bg-gray-800/50" : "border-gray-300 bg-white"}`}>

                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-1 rounded cursor-pointer transition-colors ${viewMode === "grid"
                    ? folder.isMaster
                      ? darkMode
                        ? "bg-amber-400/20 text-amber-400 hover:bg-amber-400/30"
                        : "bg-amber-300 text-amber-800 hover:bg-amber-400"
                      : darkMode
                        ? "bg-blue-600/20 text-blue-400 hover:bg-blue-600/30"
                        : "bg-blue-100 text-blue-600 hover:bg-blue-200"
                    : darkMode
                      ? "text-gray-400 hover:text-gray-200 hover:bg-gray-700/40"
                      : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    }`}
                  title="Grid View"
                >
                  <LayoutGrid size={16} />
                </button>

                <button
                  onClick={() => setViewMode("list")}
                  className={`p-1 rounded cursor-pointer transition-colors ${viewMode === "list"
                    ? folder.isMaster
                      ? darkMode
                        ? "bg-amber-400/20 text-amber-400 hover:bg-amber-400/30"
                        : "bg-amber-300 text-amber-800 hover:bg-amber-400"
                      : darkMode
                        ? "bg-blue-600/20 text-blue-400 hover:bg-blue-600/30"
                        : "bg-blue-100 text-blue-600 hover:bg-blue-200"
                    : darkMode
                      ? "text-gray-400 hover:text-gray-200 hover:bg-gray-700/40"
                      : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    }`}
                  title="List View"
                >
                  <List size={16} />
                </button>

              </div>

              {addItem && (
                <Button
                  onClick={() => addItem(area, folder, filterFolderId)}
                  className={`px-4 py-2 border-none shadow-md text-white rounded-sm cursor-pointer ${folder.isMaster
                    ? "bg-amber-600/90 hover:bg-amber-700"
                    : "bg-blue-600 hover:bg-blue-700"
                    }`}
                >
                  {addItemButtonText}
                </Button>
              )}
              {onReorder && area !== 'prompt' && (
                <Button
                  onClick={() => onReorder(folder)}
                  className={`flex items-center gap-2 px-4 py-2 border-none shadow-md text-white rounded-sm cursor-pointer ${folder.isMaster
                    ? "bg-amber-600/90 hover:bg-amber-700"
                    : "bg-indigo-600 hover:bg-indigo-700"
                    }`}
                >
                  <SortAsc size={16} />
                  Reorder
                </Button>
              )}
              {extraButtons && extraButtons(folder)}
            </div>
          </div>

          <div className="mt-6">
            {items && items(folder, folder.active, filterFolderId, viewMode, filterBloomsLevel)}
          </div>
        </div>
      </motion.div >
    </div >
  );
}
