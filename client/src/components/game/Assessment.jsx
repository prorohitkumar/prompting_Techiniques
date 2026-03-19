import { useState, useEffect } from "react";
import Loader from "../ui/Loader.jsx";
import Button from "../ui/Button.jsx";
import api from "../../services/api.js";
import { apiEndpoints } from "../../apiEndpoints.js";
import { useDarkMode } from "../../context/DarkModeContext.jsx";
import { Edit3, ClipboardList } from "lucide-react";

const Assessment = ({ userObj, level, setNotification, onLevelComplete, attempts, refreshAttempts, onResultChange }) => {
  const { darkMode } = useDarkMode();
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showResult, setShowResult] = useState(false);

  // Notify parent whenever result state changes
  useEffect(() => {
    if (onResultChange) {
      onResultChange({ result, showResult });
    }
  }, [result, showResult]);

  const MAX_ANSWER_LENGTH = 2500;

  if (!level) return <Loader />;

  const handleSubmit = async () => {
    if (!answer.trim()) {
      setNotification({ message: "Please write your answer.", type: "error" });
      return;
    }

    setResult(null);
    setShowResult(false);
    setLoading(true);

    try {
      const res = await api.post(apiEndpoints.SUBMIT_LEVEL_RESPONSE, {
        userId: userObj._id,
        levelId: level._id,
        userAnswer: answer.trim(),
        systemPromptId: level.systemPrompt || null,
      });

      // refresh attempts immediately
      if (refreshAttempts) await refreshAttempts(level._id);

      const assessment = res.data.assessment;
      setResult(assessment);
      setShowResult(true);

      if (assessment.pass && !assessment.forcedPass) {

        // NORMAL PASS
        setNotification({
          message: "Level passed. Great job!",
          type: "success",
        });
        if (onLevelComplete) onLevelComplete();

      } else if (assessment.pass && assessment.forcedPass) {
        // FORCED PASS (max attempts)
        setNotification({
          message: "Level auto-passed after reaching maximum attempts.",
          type: "error",
        });
        if (onLevelComplete) onLevelComplete();

      } else {
        // NORMAL FAIL
        setNotification({
          message: "Level failed. Try again after reviewing the feedback.",
          type: "error",
        });
      }

    } catch (error) {
      console.error(error);

      // always refresh attempts after API failure
      if (refreshAttempts) await refreshAttempts(level._id);

      const backendMsg = error?.response?.data?.error;
      const attemptsUsed = error?.response?.data?.attemptsUsed;
      const maxAttempts = error?.response?.data?.maxAttempts;

      // MAX ATTEMPTS HANDLING (same as subjective version)
      if (attemptsUsed >= maxAttempts && error?.response?.data?.assessment?.forcedPass) {
        setNotification({
          message: `Maximum attempts reached (${attemptsUsed}/${maxAttempts}). Next level has been unlocked.`,
          type: "error",
        });
        if (onLevelComplete) onLevelComplete();

        setLoading(false);
        return;
      }

      if (backendMsg === "No system prompt attached") {
        setNotification({ message: backendMsg, type: "error" });
      } else {
        setNotification({
          message: "Failed to submit response",
          type: "error",
        });
      }

    } finally {
      setLoading(false);
    }
  };

  const isSuperAdmin = userObj?.role && userObj.role.toLowerCase() === '5up3radm1n';

  return (
    <div className="w-full">
      <div>
        <div className="space-y-4">
          <div className="flex items-end justify-between px-1 gap-4">

            {/* LEFT — icon + title */}
            <div className="flex items-center gap-2">
              <Edit3 size={16} className="text-blue-500 flex-shrink-0" />
              <h3
                className={`text-sm font-semibold tracking-tight ${darkMode ? "text-gray-300" : "text-gray-700"
                  }`}
              >
                Your Prompt Response
              </h3>
            </div>

            {/* RIGHT — attempts */}
            {attempts && !isSuperAdmin && (
              <div className="flex flex-col items-end gap-1 text-right">
                <div
                  className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg border text-[0.8rem] font-bold transition-all ${attempts.attemptsLeft <= 1
                    ? "bg-red-500/10 text-red-500 border-red-500/30 animate-pulse"
                    : "bg-amber-500/5 text-amber-500 border-amber-500/20"
                    }`}
                >
                  <span className="uppercase tracking-wider opacity-60">Attempts</span>
                  <span className="opacity-20">|</span>
                  <span>
                    {attempts.attemptsLeft} of {attempts.maxAttempts} left
                  </span>
                </div>

                <span
                  className={`text-[10px] font-bold uppercase tracking-widest opacity-40 ${darkMode ? "text-slate-400" : "text-slate-600"
                    }`}
                >
                  {attempts.attemptsLeft === 0
                    ? "Max attempts reached. Auto-passed."
                    : "5 attempts max • Auto-unlock on 5th"}
                </span>
              </div>
            )}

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
            placeholder="Write your answer here..."
            disabled={loading}
            rows={10}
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
    </div>
  );
};

export default Assessment;
