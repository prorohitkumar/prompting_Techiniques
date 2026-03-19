import { useEffect, useState } from "react";
import { useDarkMode } from "../../../../../../context/DarkModeContext";
import { apiEndpoints } from "../../../../../../apiEndpoints";
import api from "../../../../../../services/api";
import { ListChecks } from "lucide-react";
import MCQResults from "./MCQResults";
import Loader from "../../../../../ui/Loader";
import Pagination from "../../../../../ui/Pagination";

function McqAttemptsExplorer({ user, formatDate }) {
  const { darkMode } = useDarkMode();
  const inferredUserId = user?.id || user?._id || null;

  const [mcqLoading, setMcqLoading] = useState(false);
  const [mcqError, setMcqError] = useState(null);
  const [batches, setBatches] = useState([]);

  const [showBatchModal, setShowBatchModal] = useState(false);
  const [activeBatchId, setActiveBatchId] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 15;

  useEffect(() => {
    document.body.style.overflow = showBatchModal ? "hidden" : "auto";
  }, [showBatchModal]);

  useEffect(() => {
    if (!inferredUserId) {
      setMcqError("No userId available for MCQ batches.");
      return;
    }

    const loadBatches = async () => {
      try {
        setMcqLoading(true);
        setMcqError(null);
        const res = await api.get(apiEndpoints.GET_ALL_BATCH, {
          params: { userId: inferredUserId },
        });
        setBatches(Array.isArray(res.data?.batches) ? res.data.batches : []);
      } catch (err) {
        console.error("Failed to load MCQ batches:", err);
        setMcqError("Couldn't load MCQ batches. Please try again.");
      } finally {
        setMcqLoading(false);
      }
    };

    loadBatches();
  }, [inferredUserId]);

  const handleSelectBatch = (batchId) => {
    setActiveBatchId(batchId);
    setShowBatchModal(true);
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      setShowBatchModal(false);
    }
  };

  // Calculate pagination values
  const totalPages = Math.ceil(batches.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedBatches = batches
    .slice()
    .sort(
      (a, b) =>
        new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    )
    .slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <>
      {/* Error / Loader */}
      {mcqError && (
        <div className={`mb-3 text-sm ${darkMode ? "text-red-400" : "text-red-600"}`}>
          {mcqError}
        </div>
      )}
      {mcqLoading && (
        <div className="flex justify-center py-10">
          <Loader />
        </div>
      )}

      {/* Attempts Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 items-start">
        {batches.length === 0 && !mcqLoading ? (
          <div
            className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"
              }`}
          >
            No MCQ attempts found for this user.
          </div>
        ) : (
          paginatedBatches.map((b, i) => {
            const attemptNum =
              batches.length -
              ((currentPage - 1) * ITEMS_PER_PAGE + i); // consistent numbering
            const multiCategories =
              Array.isArray(b.categories) && b.categories.length > 1;

            return (
              <button
                key={b.batchId}
                onClick={() => handleSelectBatch(b.batchId)}
                className={`p-5 rounded-lg border cursor-pointer text-left transition-all hover:scale-[1.01] h-full flex flex-col ${darkMode
                    ? "bg-gray-900/60 border-gray-700 hover:bg-gray-800"
                    : "bg-white border-gray-200 hover:bg-gray-50"
                  }`}
              >
                {/* Title Row */}
                <div className="flex items-center justify-between mb-2">
                  <div className="font-semibold text-base sm:text-lg">
                    Attempt #{attemptNum}
                  </div>
                  <ListChecks
                    className={darkMode ? "text-cyan-400" : "text-cyan-600"}
                    size={18}
                  />
                </div>

                {/* Stats Row */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mt-2 text-xs sm:text-sm">
                  <div
                    className={`font-medium ${darkMode ? "text-gray-300" : "text-gray-700"
                      }`}
                  >
                    {b.date ? formatDate(b.date) : "Unknown date"}
                  </div>
                  <div
                    className={`${darkMode ? "text-cyan-300" : "text-cyan-700"
                      } font-semibold`}
                  >
                    Overall Score: {b.scorePercent ?? 0}%
                  </div>
                  <div
                    className={`${darkMode ? "text-gray-400" : "text-gray-600"
                      }`}
                  >
                    {b.totalQuestions ?? "—"} Questions
                  </div>
                </div>

                {/* Categories */}
                {multiCategories && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {b.categories.map((cat, idx) => (
                      <span
                        key={idx}
                        className={`text-[10px] px-2 py-[2px] rounded-sm font-medium border ${darkMode
                            ? "bg-cyan-900/30 text-cyan-300 border-cyan-800"
                            : "bg-cyan-50 text-cyan-700 border-cyan-200"
                          }`}
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Pagination Component */}
      {!mcqLoading && batches.length > ITEMS_PER_PAGE && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => {
            if (page >= 1 && page <= totalPages) setCurrentPage(page);
          }}
        />
      )}

      {/* Modal */}
      {showBatchModal && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60"
          onClick={handleOverlayClick}
          style={{
            overflow: "hidden",
            willChange: "transform",
            transform: "translateZ(0)",
          }}
        >
          <div
            className={`relative w-[96vw] h-[96vh] rounded-lg shadow-xl ${darkMode ? "bg-[#0f0f1a]" : "bg-white"
              }`}
          >
            <div
              className="h-full overflow-y-auto custom-scroll rounded-xl"
              style={{
                willChange: "transform",
                transform: "translateZ(0)",
              }}
            >
              <MCQResults
                userObj={user}
                overrideBatchId={activeBatchId}
                modalMode={true}
                onClose={() => setShowBatchModal(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default McqAttemptsExplorer;
