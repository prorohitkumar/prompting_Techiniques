import { CheckCircle, XCircle } from "lucide-react";

export default function MetaInfo({ data, darkMode, isMCQ }) {
  return (
    <div
      className={`flex flex-wrap justify-between items-center text-sm gap-y-3 ${
        darkMode ? "text-gray-300" : "text-gray-700"
      }`}
    >
      {/* Date */}
      <div className="flex items-center justify-start text-center w-full sm:w-auto">
        <span className="font-semibold">
          Date: {new Date(data.createdAt || data.date).toLocaleString()}
        </span>
      </div>

      {/* Score (only for Subjective / Game) */}
      {!isMCQ && (
        <div className="flex items-center justify-start text-center w-full sm:w-auto">
          <span className="font-semibold">
            Score: {data.assessment?.totalScore ?? "N/A"}/
            {Object.keys(data.assessment?.scores || {}).length ?? "N/A"}
          </span>
        </div>
      )}

      {/* Result */}
      <div className="flex items-center justify-start text-center gap-2 w-full sm:w-auto">
        <span className="font-semibold">Result:</span>
        {isMCQ ? (
          data.isCorrect ? (
            <span className="flex items-center gap-1 text-emerald-500 font-semibold">
              <CheckCircle className="w-4 h-4" /> Correct
            </span>
          ) : (
            <span className="flex items-center gap-1 text-red-500 font-semibold">
              <XCircle className="w-4 h-4" /> Incorrect
            </span>
          )
        ) : data.assessment?.pass ? (
          <span className="flex items-center gap-1 text-emerald-500 font-semibold">
            <CheckCircle className="w-4 h-4" /> Passed
          </span>
        ) : (
          <span className="flex items-center gap-1 text-red-500 font-semibold">
            <XCircle className="w-4 h-4" /> Failed
          </span>
        )}
      </div>
    </div>
  );
}
