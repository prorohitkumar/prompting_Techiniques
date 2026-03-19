import {
  BarChart3,
  CheckCircle2,
  XCircle,
  MinusCircle,
  CircleHelp,
  Trophy,
} from "lucide-react";

const PerformanceSummary = ({ results = {}, hasMultipleCategories, overallScore, darkMode }) => {
  const totalQuestions =
    results?.totalQuestions ??
    results?.total ??
    results?.results?.length ??
    0;

  const correctCount = results?.correct ?? 0;
  const attemptedCount =
    results?.attempted ??
    results?.results?.filter((r) => r.isCorrect !== null).length ??
    0;

  const incorrectCount = Math.max(attemptedCount - correctCount, 0);
  const unattemptedCount = Math.max(totalQuestions - attemptedCount, 0);
  const score =
    totalQuestions > 0
      ? Math.round((correctCount / totalQuestions) * 100)
      : 0;

  const textSub = darkMode ? "text-gray-400" : "text-gray-500";
  const categoryName = results?.categoryName;

  return (
    <div
      className={`sm:rounded-xl border p-5 sm:p-6 shadow-md ${darkMode
        ? "bg-[#111827]/50 border-gray-800 text-gray-100"
        : "bg-white border-gray-300 text-gray-900"
        }`}
    >
      {/* ===== Header Section ===== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold">
            Performance Summary
          </h2>

          {categoryName && (
            <p className={`text-sm ${textSub}`}>
              Category:{" "}
              <span
                className={
                  darkMode
                    ? "text-blue-500 font-medium"
                    : "text-blue-700 font-medium"
                }
              >
                {categoryName}
              </span>
            </p>
          )}

          <p className={`text-sm ${textSub}`}>
            Review your performance for this attempt. You can view it again on your dashboard under the MCQ Attempts section.
          </p>
        </div>

        {/* Overall Score (only if multiple categories) */}
        {typeof overallScore === "number" && hasMultipleCategories && (
          <div
            className={`mt-3 sm:mt-0 flex items-center gap-2 px-4 py-2 rounded-lg border font-semibold ${darkMode
              ? "bg-purple-500/10 border-purple-500/30 text-purple-400"
              : "bg-purple-50 border-purple-300 text-purple-700"
              }`}
          >
            <Trophy
              size={20}
              className={darkMode ? "text-purple-400" : "text-purple-600"}
            />
            <span className="text-sm">Overall Score:</span>
            <span className="text-lg font-bold">{overallScore}%</span>
          </div>
        )}
      </div>

      {/* ===== Stats Grid ===== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-center">
        {/* Score */}
        <div
          className={`flex flex-col items-center justify-center p-4 rounded-md ${darkMode ? "bg-blue-600/10" : "bg-blue-50"
            }`}
        >
          <BarChart3
            size={26}
            className={darkMode ? "text-blue-500" : "text-blue-600"}
          />
          <span
            className={`text-3xl font-bold ${darkMode ? "text-blue-500" : "text-blue-600"
              }`}
          >
            {score}%
          </span>
          <span className="text-sm mt-1 font-semibold">
            {hasMultipleCategories ? "Category Score" : "Overall Score"}
          </span>
        </div>

        {/* Correct */}
        <div
          className={`flex flex-col items-center justify-center p-4 rounded-md ${darkMode ? "bg-emerald-500/10" : "bg-emerald-50"
            }`}
        >
          <CheckCircle2
            size={22}
            className={darkMode ? "text-emerald-400" : "text-emerald-600"}
          />
          <span className="font-semibold text-2xl">{correctCount}</span>
          <span className="text-sm text-emerald-500 mt-1 font-semibold">
            Correct
          </span>
        </div>

        {/* Incorrect */}
        <div
          className={`flex flex-col items-center justify-center p-4 rounded-md ${darkMode ? "bg-red-500/10" : "bg-red-50"
            }`}
        >
          <XCircle
            size={22}
            className={darkMode ? "text-red-400" : "text-red-500"}
          />
          <span className="font-semibold text-2xl">{incorrectCount}</span>
          <span className="text-sm text-red-500 mt-1 font-semibold">
            Incorrect
          </span>
        </div>

        {/* Unattempted */}
        <div
          className={`flex flex-col items-center justify-center p-4 rounded-md ${darkMode ? "bg-gray-500/10" : "bg-gray-100"
            }`}
        >
          <MinusCircle
            size={22}
            className={darkMode ? "text-gray-400" : "text-gray-500"}
          />
          <span className="font-semibold text-2xl">{unattemptedCount}</span>
          <span className="text-sm text-gray-400 mt-1 font-semibold">
            Unattempted
          </span>
        </div>

        {/* Attempted */}
        <div
          className={`flex flex-col items-center justify-center p-4 rounded-md ${darkMode ? "bg-blue-600/10" : "bg-blue-50"
            }`}
        >
          <CircleHelp
            size={22}
            className={darkMode ? "text-blue-500" : "text-blue-600"}
          />
          <span className="font-semibold text-2xl">{attemptedCount}</span>
          <span className="text-sm text-blue-500 mt-1 font-semibold">
            Attempted
          </span>
        </div>
      </div>
    </div>
  );
};

export default PerformanceSummary;
