import { useState, useEffect } from "react";
import { Edit3, ClipboardList } from "lucide-react";
import Button from "../ui/Button.jsx";
import AppNotification from "../ui/AppNotification.jsx";
import api from "../../services/api.js";
import { apiEndpoints } from "../../apiEndpoints.js";
import { useDarkMode } from "../../context/DarkModeContext.jsx";
import LLM_ResultSection from "../LLM_ResultSection.jsx";

const Assessment = ({
  userObj,
  question,
  onCompleted,
  attemptsInfoForSelected,
  refreshAttempts,
  criteria,
}) => {
  const { darkMode } = useDarkMode();
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [notification, setNotification] = useState(null);

  const MAX_ANSWER_LENGTH = 2500;

  useEffect(() => {
    if (question?._id) {
      setAnswer("");
      setResult(null);
      setShowResult(false);
    }
  }, [question?._id]);

  const getFeedbackMessage = (assessment, criteria) => {
    if (!assessment || !assessment.scores || !criteria || criteria.length === 0) {
      return "Question failed. Try again after reviewing the feedback.";
    }

    const normalize = (str = "") => str.toLowerCase().replace(/\s+/g, "");
    const scores = assessment.scores;
    const requiredMetrics = criteria.filter((m) => m.category === "required");

    if (requiredMetrics.length === 0) {
      return "Question failed. Try again after reviewing the feedback.";
    }

    let failedRequiredCount = 0;
    requiredMetrics.forEach((metric) => {
      const metricNameNormalized = normalize(metric.name);
      const scoreKey = Object.keys(scores).find(
        (k) => normalize(k) === metricNameNormalized
      );
      const val = scoreKey ? scores[scoreKey] : null;
      const passed = val === 1 || val === true;
      if (!passed) {
        failedRequiredCount++;
      }
    });

    if (failedRequiredCount === requiredMetrics.length) {
      return "You did not meet the required criteria";
    }
    if (failedRequiredCount === 1) {
      return "Good attempt, can improve after checking the evaluation";
    }
    if (failedRequiredCount === 2) {
      return "Could be a better attempt, please check evaluation";
    }

    return "Good try, keep improving and check the evaluation for details.";
  };

  const handleSubmit = async () => {
    if (!answer.trim()) {
      setNotification({ message: "Please write an answer.", type: "error" });
      return;
    }

    setResult(null);
    setShowResult(false);
    setLoading(true);

    try {
      const res = await api.post(apiEndpoints.SUBMIT_SUBJECTIVE_RESPONSE, {
        userId: userObj._id,
        questionId: question._id,
        question: question.question,
        userAnswer: answer.trim(),
        systemPromptId: question.systemPrompt || null,
      });

      await refreshAttempts(question._id);

      setResult(res.data.assessment);
      setShowResult(true);

      const passed = res.data?.assessment?.pass === true;

      if (passed) {
        setNotification({
          message: "You passed this question! Great job!",
          type: "success",
        });
        onCompleted?.(question._id);
      } else {
        const failureMsg = getFeedbackMessage(res.data.assessment, criteria);
        setNotification({
          message: failureMsg,
          type: "error",
        });
      }
    } catch (error) {
      const backendMsg = error?.response?.data?.error;
      const maxAttempts = error?.response?.data?.maxAttempts;
      const attemptsUsed = error?.response?.data?.attemptsUsed;

      await refreshAttempts(question._id);

      if (attemptsUsed >= maxAttempts) {
        setNotification({
          message: `You have reached the maximum number of attempts (${attemptsUsed}/${maxAttempts}).`,
          type: "error"
        });
        setLoading(false);
        return;
      }

      if (backendMsg === "No system prompt attached") {
        setNotification({ message: backendMsg, type: "error" });
      } else {
        setNotification({
          message: "Failed to submit answer",
          type: "error",
        });
      }
    }

    setLoading(false);
  };

  const isSuperAdmin = userObj?.role && userObj.role.toLowerCase() === '5up3radm1n';

  return (
    <div className="w-full">
      {notification && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          duration={2200}
          onClose={() => setNotification(null)}
        />
      )}

      <div className="w-full">
        <div
          className={`${darkMode
            ? "bg-[#111827]/50 border-gray-800"
            : "bg-white border-gray-300 shadow-sm"
            } lg:rounded-xl p-8 transition-all duration-300 border`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <div className={`p-1.5 rounded-lg ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600"}`}>
                <ClipboardList size={20} />
              </div>
              <h2 className={`text-lg font-semibold ${darkMode ? "text-slate-100" : "text-slate-900"}`}>
                Assessment <span className="text-blue-600">Context</span>
              </h2>
            </div>

            {attemptsInfoForSelected && !isSuperAdmin && (
              <div className="flex flex-col items-end gap-1.5">
                <div
                  className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg border text-[0.8rem] font-bold transition-all ${attemptsInfoForSelected.attemptsLeft <= 1
                    ? "bg-red-500/10 text-red-500 border-red-500/30 animate-pulse"
                    : "bg-amber-500/5 text-amber-500 border-amber-500/20"
                    }`}
                >
                  <span className="uppercase tracking-wider opacity-60">Attempts</span>
                  <span className="opacity-20">|</span>
                  <span>{attemptsInfoForSelected.attemptsLeft} of {attemptsInfoForSelected.maxAttempts} left</span>
                </div>
                {attemptsInfoForSelected.attemptsLeft === 0 ? (
                  <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">
                    Attempt Limit Reached. This question is now locked.
                  </span>
                ) : (
                  <span className={`text-[10px] font-bold uppercase tracking-widest opacity-40 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {attemptsInfoForSelected.attemptsLeft <= 2 ? "Final chances to pass" : "Max Limit: 5 Attempts"}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* QUESTION TEXT */}
          <div
            className={`text-base leading-relaxed whitespace-pre-line break-words rounded-xl p-6 mb-8 border shadow-sm ${darkMode
              ? "bg-[#0b0f1a] border-gray-800 text-gray-300"
              : "bg-gray-50 border-gray-300 text-gray-700"
              }`}
          >
            {(() => {
              const text = question.question || "";
              const linkRegex = /(https?:\/\/[^\s]+)/g;
              const parts = text.split(linkRegex);
              return parts.map((part, i) =>
                linkRegex.test(part) ? (
                  <a
                    key={i}
                    href={part}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 underline underline-offset-4 break-all hover:text-blue-400 transition-colors"
                  >
                    {part}
                  </a>
                ) : (
                  <span key={i}>{part}</span>
                )
              );
            })()}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 px-1">
              <Edit3 size={16} className="text-blue-500" />
              <h3 className={`text-sm font-semibold tracking-tight ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                Your Response
              </h3>
            </div>

            <textarea
              value={answer}
              onChange={(e) => {
                let value = e.target.value;
                if (value.length > MAX_ANSWER_LENGTH) {
                  value = value.slice(0, MAX_ANSWER_LENGTH);
                  setNotification({
                    message: `Maximum limit of ${MAX_ANSWER_LENGTH} characters reached.`,
                    type: "error",
                  });
                }
                setAnswer(value);
              }}
              disabled={loading}
              rows={12}
              placeholder="Begin typing your response..."
              className={`w-full p-5 rounded-xl shadow-sm resize-none custom-scroll focus:outline-none transition-all duration-200 text-base ${darkMode
                ? "bg-[#0b0f1a] border border-gray-800 text-gray-100 focus:border-blue-500/50"
                : "bg-white border border-gray-300 text-gray-900 focus:border-blue-500"
                }`}
            />

            <div className="flex items-center justify-between pt-2">
              <div className="flex flex-col gap-1">
                <span className={"text-[0.7rem] font-bold uppercase tracking-tight text-gray-500"}>
                  Character Limit
                </span>
                <div className="flex items-center gap-3">
                  <div className={`h-1 w-32 rounded-full ${darkMode ? 'bg-gray-800' : 'bg-gray-300'}`}>
                    <div
                      className={`h-full transition-all duration-300 ${answer.length > MAX_ANSWER_LENGTH * 0.9 ? 'bg-red-500' : 'bg-blue-500'}`}
                      style={{ width: `${(answer.length / MAX_ANSWER_LENGTH) * 100}%` }}
                    />
                  </div>
                  <span className={`text-[0.7rem] font-medium ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                    {answer.length} / {MAX_ANSWER_LENGTH}
                  </span>
                </div>
              </div>

              <Button
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? "Processing..." : "Submit Response"}
              </Button>
            </div>
          </div>
        </div>

        {showResult && result && <LLM_ResultSection result={result} />}
      </div>
    </div>
  );
};

export default Assessment;
