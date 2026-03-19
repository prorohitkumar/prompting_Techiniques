import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Sparkles, ArrowUpRight, AlertTriangle } from "lucide-react";
import { useDarkMode } from "../context/DarkModeContext.jsx";
import CriteriaPopover from "./CriteriaPopover.jsx";
import api from "../services/api.js";
import { apiEndpoints } from "../apiEndpoints.js";

const LLM_ResultSection = ({ result }) => {
  const { darkMode } = useDarkMode();
  const [metrics, setMetrics] = useState([]);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await api.get(apiEndpoints.GET_EVALUATION_METRICS);
        setMetrics(res.data || []);
      } catch (err) {
        console.error("Failed to load metrics:", err);
      }
    };
    fetchMetrics();
  }, []);

  if (!result) return null;

  // --- PRE VALIDATION FAIL ---
  if (result.preValidationFailResponse) {
    const message =
      result.preValidationFailResponse?.message ||
      result.preValidationFailResponse ||
      "Something went wrong in this scenario.";
    return (
      <div
        className={`mt-8 md:mt-10 rounded-md p-5 sm:p-6 md:p-8 shadow-lg border-l-4 flex items-start gap-3 ${darkMode
          ? "bg-yellow-900/20 border-yellow-500 text-yellow-200"
          : "bg-yellow-50 border-yellow-500 text-yellow-800"
          }`}
      >
        <AlertTriangle className="w-6 h-6 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-base mb-1">Pre-Validation Notice</h4>
          <p className="text-sm leading-relaxed whitespace-pre-line">
            {message}
          </p>
        </div>
      </div>
    );
  }

  const getRatingStyle = () => {
    if (result.pass === false) {
      return {
        text: "Try again! All required criteria must be met.",
        color: darkMode ? "text-red-300" : "text-red-700",
        bg: darkMode
          ? "bg-red-900/40 border-red-700"
          : "bg-red-100 border-red-300",
      };
    }

    switch (result.overallRating) {
      case "poor": // red
        return {
          text: "Try again! Every attempt makes you better.",
          color: darkMode ? "text-red-300" : "text-red-700",
          bg: darkMode ? "bg-red-900/40 border-red-700" : "bg-red-100 border-red-300",
        };

      case "average": // yellow
        return {
          text: "Nice try! Refine your answer and aim higher.",
          color: darkMode ? "text-yellow-200" : "text-yellow-700",
          bg: darkMode ? "bg-yellow-900/40 border-yellow-700" : "bg-yellow-100 border-yellow-300",
        };

      case "good": // green
        return {
          text: "Excellent! You passed this assessment. 🎉",
          color: darkMode ? "text-green-200" : "text-green-700",
          bg: darkMode ? "bg-green-900/40 border-green-700" : "bg-green-100 border-green-300",
        };

      default:
        return null;
    }
  };

  const getContainerStyle = () => {
    // FAIL / POOR → red border
    if (result.pass === false || result.overallRating === "poor") {
      return darkMode
        ? "bg-black/70 border-red-600 text-gray-100"
        : "bg-white border-red-400 text-gray-900";
    }

    // AVERAGE → yellow border
    if (result.overallRating === "average") {
      return darkMode
        ? "bg-black/70 border-yellow-500 text-gray-100"
        : "bg-white border-yellow-400 text-gray-900";
    }

    // GOOD / PASS → green border
    if (result.overallRating === "good") {
      return darkMode
        ? "bg-black/70 border-green-600 text-gray-100"
        : "bg-white border-green-400 text-gray-900";
    }

    // DEFAULT
    return darkMode
      ? "bg-black/70 border-white/10 text-gray-100"
      : "bg-white border-gray-200 text-gray-900";
  };


  const rating = getRatingStyle();

  const totalScore =
    typeof result.totalScore === "number"
      ? result.totalScore
      : Object.values(result.scores || {}).reduce((sum, val) => sum + (val || 0), 0);

  const maxScore = Object.keys(result.scores || {}).length;

  const findMetric = (key) => metrics.find((m) => m.name.toLowerCase() === key.toLowerCase());

  const requiredMetrics = metrics.filter(m => m.category === "required");
  const optionalMetrics = metrics.filter(m => m.category !== "required");

  const requiredCount = requiredMetrics.length;
  const optionalCount = optionalMetrics.length;

  // must pass at least half of optional → round up
  const optionalNeeded = Math.ceil(optionalCount / 2);


  return (
    <div
      className={`mt-8 md:mt-4 rounded-md p-5 sm:p-6 md:p-8 shadow-xl border transition-all duration-300 ${getContainerStyle()}`}
    >
      {/* Overall Rating */}
      {rating && (
        <div
          className={`text-center border ${rating.bg} ${rating.color} text-sm sm:text-base font-semibold py-2 px-4 rounded-lg mb-6 sm:mb-8`}
        >
          {rating.text}
        </div>
      )}

      {/* Passing Requirements Message */}
      {!result.pass && (
        <div
          className={`mb-6 p-3 rounded-lg text-sm ${darkMode
            ? "bg-white/5 border border-white/10 text-gray-300"
            : "bg-gray-50 border border-gray-300 text-gray-700"
            }`}
        >
          <strong>Note:</strong> To pass this challenge, you must meet <span className="font-semibold">{requiredCount}</span> required
          {requiredCount === 1 ? " criterion" : " criteria"} and at least
          <span className="font-semibold"> {optionalNeeded}</span> optional
          {optionalNeeded === 1 ? " criterion" : " criteria"}.
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {Object.entries(result.scores || {}).map(([metricKey, metricValue]) => {
          const metric = findMetric(metricKey);
          const label = metric?.name || metricKey;
          const description = metric?.description || "";
          const category = metric?.category || "optional";
          const passed = Number(metricValue) === 1;

          return (
            <CriteriaPopover
              key={metricKey}
              label={label}
              criteriaKey={metricKey}
              description={description}
            >
              <div
                className={`flex justify-between items-center p-3 sm:p-4 rounded-lg border transition-all
            ${passed
                    ? darkMode
                      ? "bg-black/30 border-gray-700 hover:bg-white/5"
                      : "bg-gray-100 border-gray-300 hover:bg-gray-200"
                    : darkMode
                      ? "bg-red-900/20 border-red-600 hover:bg-red-900/30"
                      : "bg-red-200 border-red-300 hover:bg-red-100"
                  }
          `}
              >
                <div className="min-w-0 flex-1 pr-2">
                  <div className="font-semibold text-sm truncate">{label}</div>

                  <div
                    className={`text-xs italic ${category === "required"
                      ? darkMode
                        ? "text-red-400"
                        : "text-red-600"
                      : darkMode
                        ? "text-gray-400"
                        : "text-gray-500"
                      }`}
                  >
                    {category === "required" ? "Required" : "Optional"}
                  </div>
                </div>

                {passed ? (
                  <CheckCircle
                    className={`w-5 h-5 flex-shrink-0 ${darkMode ? "text-green-400" : "text-green-600"
                      }`}
                  />
                ) : (
                  <XCircle
                    className={`w-5 h-5 flex-shrink-0 ${darkMode ? "text-red-400" : "text-red-600"
                      }`}
                  />
                )}
              </div>
            </CriteriaPopover>
          );
        })}
      </div>

      {/* Total Score */}
      <div className="mt-8 text-center">
        <div className="text-xs uppercase tracking-wider opacity-70">
          Total Score
        </div>
        <div className="text-3xl font-bold mt-1 flex items-baseline justify-center gap-1">
          <span>{totalScore}</span>
          {maxScore > 0 && <span className="text-3xl opacity-70">/ {maxScore}</span>}
        </div>
      </div>

      {/* Feedback */}
      {result.feedback && (
        <div className="mt-8">
          <h4 className="font-semibold mb-3 flex items-center gap-2 text-base sm:text-lg flex-wrap">
            <Sparkles className="w-4 h-4 text-yellow-400" />
            Detailed Feedback
          </h4>

          <p
            className={`text-sm sm:text-base leading-relaxed ${darkMode ? "text-gray-300" : "text-gray-700"
              }`}
          >
            {result.feedback}
          </p>
        </div>
      )}

      {/* Strengths */}
      {result.strengths?.length > 0 && (
        <div className="mt-8">
          <h4 className="font-semibold mb-3 flex items-center gap-2 text-base sm:text-lg flex-wrap">
            <CheckCircle className="w-4 h-4 text-green-400" />
            Strengths
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
            {result.strengths.map((s, i) => (
              <div
                key={i}
                className={`p-3 sm:p-4 rounded-md text-sm transition-all border ${darkMode
                  ? "bg-green-500/10 border-green-400/20 hover:bg-green-500/20"
                  : "bg-green-100 border-green-300 hover:bg-green-100"
                  }`}
              >
                {s}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Improvements */}
      {result.improvements?.length > 0 && (
        <div className="mt-8">
          <h4 className="font-semibold mb-3 flex items-center gap-2 text-base sm:text-lg flex-wrap">
            <ArrowUpRight className="w-4 h-4 text-blue-400" />
            Ways to Reach Your Full Potential
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
            {result.improvements.map((imp, i) => (
              <div
                key={i}
                className={`p-3 sm:p-4 rounded-xl text-sm transition-all border ${darkMode
                  ? "bg-blue-500/10 border-blue-400/20 hover:bg-blue-500/20"
                  : "bg-blue-100 border-blue-300 hover:bg-blue-100"
                  }`}
              >
                {imp}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LLM_ResultSection;
