import { useState, useEffect, useRef } from "react";
import { useDarkMode } from "../../context/DarkModeContext.jsx";
import AppNotification from "../../components/ui/AppNotification.jsx";
import api from "../../services/api.js";
import { apiEndpoints } from "../../apiEndpoints.js";
import ExamSidebar from "../../components/mcq/Sidebar.jsx";
import QuestionCard from "../../components/mcq/QuestionCard.jsx";
import { useNavigate } from "react-router-dom";
import Shimmer from "../../components/ui/Shimmer.jsx";
import ConfirmModal from "../../components/ui/ConfirmModal.jsx";
import {
  FileQuestion,
  ClipboardList,
  CheckCircle2,
  CircleHelp,
  ArrowRight,
} from "lucide-react";
import SubjectiveIntroModal from "../../components/home/SubjectiveIntroModal.jsx";

const MCQs = ({ userObj }) => {
  const { darkMode } = useDarkMode();
  const navigate = useNavigate();
  const [notification, setNotification] = useState(null);
  const [mcqs, setMcqs] = useState([]);
  const [answers, setAnswers] = useState({});
  const [activeQuestion, setActiveQuestion] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [folderIds, setFolderIds] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showConfirm, setShowConfirm] = useState(false);
  const [unattemptedCount, setUnattemptedCount] = useState(0);
  const [subjectiveIntroOpen, setSubjectiveIntroOpen] = useState(false);
  const [criteria, setCriteria] = useState([]);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  // === Fetch MCQs ===
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);

        const params = {
          active: true,
          companyId: userObj?.company_id || null,
          departmentId: userObj?.department_id || null,
        };

        const { data } = await api.get(apiEndpoints.GET_ALL_MCQ_QUESTIONS, {
          params,
        });

        // Filter out Master Repository questions for learners
        const visibleData = (data || []).filter(q => !q.isMasterFolder);

        // Shuffle questions for randomized order
        const shuffle = (array) => {
          const shuffled = [...array];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          return shuffled;
        };

        const randomizedQ = shuffle(visibleData);
        const randomized = randomizedQ.map(q => {
          if (!q.options || q.options.length === 0) return q;
          // Store original index for each option to ensure correct submission
          const optionsWithIdx = q.options.map((opt, i) => ({ ...opt, originalIndex: i }));
          return {
            ...q,
            options: shuffle(optionsWithIdx)
          };
        });
        setMcqs(randomized);

        const folders = [
          ...new Map(
            randomized
              .filter((q) => q.folder && q.folderName)
              .map((q) => [q.folder, q.folderName])
          ).entries(),
        ].map(([id, name]) => ({ id, name }));

        folders.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

        setFolderIds(folders);
        setSelectedFolder(folders[0]?.id || null);
      } catch (error) {
        console.error(error);
        setNotification({ message: "Failed to load questions", type: "error" });
      } finally {
        setLoading(false);
      }
    })();
    fetchEvalMetrics();
  }, [userObj]);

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

  // === Filter visible questions ===
  const visibleQuestions = selectedFolder
    ? mcqs.filter((q) => q.folder === selectedFolder)
    : mcqs;

  const total = visibleQuestions.length;
  const answeredCount = visibleQuestions.filter(
    (q) => (answers[q._id] || []).length > 0
  ).length;

  // === Handle answer toggling ===
  const handleOptionToggle = (qid, optIdx, isMultiple) => {
    setAnswers((prev) => {
      const prevAns = prev[qid] || [];
      let updated;

      if (isMultiple) {
        updated = prevAns.includes(optIdx)
          ? prevAns.filter((i) => i !== optIdx)
          : [...prevAns, optIdx];
      } else {
        updated = prevAns.includes(optIdx) ? [] : [optIdx];
      }

      return { ...prev, [qid]: updated };
    });
  };

  // === Track active question for sidebar highlighting ===
  useEffect(() => {
    if (!visibleQuestions.length) return;

    const elements = visibleQuestions.map((q) =>
      document.getElementById(`question-${q._id}`)
    );
    const validEls = elements.filter(Boolean);
    if (!validEls.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let maxRatio = 0;
        let current = activeQuestion;

        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > maxRatio) {
            maxRatio = entry.intersectionRatio;
            current = visibleQuestions.findIndex(
              (q) => q._id === entry.target.id.replace("question-", "")
            );
          }
        }

        if (current !== activeQuestion) setActiveQuestion(current);
      },
      {
        root: null,
        rootMargin: "-40% 0px -40% 0px",
        threshold: Array.from({ length: 21 }, (_, i) => i / 20),
      }
    );

    validEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [visibleQuestions]);

  // === Final submission ===
  const handleFinalSubmit = async () => {
    const responses = Object.entries(answers).map(
      ([questionId, selectedOptions]) => {
        const q = mcqs.find((mq) => mq._id === questionId);
        const optionOrder = q?.options?.map((opt) => opt.originalIndex);
        return {
          questionId,
          selectedOptions, // indices in original array
          optionOrder, // [originalIndex, originalIndex, ...] in shuffled order
        };
      }
    );

    if (responses.length === 0) {
      setNotification({
        message: "Please answer at least one question.",
        type: "error",
      });
      return;
    }

    // Check for categories with ZERO answered questions
    const unattemptedFolders = folderIds.filter(f => {
      const qInF = mcqs.filter(q => q.folder === f.id);
      return !qInF.some(q => (answers[q._id] || []).length > 0);
    });

    if (unattemptedFolders.length > 0) {
      setUnattemptedCount(unattemptedFolders.length);
      setShowConfirm(true);
      return;
    }

    await performSubmission(responses);
  };

  const performSubmission = async (responses) => {
    try {
      setSubmitting(true);

      const res = await api.post(apiEndpoints.SUBMIT_MCQ_RESPONSE, {
        userId: userObj?._id,
        responses,
        questionOrder: mcqs.map(q => q._id)
      });

      const { batchId } = res.data;
      if (!batchId) throw new Error("No batchId returned from server.");

      navigate(`/mcq/results/${batchId}`, { state: { userId: userObj?._id } });
    } catch (err) {
      console.error(err);
      setNotification({ message: "Submission failed", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const onConfirmSubmit = () => {
    setShowConfirm(false);
    const responses = Object.entries(answers).map(
      ([questionId, selectedOptions]) => {
        const q = mcqs.find((mq) => mq._id === questionId);
        const optionOrder = q?.options?.map((opt) => opt.originalIndex);
        return {
          questionId,
          selectedOptions,
          optionOrder,
        };
      }
    );
    performSubmission(responses);
  };

  return (
    <div
      className={`flex flex-col sm:flex-row flex-1 relative ${darkMode ? "bg-black text-gray-100" : "bg-[#f8fafc] text-gray-800"
        }`}
    >
      {notification && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          duration={2000}
          onClose={() => setNotification(null)}
        />
      )}

      {/* Sidebar */}
      <ExamSidebar
        mcqs={visibleQuestions}
        answers={answers}
        activeQuestion={activeQuestion}
        darkMode={darkMode}
        onSubmit={handleFinalSubmit}
        submitting={submitting}
        presentFolderIds={folderIds}
        selectedFolder={selectedFolder}
        setSelectedFolder={setSelectedFolder}
        loading={loading}
        onJump={() => setSubjectiveIntroOpen(true)}
      />

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-2 sm:px-4 sm:px-8 py-4 sm:py-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-6">
          {/* Info Header */}
          {total > 0 && (
            <div
              className={`rounded-xl px-6 py-5 border transition-all duration-300 ${darkMode
                ? "bg-[#111827]/50 border-gray-800"
                : "bg-white border-gray-300 shadow-sm"
                }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                {/* Left side */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                    <h1
                      className={`flex items-center gap-2 text-lg font-semibold tracking-tight ${darkMode ? "text-gray-100" : "text-gray-900"
                        }`}
                    >
                      <div
                        className={`p-1.5 rounded-lg ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600"
                          }`}
                      >
                        <ClipboardList size={20} />
                      </div>

                      <span>
                        MCQ <span className="text-blue-600">Assessment</span>
                      </span>
                    </h1>

                    {/* Show badge if multiple categories exist */}
                    {folderIds.length > 1 && selectedFolder && (
                      <span
                        className={`text-[0.7rem] font-medium px-2 py-0.5 rounded-full border ${darkMode
                          ? "bg-gray-800 border-gray-700 text-gray-400"
                          : "bg-gray-50 border-gray-300 text-gray-500"
                          }`}
                      >
                        {folderIds.find((f) => f.id === selectedFolder)?.name}
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-500"
                      }`}
                  >
                    Select the most appropriate option(s) to demonstrate your understanding.
                  </p>

                  <div className={`flex flex-wrap items-center gap-1 text-sm font-medium ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                    <span>Assessment contains</span>
                    <span className="text-blue-500">
                      {total} {total === 1 ? "question" : "questions"}
                    </span>
                  </div>
                </div>

                {/* Right side */}
                <div
                  className={`flex items-center gap-2 text-xs sm:text-sm font-medium ${darkMode ? "text-gray-300" : "text-gray-700"
                    }`}
                >
                  <CheckCircle2
                    size={16}
                    className={darkMode ? "text-green-400" : "text-green-600"}
                  />
                  <span>
                    {answeredCount}/{total} answered
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Questions Section */}
          {loading ? (
            <div className="flex flex-col gap-6 mt-6">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className={`rounded-xl border p-6 ${darkMode
                    ? "bg-[#111827]/50 border-gray-800"
                    : "bg-white border-gray-300 shadow-sm"
                    }`}
                >
                  <div className="flex flex-col gap-4">
                    <Shimmer className="h-6 w-1/4 rounded-lg" />
                    <Shimmer className="h-4 w-full rounded-lg" />
                    <Shimmer className="h-4 w-3/4 rounded-lg" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                      {[...Array(4)].map((_, j) => (
                        <Shimmer key={j} className="h-12 w-full rounded-xl" />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : mcqs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[70vh] text-center">
              <FileQuestion
                size={90}
                className={darkMode ? "text-gray-500" : "text-gray-400"}
              />
              <h2
                className={`text-3xl font-semibold mb-2 ${darkMode ? "text-gray-300" : "text-gray-700"
                  }`}
              >
                No Questions Available
              </h2>
              <p
                className={`text-xl ${darkMode ? "text-gray-400" : "text-gray-600"
                  }`}
              >
                Please check back later for questions.
              </p>
            </div>
          ) : (
            visibleQuestions.map((q, i) => (
              <div key={q._id} id={`question-${q._id}`}>
                <QuestionCard
                  index={i}
                  question={q}
                  answers={answers}
                  handleOptionToggle={handleOptionToggle}
                  darkMode={darkMode}
                />
              </div>
            ))
          )}

          {/* Footer Summary */}
          {total > 0 && (
            <div
              className={`flex items-center justify-between rounded-xl px-6 py-4 mt-6 border ${darkMode
                ? "bg-[#111827]/50 border-gray-800 text-gray-300"
                : "bg-white border-gray-300 shadow-sm text-gray-700"
                }`}
            >
              <div className="flex items-center gap-3 text-sm">
                <div className={`p-1.5 rounded-lg ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600"}`}>
                  <CircleHelp size={18} />
                </div>
                <span>
                  Progress: Attempted <span className="font-bold text-blue-500">{answeredCount}</span> of {total} questions
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <CheckCircle2
                  size={16}
                  className={
                    answeredCount === total
                      ? "text-emerald-500"
                      : "text-gray-400"
                  }
                />
                <span className={answeredCount === total ? "text-emerald-500" : "text-gray-500"}>
                  {answeredCount === total
                    ? "Complete"
                    : `${total - answeredCount} Remaining`}
                </span>
              </div>
            </div>
          )}

          {/* Mobile-Only Submit Button */}
          {total > 0 && (
            <div className="sm:hidden mt-6 mb-4 flex justify-center">
              <button
                onClick={handleFinalSubmit}
                disabled={submitting || mcqs.length === 0}
                className={`cursor-pointer px-10 py-3.5 rounded-md font-bold transition-all text-base flex items-center justify-center gap-3 shadow-lg shadow-blue-500/20 active:scale-[0.98]
                  ${darkMode
                    ? "bg-blue-600 text-white hover:bg-blue-500 active:bg-blue-700"
                    : "bg-blue-500 text-white hover:bg-blue-600 active:bg-blue-700"
                  }`}
              >
                <CheckCircle2 size={20} />
                {submitting ? "Submitting..." : "Submit Assessment"}
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={onConfirmSubmit}
        title="Unattempted Categories!"
        message={`Are you sure you want to submit? You haven't answered any questions from ${unattemptedCount} ${unattemptedCount === 1 ? 'category' : 'categories'}.`}
        confirmText="Yes, Submit"
        cancelText="Cancel"
        darkMode={darkMode}
      />

      <SubjectiveIntroModal
        open={subjectiveIntroOpen}
        onClose={() => setSubjectiveIntroOpen(false)}
        darkMode={darkMode}
        criteria={criteria}
        loading={loadingMetrics}
      />
    </div>
  );
};

export default MCQs;
