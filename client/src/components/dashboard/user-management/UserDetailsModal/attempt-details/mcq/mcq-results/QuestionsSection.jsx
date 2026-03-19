import { CheckCircle, XCircle, AlertTriangle, MinusCircle, Layers, Italic } from "lucide-react";

const QuestionsSection = ({ questions, darkMode, activeCategory }) => {
  if (!questions || questions.length === 0)
    return (
      <div
        className={`rounded-xl border p-6 text-center ${darkMode
          ? "bg-[#111827]/50 border-gray-800 text-gray-400"
          : "bg-white border-gray-300 text-gray-600"
          }`}
      >
        {activeCategory
          ? "No questions found for this section."
          : "No questions to display."}
      </div>
    );

  return (
    <div
      className={`sm:rounded-xl border p-5 sm:p-6 shadow-md ${darkMode
        ? "bg-[#111827]/50 border-gray-800 text-gray-100"
        : "bg-white border-gray-300 text-gray-900"
        }`}
    >
      <h2 className="text-lg sm:text-xl font-semibold mb-4">
        Category Questions
      </h2>

      <div className="space-y-6">
        {questions.map((q, idx) => {
          const isCorrect = q.isCorrect === true;
          const isIncorrect = q.isCorrect === false;

          const selected = q.selectedOptions || [];
          const correct = q.correctAnswers || [];

          const getOptionState = (index) => {
            const isSelected = selected.includes(index);
            const isAnswer = correct.includes(index);
            if (isSelected && isAnswer) return "selected-correct";
            if (isSelected && !isAnswer) return "selected-wrong";
            if (!isSelected && isAnswer) return "missed-correct";
            return "neutral";
          };

          // Highlight by correctness
          const cardHighlight = isCorrect
            ? darkMode
              ? "border-emerald-500/30 bg-emerald-500/5 text-gray-100"
              : "border-emerald-200 bg-emerald-50/50 text-gray-900"
            : isIncorrect
              ? darkMode
                ? "border-red-500/30 bg-red-500/5 text-gray-100"
                : "border-red-200 bg-red-50/50 text-gray-900"
              : darkMode
                ? "border-gray-800 bg-gray-900/40 text-gray-100"
                : "border-gray-300 bg-gray-50/50 text-gray-900";

          // Determine question type label
          const isMultiple = q.questionType === "multiple";
          const typeLabel = isMultiple ? "Multiple Select" : "Single Choice";

          return (
            <div
              key={q.questionId || idx}
              id={`question-${q.questionNum ?? idx + 1}`}
              className={`rounded-lg border p-5 transition-all ${cardHighlight}`}
            >
              {/* Top Header */}
              <div className="flex flex-wrap items-start justify-between mb-3 gap-y-2">
                <div>
                  <h3 className="font-semibold text-base">
                    Question {idx + 1}
                  </h3>

                  {/* Question Type Badge */}
                  <div
                    className={`inline-flex items-center gap-1 text-[0.65rem] font-bold uppercase tracking-tight mt-1 px-2 py-0.5 rounded-md border ${darkMode
                      ? "border-gray-800 bg-gray-900 text-gray-400"
                      : "border-gray-300 bg-white text-gray-600 shadow-sm"
                      }`}
                  >
                    <Layers size={12} />
                    {typeLabel}
                  </div>
                </div>

                {/* Status indicator */}
                <div className="flex items-center gap-1">
                  {isCorrect ? (
                    <>
                      <CheckCircle
                        size={18}
                        className={
                          darkMode ? "text-emerald-400" : "text-emerald-600"
                        }
                      />
                      <span className="text-sm font-medium text-emerald-500">
                        Correct
                      </span>
                    </>
                  ) : isIncorrect ? (
                    <>
                      <XCircle
                        size={18}
                        className={
                          darkMode ? "text-red-400" : "text-red-600"
                        }
                      />
                      <span className="text-sm font-medium text-red-500">
                        Incorrect
                      </span>
                    </>
                  ) : (
                    <>
                      <MinusCircle
                        size={18}
                        className={
                          darkMode ? "text-gray-400" : "text-gray-500"
                        }
                      />
                      <span className="text-sm font-medium text-gray-400">
                        Not Attempted
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Question Text */}
              <p className="text-sm mb-4">
                <strong className="text-blue-500">Q:</strong>{" "}
                {q.questionText || "Question text not available."}
              </p>

              {/* Options */}
              <div className="space-y-3 mt-3">
                {q.options?.map((opt, index) => {
                  const state = getOptionState(index);
                  const isSelected = selected.includes(index);

                  const borderClass =
                    state === "selected-correct"
                      ? "border-emerald-600"
                      : state === "selected-wrong"
                        ? "border-red-500"
                        : state === "missed-correct"
                          ? "border-emerald-400"
                          : darkMode
                            ? "border-gray-700"
                            : "border-gray-300";

                  const bgClass =
                    state === "selected-correct"
                      ? darkMode
                        ? "bg-emerald-900/30"
                        : "bg-emerald-100"
                      : state === "selected-wrong"
                        ? darkMode
                          ? "bg-red-900/25"
                          : "bg-red-100"
                        : state === "missed-correct"
                          ? darkMode
                            ? "bg-emerald-900/10"
                            : "bg-emerald-50/60"
                          : darkMode
                            ? "bg-gray-900"
                            : "bg-white";

                  const textClass =
                    state === "selected-correct"
                      ? "text-emerald-500"
                      : state === "selected-wrong"
                        ? "text-red-400"
                        : state === "missed-correct"
                          ? "text-emerald-400"
                          : darkMode
                            ? "text-gray-100"
                            : "text-gray-800";

                  const label =
                    state === "selected-correct"
                      ? {
                        icon: CheckCircle,
                        text: "Your choice • Correct",
                        color: "text-emerald-500",
                      }
                      : state === "selected-wrong"
                        ? {
                          icon: XCircle,
                          text: "Your choice • Incorrect",
                          color: "text-red-500",
                        }
                        : state === "missed-correct"
                          ? {
                            icon: AlertTriangle,
                            text: "Missed correct answer",
                            color: "text-amber-500",
                          }
                          : null;

                  const Icon = label?.icon;

                  return (
                    <div
                      key={index}
                      className={`p-3 rounded-md border ${borderClass} ${bgClass} flex flex-col gap-1 transition-all`}
                    >
                      <div className="flex items-center justify-between">
                        <p className={`text-sm ${textClass}`}>
                          <strong>{String.fromCharCode(65 + index)}.</strong>{" "}
                          {opt.text}
                        </p>
                        {state.includes("correct") && (
                          <CheckCircle
                            size={16}
                            className={
                              state === "missed-correct"
                                ? "text-emerald-400 opacity-70"
                                : "text-emerald-500"
                            }
                          />
                        )}
                      </div>

                      {label && (
                        <div className="flex items-center gap-1 mt-1">
                          <Icon className={`w-3.5 h-3.5 ${label.color}`} />
                          <span
                            className={`text-xs font-semibold uppercase tracking-wide ${label.color}`}
                          >
                            {label.text}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* Rationale / Explanation */}
              {/* Rationale / Explanation */}
              {q.rationale && (
                <div
                  className={`mt-4 text-sm rounded-md p-3 border ${darkMode
                    ? "border-gray-700 bg-gray-800/40 text-gray-200"
                    : "border-gray-200 bg-gray-100 text-gray-800"
                    }`}
                >
                  <strong
                    className={`${darkMode ? "text-gray-100" : "text-gray-900"}`}
                  >
                    Explanation:
                  </strong>{" "}
                  <span className="italic">{q.rationale}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default QuestionsSection;
