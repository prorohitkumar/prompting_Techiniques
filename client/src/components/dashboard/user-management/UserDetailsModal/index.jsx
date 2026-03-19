import { useDarkMode } from "../../../../context/DarkModeContext";
import { themeColors } from "../../../../constant/themeColors";
import UserHeader from "./UserHeader";
import UserProgress from "./UserProgress";
import UserRadarChart from "./UserRadarChart";
import UserAttemptsSection from "./UserAttemptsSection";
import ReportView from "../../../ReportView";
import { useState, useMemo } from "react";
import { History } from "lucide-react";
import McqDiagnosticView from "./McqDiagnosticView";

function UserDetailsModal({
  selectedUserDetails,
  setSelectedUserDetails,
  selectedAttemptType,
  setSelectedAttemptType,
  l1Page,
  setL1Page,
  l2Page,
  setL2Page,
  l3Page,
  setL3Page,
  ITEMS_PER_PAGE,
  getFilteredAttempts,
  formatDate,
}) {
  const { darkMode } = useDarkMode();
  const [showReport, setShowReport] = useState(false);

  const l1Attempts = useMemo(() =>
    (selectedUserDetails?.mcqResponses || []).filter(r => r.active !== false),
    [selectedUserDetails]
  );

  const { l2Attempts, l3Attempts } = useMemo(() => {
    const raw = getFilteredAttempts() || { l2Attempts: [], l3Attempts: [] };
    const filterActive = (groups) => groups.map(g => ({
      ...g,
      responses: g.responses.filter(r => r.active !== false)
    })).filter(g => g.responses.length > 0);

    return {
      l2Attempts: filterActive(raw.l2Attempts),
      l3Attempts: filterActive(raw.l3Attempts)
    };
  }, [getFilteredAttempts]);

  // 1. Identify Latest MCQ Batch
  const latestL1 = useMemo(() => {
    if (l1Attempts.length === 0) return [];
    // Assuming backend returns sorted by date desc, or find max date
    const latestBatchId = l1Attempts[0].batchId || null;
    if (!latestBatchId) return l1Attempts[0].active !== false ? [l1Attempts[0]] : [];
    return l1Attempts.filter(r => r.batchId === latestBatchId && r.active !== false);
  }, [l1Attempts]);

  // 2. Identify Latest Counts for Progress
  const latestCounts = useMemo(() => {
    // MCQ: correct count in latest batch, ONLY if question is active
    const mcqIdx = latestL1.filter(r => (r.correct || r.pass) && r.active !== false).length;

    // Subjective: unique questions passed on their LATEST attempt, ONLY if active
    const subjPassed = new Set();
    l2Attempts.forEach(folder => {
      const uniqueInFolder = {};
      folder.responses.filter(r => r.active !== false).forEach(r => {
        if (!uniqueInFolder[r.questionId]) uniqueInFolder[r.questionId] = r;
      });
      Object.values(uniqueInFolder).forEach(r => {
        if (r.pass) subjPassed.add(String(r.questionId));
      });
    });

    // Game: unique levels passed on their LATEST attempt, ONLY if active
    const gamePassed = new Set();
    l3Attempts.forEach(folder => {
      const uniqueInFolder = {};
      folder.responses.filter(r => r.active !== false).forEach(r => {
        if (!uniqueInFolder[r.levelId]) uniqueInFolder[r.levelId] = r;
      });
      Object.values(uniqueInFolder).forEach(r => {
        if (r.pass) gamePassed.add(String(r.levelId));
      });
    });

    return {
      mcq: mcqIdx,
      subjective: subjPassed.size,
      game: gamePassed.size
    };
  }, [latestL1, l2Attempts, l3Attempts]);

  if (!selectedUserDetails || selectedUserDetails.loading) return null;

  const { user, totals } = selectedUserDetails;

  return (
    <>
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center ${darkMode ? "bg-black/60" : "bg-black/30"
          } backdrop-blur-sm`}
        onClick={() => setSelectedUserDetails(null)} // close on backdrop click
      >
        <div
          className={`relative max-w-[100vw] sm:w-[90vw] max-sm:w-[100vw] max-h-[100dvh] sm:h-[90dvh] max-sm:h-[100dvh] rounded-lg shadow-2xl p-6 max-h-[90vh] overflow-y-auto custom-scroll ${themeColors.modal[darkMode ? "dark" : "light"]
            }`}
          onClick={(e) => e.stopPropagation()}
        >
          <UserHeader
            user={user}
            darkMode={darkMode}
            onClose={() => setSelectedUserDetails(null)}
            onReportClick={() => setShowReport(true)}
          />
          <div className="my-10">
            <UserProgress user={user} totals={totals} darkMode={darkMode} customCounts={latestCounts} />
          </div>
          {latestL1.length > 0 && (
            <div className="my-10">
              <div className="mb-4 px-2">
                <span className={`text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full ${darkMode ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-blue-50 text-blue-700 border border-blue-100'}`}>
                  Latest Attempt's Data
                </span>
              </div>
              <McqDiagnosticView mcqResponses={latestL1} darkMode={darkMode} />
            </div>
          )}
          <div className="my-10">
            <UserRadarChart userId={user.id} darkMode={darkMode} latest={true} />
          </div>
          <div className="flex items-center gap-4 mb-8 mt-10">
            <div className={`p-2.5 rounded-xl ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600 shadow-sm"}`}>
              <History className="w-5 h-5" />
            </div>
            <h2 className={`text-xl font-bold uppercase tracking-tight ${darkMode ? "text-white" : "text-slate-900"}`}>
              Assessment <span className="text-blue-600">History</span>
            </h2>
            <div className={"h-[1px] flex-1 bg-slate-500"}></div>
          </div>
          <UserAttemptsSection
            user={user}
            tokenUsage={selectedUserDetails.tokenUsage}
            selectedAttemptType={selectedAttemptType}
            setSelectedAttemptType={setSelectedAttemptType}
            l1Attempts={l1Attempts}
            l2Attempts={l2Attempts}
            l3Attempts={l3Attempts}
            l1Page={l1Page}
            setL1Page={setL1Page}
            l2Page={l2Page}
            setL2Page={setL2Page}
            l3Page={l3Page}
            setL3Page={setL3Page}
            ITEMS_PER_PAGE={ITEMS_PER_PAGE}
            formatDate={formatDate}
            darkMode={darkMode}
          />
        </div>
      </div>

      {/* Report Modal */}
      {showReport && (
        <ReportView
          user={user}
          onClose={() => setShowReport(false)}
          isAdmin={true}
        />
      )}
    </>
  );
}

export default UserDetailsModal;
