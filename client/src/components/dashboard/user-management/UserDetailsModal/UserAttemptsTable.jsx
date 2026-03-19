import { useEffect, useMemo, useState } from "react";
import Pagination from "../../../ui/Pagination";
import { useDarkMode } from "../../../../context/DarkModeContext";
import { themeColors } from "../../../../constant/themeColors";
import AttemptDetailsModal from "./attempt-details/AttemptDetailsModal";
import McqAttemptsExplorer from "./attempt-details/mcq/McqAttemptsExplorer";
import { apiEndpoints } from "../../../../apiEndpoints";
import api from "../../../../services/api";

function UserAttemptsTable({
  user,
  tokenUsage,
  attempts,
  type,
  page,
  setPage,
  ITEMS_PER_PAGE,
  formatDate,
}) {
  const { darkMode } = useDarkMode();
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [attemptDetails, setAttemptDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedFolderIndex, setSelectedFolderIndex] = useState(0);

  const getTokensForAttempt = (attempt) => {
    if (!tokenUsage) return 0;
    if (type === "Game") {
      const entry = tokenUsage.byLevelResponse?.[attempt._id];
      return entry?.logs[0]?.totalTokens || 0;
    }

    if (type === "Subjective") {
      const entry = tokenUsage.bySubjectiveResponse?.[attempt._id];
      return entry?.logs[0]?.totalTokens || 0;
    }

    return 0;
  };

  // Always run this hook
  useEffect(() => {
    if (Array.isArray(attempts) && attempts.length > 0) {
      setSelectedFolderIndex(0);
    }
  }, [attempts]);

  // Always run all useMemo hooks
  const selectedFolder = Array.isArray(attempts)
    ? attempts[selectedFolderIndex] || {}
    : {};

  const folderAttempts = selectedFolder?.responses || attempts || [];
  const sorted = useMemo(
    () => [...(folderAttempts || [])].sort((a, b) => new Date(b.date) - new Date(a.date)),
    [folderAttempts]
  );

  const total = Math.ceil((sorted?.length || 0) / ITEMS_PER_PAGE) || 1;
  const pageItems = useMemo(
    () => sorted.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE),
    [sorted, page, ITEMS_PER_PAGE]
  );

  const fetchAttemptDetails = async (attempt) => {
    try {
      setLoading(true);
      setSelectedAttempt(attempt);

      let url = "";
      if (type === "Subjective") url = apiEndpoints.GET_SUBJECTIVE_RESPONSE(attempt._id);
      else if (type === "Game") url = apiEndpoints.GET_LEVEL_RESPONSE(attempt._id);
      else return;

      const res = await api.get(url);
      setAttemptDetails(res.data);
    } catch (err) {
      console.error("Error fetching attempt details:", err);
      setAttemptDetails({ error: "Failed to load details" });
    } finally {
      setLoading(false);
    }
  };

  // Conditional rendering below (NOT conditional hooks)
  if (type === "MCQ") {
    return <McqAttemptsExplorer user={user} formatDate={formatDate} />;
  }

  if (!attempts || !attempts.length) {
    return (
      <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
        No {type} attempts yet
      </p>
    );
  }

  return (
    <>
      {/* Table */}
      <div className="w-full overflow-x-auto custom-scroll rounded-lg">
        <div className="inline-block min-w-full align-middle">
          <div
            className={`overflow-hidden border ${darkMode ? "border-gray-700" : "border-gray-200"
              } rounded-lg`}
          >
            <table className="min-w-[800px] w-full text-sm table-auto">
              <thead>
                <tr
                  className={`text-xs uppercase tracking-wider border-b ${darkMode
                    ? "text-white border-gray-700 bg-gray-800/70"
                    : "text-gray-800 border-gray-300 bg-gray-100"
                    }`}
                >
                  <th className="px-4 py-3 text-center whitespace-nowrap">#</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Date</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">
                    {type === "Subjective" ? "Question" : "Level"}
                  </th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">
                    Result
                  </th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Score</th>
                  {user.role !== "user" && (
                    <th className="px-4 py-3 text-center whitespace-nowrap">
                      Tokens Used <span className="text-gray-400 !text-[9px]">(input + output)</span>
                    </th>
                  )}
                  <th className="px-4 py-3 text-center whitespace-nowrap">Actions</th>
                </tr>
              </thead>

              <tbody
                className={`divide-y ${darkMode ? "divide-gray-800" : "divide-gray-300"
                  }`}
              >
                {pageItems.map((a, idx) => (
                  <tr
                    key={a._id}
                    className={`${darkMode
                      ? "hover:bg-gray-700/30"
                      : "hover:bg-gray-50 transition-colors"
                      }`}
                  >
                    <td
                      className={`px-4 py-3 text-center font-medium ${themeColors.tableText[darkMode ? "dark" : "light"]
                        }`}
                    >
                      {(page - 1) * ITEMS_PER_PAGE + idx + 1}
                    </td>
                    <td
                      className={`px-4 py-3 text-center whitespace-nowrap ${themeColors.tableText[darkMode ? "dark" : "light"]
                        }`}
                    >
                      {a.date ? formatDate(a.date) : "N/A"}
                    </td>
                    <td
                      className={`px-4 py-3 text-center truncate max-w-[180px] ${themeColors.tableText[darkMode ? "dark" : "light"]
                        }`}
                      title={a.questionText || a.questionNum || a.levelNum || "—"}
                    >
                      {type === "Game"
                        ? a.levelNum || "—"
                        : a.questionNum || a.questionText || "—"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-3 py-1 text-xs rounded-full font-semibold ${a.pass
                          ? darkMode
                            ? "bg-emerald-900 text-emerald-400"
                            : "bg-emerald-200 text-emerald-700"
                          : darkMode
                            ? "bg-red-900 text-red-400"
                            : "bg-red-200 text-red-700"
                          }`}
                      >
                        {a.pass ? "✓ Passed" : "✗ Failed"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`${darkMode ? "text-gray-200" : "text-gray-800"
                          } whitespace-nowrap`}
                      >
                        {typeof a.score === "number" ? a.score : "N/A"}
                      </span>
                    </td>
                    {user.role !== "user" && (
                      <td className="px-4 py-3 text-center">
                        <span className={`${darkMode ? "text-gray-200" : "text-gray-800"}`}>
                          {getTokensForAttempt(a)}
                        </span>
                      </td>
                    )}
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <button
                        onClick={() => fetchAttemptDetails(a)}
                        className={`text-xs cursor-pointer font-semibold px-4 py-1 rounded-md transition gap-1 ${darkMode
                          ? "bg-blue-600 hover:bg-blue-700 text-gray-200"
                          : "bg-blue-200 hover:bg-blue-300 text-blue-800 border border-blue-300"
                          }`}
                      >
                        View More
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Pagination currentPage={page} totalPages={total} onPageChange={setPage} />

      {selectedAttempt && (
        <AttemptDetailsModal
          open={!!selectedAttempt}
          onClose={() => {
            setSelectedAttempt(null);
            setAttemptDetails(null);
          }}
          attempt={selectedAttempt}
          details={attemptDetails}
          loading={loading}
          darkMode={darkMode}
        />
      )}
    </>
  );
}

export default UserAttemptsTable;
