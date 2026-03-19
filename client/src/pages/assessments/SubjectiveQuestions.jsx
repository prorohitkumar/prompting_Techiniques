import { useState, useEffect } from "react";
import { useDarkMode } from "../../context/DarkModeContext.jsx";
import AppNotification from "../../components/ui/AppNotification.jsx";
import api from "../../services/api.js";
import { apiEndpoints } from "../../apiEndpoints.js";
import {
  CheckCircle,
  ClipboardList,
  ArrowRight,
} from "lucide-react";
import Assessment from "../../components/subjective-questions/Assessment.jsx";
import SubjectiveSidebar from "../../components/subjective-questions/Sidebar.jsx";
import Loader from "../../components/ui/Loader.jsx";
import GameIntroModal from "../../components/home/GameIntroModal.jsx";

const SubjectiveQuestions = ({ userObj }) => {
  const { darkMode } = useDarkMode();
  const [notification, setNotification] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [groupedQuestions, setGroupedQuestions] = useState({});
  const [folderNames, setFolderNames] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attemptsInfo, setAttemptsInfo] = useState({});
  const [gameIntroOpen, setGameIntroOpen] = useState(false);
  const [criteria, setCriteria] = useState([]);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  useEffect(() => {
    fetchQuestions();
    fetchProgress();
    fetchEvalMetrics();
  }, []);

  const fetchEvalMetrics = async () => {
    try {
      setLoadingMetrics(true);
      const res = await api.get(apiEndpoints.GET_EVALUATION_METRICS);
      setCriteria(res.data || []);
    } catch (error) {
      console.error("Error fetching metrics:", error);
    } finally {
      setLoadingMetrics(false);
    }
  };

  useEffect(() => {
    if (selectedQuestion && selectedQuestion._id) {
      fetchAttempts(selectedQuestion._id);
    }
  }, [selectedQuestion]);

  useEffect(() => {
    if (!groupedQuestions || Object.keys(groupedQuestions).length === 0) return;

    const allQuestions = Object.values(groupedQuestions).flat();

    allQuestions.forEach(q => {
      if (!attemptsInfo[q._id]) {
        fetchAttempts(q._id);
      }
    });
  }, [groupedQuestions]);

  const fetchProgress = async () => {
    try {
      if (!userObj?._id) return;
      const res = await api.get(apiEndpoints.USER_DETAILS(userObj._id), {
        params: { progress: true },
      });

      const completedQs = res.data?.user?.progress?.completedQuestions || [];
      setCompleted(completedQs);
    } catch (error) {
      console.error("Error fetching user progress", error);
    }
  };

  const fetchAttempts = async (questionId) => {
    try {
      if (!questionId || !userObj?._id) return;

      const res = await api.get(
        apiEndpoints.GET_SUBJECTIVE_ATTEMPTS(userObj._id, questionId)
      );

      setAttemptsInfo(prev => ({
        ...prev,
        [questionId]: {
          attemptsUsed: res.data.attemptsUsed,
          attemptsLeft: res.data.attemptsLeft,
          maxAttempts: res.data.maxAttempts,
        }
      }));
    } catch (error) {
      console.error("Error fetching attempts:", error);
    }
  };

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const res = await api.get(apiEndpoints.GET_ALL_SUBJECTIVE_QUESTIONS, {
        params: {
          active: true,
          companyId: userObj.company_id,
          departmentId: userObj.department_id,
        },
      });

      const sorted = res.data.sort(
        (a, b) => (a.questionNum ?? 0) - (b.questionNum ?? 0)
      );
      setQuestions(sorted);

      // group by folder
      const groups = sorted.reduce((acc, q) => {
        const key = q.folderName || "Uncategorized";
        if (!acc[key]) acc[key] = [];
        acc[key].push(q);
        return acc;
      }, {});
      setGroupedQuestions(groups);
      const sortedFolders = Object.keys(groups).sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      );
      setFolderNames(sortedFolders);
      setSelectedFolder(sortedFolders[0] || null);
    } catch (error) {
      console.error(error);
      setNotification({ message: "Failed to load questions", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleQuestionCompleted = async (questionId) => {
    if (completed.includes(questionId)) return;
    const updated = [...completed, questionId];
    setCompleted(updated);

    try {
      await api.put(apiEndpoints.EDIT_USER(userObj._id), {
        progress: { completedQuestions: updated },
      });
    } catch (error) {
      console.error("Error saving progress:", error);
    }
  };

  // === compute current folder progress ===
  const currentQs = groupedQuestions[selectedFolder] || [];
  const totalInFolder = currentQs.length;
  const completedInFolder = currentQs.filter((q) =>
    completed.includes(q._id)
  ).length;

  return (
    <div
      className={`min-h-full flex flex-col ${darkMode ? "bg-black text-gray-100" : "bg-[#f8fafc] text-gray-900"
        }`}
    >
      {notification && (
        <div className="fixed top- right-6 z-50">
          <AppNotification
            message={notification.message}
            type={notification.type}
            duration={2200}
            onClose={() => setNotification(null)}
          />
        </div>
      )}

      {/* MAIN CONTENT */}
      <main
        className={`flex flex-col sm:flex-row flex-1 relative ${darkMode ? "bg-black text-gray-100" : "bg-[#f8fafc] text-gray-900"
          }`}
      >
        {/* Sidebar */}
        <SubjectiveSidebar
          userObj={userObj}
          groupedQuestions={groupedQuestions}
          folderNames={folderNames}
          selectedFolder={selectedFolder}
          setSelectedFolder={setSelectedFolder}
          completed={completed}
          selectedQuestion={selectedQuestion}
          setSelectedQuestion={setSelectedQuestion}
          loading={loading}
          attemptsInfo={attemptsInfo}
          onJump={() => setGameIntroOpen(true)}
        />
        {/* Content Area */}
        <div className="flex-1 overflow-y-auto px-2 sm:px-4 sm:px-8 py-4 sm:py-6">
          <div className="max-w-6xl mx-auto flex flex-col gap-6">
            {loading ? (
              <div className="flex items-center justify-center min-h-[60vh]">
                <Loader />
              </div>
            ) : (
              <>
                {/* Refined Info Header */}
                {questions.length > 0 && (
                  <div
                    className={`rounded-xl px-6 py-5 border transition-all duration-300 ${darkMode
                      ? "bg-[#111827]/50 border-gray-800"
                      : "bg-white border-gray-300 shadow-sm"
                      }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      {/* Left side — Title + Description */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <div className={`p-1.5 rounded-lg ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600"}`}>
                            <ClipboardList size={20} />
                          </div>
                          <h1 className={`text-lg font-semibold tracking-tight ${darkMode ? "text-gray-100" : "text-gray-900"}`}>
                            Subjective <span className="text-blue-600">Assessment</span>
                          </h1>

                          {folderNames.length > 1 && selectedFolder && (
                            <span className={`px-2 py-0.5 rounded-full text-[0.7rem] font-medium border ${darkMode
                              ? "bg-gray-800 border-gray-700 text-gray-400"
                              : "bg-gray-50 border-gray-300 text-gray-500"
                              }`}>
                              {selectedFolder}
                            </span>
                          )}
                        </div>
                        <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                          Respond to open-ended queries to demonstrate your technical depth and reasoning.
                        </p>
                      </div>

                      {/* Right side — Progress Info */}
                      <div className="flex items-center gap-6">
                        <div className="flex flex-col items-end">
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-semibold ${darkMode ? "text-gray-200" : "text-gray-700"}`}>
                              {completedInFolder} / {totalInFolder}
                            </span>
                            <CheckCircle size={14} className="text-blue-500" />
                          </div>
                          <span className="text-[0.65rem] uppercase font-bold text-gray-500">
                            Completed
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Assessment Area */}
                {selectedQuestion ? (
                  <Assessment
                    userObj={userObj}
                    question={selectedQuestion}
                    onCompleted={handleQuestionCompleted}
                    attemptsInfoForSelected={attemptsInfo[selectedQuestion?._id]}
                    refreshAttempts={fetchAttempts}
                    criteria={criteria}
                  />
                ) : null}
              </>
            )}
          </div>
        </div>
      </main>

      <GameIntroModal
        open={gameIntroOpen}
        onClose={() => setGameIntroOpen(false)}
        darkMode={darkMode}
        criteria={criteria}
        loading={loadingMetrics}
      />
    </div>
  );
};

export default SubjectiveQuestions;
