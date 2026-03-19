import { useEffect, useState } from "react";
import AttemptTypeTabs from "./AttemptTypeTabs";
import UserAttemptsTable from "./UserAttemptsTable";
import { LayoutGrid, CheckCircle } from "lucide-react";

function UserAttemptsSection({
  user,
  tokenUsage,
  selectedAttemptType,
  setSelectedAttemptType,
  l1Attempts,
  l2Attempts,
  l3Attempts,
  l1Page,
  setL1Page,
  l2Page,
  setL2Page,
  l3Page,
  setL3Page,
  ITEMS_PER_PAGE,
  formatDate,
  darkMode,
}) {
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [filteredAttempts, setFilteredAttempts] = useState([]);

  // Pick which folder groups belong to this attempt type
  const folderGroups =
    selectedAttemptType === "Subjective"
      ? l2Attempts
      : selectedAttemptType === "Game"
        ? l3Attempts
        : [];

  // Reset folder + attempts every time the attempt type changes
  useEffect(() => {
    if (Array.isArray(folderGroups) && folderGroups.length > 0) {
      // Sort folderGroups by folder.name
      const sortedGroups = [...folderGroups].sort((a, b) => {
        const nameA = a.folder?.name || "Uncategorized";
        const nameB = b.folder?.name || "Uncategorized";
        return nameA.localeCompare(nameB);
      });

      const first = sortedGroups[0];
      const firstId = first?.folder?.id || "UNCATEGORIZED";

      setSelectedFolder(firstId);
      setFilteredAttempts(first?.responses || []);
    } else {
      // clear state when no folders exist for this type
      setSelectedFolder(null);
      setFilteredAttempts([]);
    }
  }, [selectedAttemptType, l2Attempts, l3Attempts]);

  // Folder switch
  const handleFolderSelect = (folderId) => {
    const selected = folderGroups.find(
      (f) => (f.folder.id || "UNCATEGORIZED") === folderId
    );
    setSelectedFolder(folderId);
    setFilteredAttempts(selected?.responses || []);
  };

  // Folder Buttons
  const renderFolders = () => {
    if (
      (selectedAttemptType === "Subjective" || selectedAttemptType === "Game") &&
      Array.isArray(folderGroups) &&
      folderGroups.length > 1
    ) {
      const sortedGroups = [...folderGroups].sort((a, b) => {
        const nameA = a.folder?.name || "Uncategorized";
        const nameB = b.folder?.name || "Uncategorized";
        return nameA.localeCompare(nameB);
      });

      return (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {sortedGroups.map(({ folder, responses }) => {
            const folderId = folder?.id || "UNCATEGORIZED";
            const isSelected = selectedFolder === folderId;
            const numItems = responses?.length || 0;

            return (
              <div key={folderId} className="relative w-full h-full">
                <button
                  onClick={() => handleFolderSelect(folderId)}
                  className={`relative w-full h-full p-6 pb-15 rounded-lg border cursor-pointer text-left transition-all hover:scale-[1.01] flex flex-col justify-between ${darkMode
                    ? isSelected
                      ? "bg-gray-900 border-gray-700 hover:bg-gray-900/30"
                      : "bg-gray-800/70 border-gray-700 hover:bg-gray-700/70"
                    : isSelected
                      ? "bg-cyan-200/80 border-gray-400 hover:bg-cyan-200"
                      : "bg-gray-50 border-gray-200 hover:bg-cyan-100/70"
                    }`}
                  style={{
                    minHeight: "10rem",
                    maxHeight: "14rem"
                  }}
                >
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-7">
                    <div
                      className={`p-2 rounded-md flex items-center justify-center shrink-0 ${darkMode
                        ? "bg-gray-800 text-cyan-300"
                        : "bg-gray-100 text-cyan-700"
                        }`}
                    >
                      <LayoutGrid size={18} />
                    </div>

                    <div className="flex flex-col leading-tight min-w-0">
                      <span
                        className={`text-[0.65rem] uppercase tracking-wider font-semibold ${darkMode ? "text-cyan-400" : "text-cyan-700"
                          }`}
                      >
                        {selectedAttemptType}
                      </span>
                      <span
                        className={`font-medium text-[0.95rem] line-clamp-2 ${darkMode ? "text-gray-100" : "text-gray-800"
                          }`}
                        title={folder?.name || "Uncategorized"}
                      >
                        {folder?.name || "Uncategorized"}
                      </span>
                    </div>
                  </div>

                  {/* Info Section */}
                  <div className="flex flex-row justify-between items-center text-xs sm:text-sm">
                    {(() => {
                      if (selectedAttemptType === "Game") {
                        const totalLevels = folder?.totalLevelsAtSubmit || numItems;
                        const passedCount = responses?.filter((r) => r.pass)?.length || 0;
                        const progressPercent = Math.min(
                          Math.round((passedCount / (totalLevels || 1)) * 100),
                          100
                        );

                        return (
                          <>
                            <div
                              className={`font-medium truncate ${darkMode ? "text-gray-300" : "text-gray-700"
                                }`}
                            >
                              {passedCount}/{totalLevels} Levels Passed
                            </div>
                            <div
                              className={`font-semibold ${darkMode ? "text-cyan-300" : "text-cyan-700"
                                }`}
                            >
                              Progress — {progressPercent}%
                            </div>
                          </>
                        );
                      }

                      if (selectedAttemptType === "Subjective") {
                        const totalQs = folder?.totalQuestionsAtSubmit || responses?.length || 0;
                        const passedQs = responses?.filter((r) => r.pass)?.length || 0;
                        const progressPercent = Math.min(
                          Math.round((passedQs / (totalQs || 1)) * 100),
                          100
                        );

                        return (
                          <>
                            <div
                              className={`font-medium truncate ${darkMode ? "text-gray-300" : "text-gray-700"
                                }`}
                            >
                              {passedQs}/{totalQs} Completed
                            </div>
                            <div
                              className={`font-semibold ${darkMode ? "text-cyan-300" : "text-cyan-700"
                                }`}
                            >
                              Progress — {progressPercent}%
                            </div>
                          </>
                        );
                      }

                      // Default fallback
                      return (
                        <div
                          className={`font-medium truncate ${darkMode ? "text-gray-300" : "text-gray-700"
                            }`}
                        >
                          {numItems} Items
                        </div>
                      );
                    })()}
                  </div>


                  {/* Selected Badge */}
                  {isSelected && (
                    <div
                      className={`absolute bottom-4 right-3 flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md transition-all ${darkMode
                        ? "bg-cyan-900/40 text-cyan-300 border border-cyan-700"
                        : "bg-cyan-50 text-cyan-700 border border-cyan-200"
                        }`}
                    >
                      <CheckCircle size={12} />
                      Selected
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      );
    }

    return null;
  };

  return (
    <>
      <AttemptTypeTabs
        selectedAttemptType={selectedAttemptType}
        setSelectedAttemptType={setSelectedAttemptType}
      />

      {renderFolders()}

      <div className="mt-4">
        {selectedAttemptType === "MCQ" ? (
          <UserAttemptsTable
            user={user}
            tokenUsage={tokenUsage}
            attempts={l1Attempts}
            type="MCQ"
            page={l1Page}
            setPage={setL1Page}
            ITEMS_PER_PAGE={ITEMS_PER_PAGE}
            formatDate={formatDate}
          />
        ) : selectedAttemptType === "Subjective" ? (
          <UserAttemptsTable
            user={user}
            tokenUsage={tokenUsage}
            attempts={filteredAttempts}
            type="Subjective"
            page={l2Page}
            setPage={setL2Page}
            ITEMS_PER_PAGE={ITEMS_PER_PAGE}
            formatDate={formatDate}
          />
        ) : selectedAttemptType === "Game" ? (
          <UserAttemptsTable
            user={user}
            tokenUsage={tokenUsage}
            attempts={filteredAttempts}
            type="Game"
            page={l3Page}
            setPage={setL3Page}
            ITEMS_PER_PAGE={ITEMS_PER_PAGE}
            formatDate={formatDate}
          />
        ) : (
          <p
            className={
              darkMode ? "text-gray-400 text-sm" : "text-gray-600 text-sm"
            }
          >
            Select attempt type
          </p>
        )}
      </div>
    </>
  );
}

export default UserAttemptsSection;
