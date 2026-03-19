import { useState } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import CriteriaPopover from "../../../../CriteriaPopover.jsx";

export default function SubjectiveSection({ data, darkMode, metrics }) {
  const normalize = (str = "") => str.toLowerCase().replace(/\s+/g, "");
  const getMetricInfo = (key) => {
    const match = metrics.find((m) => normalize(m.name) === normalize(key));
    return (
      match || {
        name: key,
        category: "optional",
        description: "No description available.",
      }
    );
  };

  const feedback = data.assessment?.feedback;
  const strengths = data.assessment?.strengths;
  const improvements = data.assessment?.improvements;

  return (
    <>
      {/* Question Info */}
      {data.question && typeof data.question === "object" && (
        <div
          className={`overflow-hidden rounded-lg border shadow-sm ${darkMode
            ? "bg-gray-800/70 border-gray-700"
            : "bg-gray-50 border-gray-200"
            }`}
        >
          <div className="p-5 space-y-3">
            <h3 className="text-xl font-semibold text-indigo-500">
              Question {data.question.questionNum}
            </h3>
            <p
              className={`text-sm leading-relaxed ${darkMode ? "text-gray-300" : "text-gray-700"
                }`}
              style={{ whiteSpace: "pre-line" }}
            >
              {data.question.question}
            </p>
          </div>
        </div>
      )}

      {/* User Answer */}
      {data.userAnswer && (
        <div>
          <h4 className="font-semibold mb-2 text-indigo-500">User Answer</h4>
          <div
            className={`text-sm p-3 rounded-md border ${darkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-gray-50 border-gray-200"
              }`}
          >
            {data.userAnswer}
          </div>
        </div>
      )}

      {/* Feedback */}
      {feedback && (
        <div>
          <h4 className="font-semibold mb-2 text-amber-500">Feedback</h4>
          <p
            className={`text-sm p-3 rounded-md border leading-relaxed ${darkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-gray-50 border-gray-200"
              }`}
          >
            {feedback}
          </p>
        </div>
      )}

      {/* Score Breakdown */}
      {data.assessment?.scores && (
        <div>
          <h4 className="font-semibold mb-3 text-purple-500">Score Breakdown</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 text-sm relative">
            {Object.entries(data.assessment.scores).map(([key, val]) => {
              const metric = getMetricInfo(key);
              const passed = val === 1 || val === true;
              const required = metric.category === "required";

              return (
                <CriteriaPopover
                  key={key}
                  label={metric.name}
                  criteriaKey={metric.name}
                  description={metric.description}
                >
                  <div
                    className={`relative p-4 rounded-lg border shadow-sm flex flex-col justify-between transition-all group select-none ${darkMode
                      ? "bg-gray-800 border-gray-700 text-gray-100 hover:bg-gray-750"
                      : "bg-white border-gray-200 text-gray-800 hover:bg-gray-100"
                      }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-semibold capitalize">{metric.name}</div>
                        <div
                          className={`text-xs italic ${required
                            ? darkMode
                              ? "text-blue-400"
                              : "text-blue-600"
                            : darkMode
                              ? "text-gray-400"
                              : "text-gray-500"
                            }`}
                        >
                          {required ? "Required" : "Optional"}
                        </div>
                      </div>

                      <div
                        className={`w-5 h-5 flex items-center justify-center rounded-full ${passed
                          ? darkMode
                            ? "text-emerald-400"
                            : "text-emerald-600"
                          : darkMode
                            ? "text-red-400"
                            : "text-red-600"
                          }`}
                      >
                        {passed ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                      </div>
                    </div>
                  </div>
                </CriteriaPopover>
              );
            })}
          </div>
        </div>
      )}

      {/* Strengths */}
      {strengths && strengths.length > 0 && (
        <div>
          <h4 className="font-semibold mb-2 text-emerald-500">Strengths</h4>
          <ul
            className={`list-disc pl-6 text-sm p-3 rounded-md border ${darkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-gray-50 border-gray-200"
              }`}
          >
            {strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvements */}
      {improvements && improvements.length > 0 && (
        <div>
          <h4 className="font-semibold mb-2 text-red-500">Improvements</h4>
          <ul
            className={`list-disc pl-6 text-sm p-3 rounded-md border ${darkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-gray-50 border-gray-200"
              }`}
          >
            {improvements.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

    </>
  );
}
