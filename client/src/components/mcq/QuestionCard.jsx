import React, { useMemo } from "react";
import {
  HelpCircle,
  CheckSquare,
  Square,
  CheckCircle,
  Circle,
} from "lucide-react";

const QuestionCard = ({
  question,
  index,
  answers,
  handleOptionToggle,
  darkMode,
}) => {
  const qid = question._id;
  const selected = answers[qid] || [];
  const isMultiple = question.questionType === "multiple";

  // Detect long options for layout
  const hasLongOptions = useMemo(
    () => question.options.some((opt) => opt.text.length > 80),
    [question.options]
  );

  return (
    <div
      id={`question-${index}`}
      className={`rounded-xl px-6 py-6 mb-8 scroll-mt-24 transition-all duration-300 ${
        darkMode
          ? "bg-[#111827]/50 border-gray-800"
          : "bg-white border-gray-300 shadow-sm"
      } border hover:border-gray-700/50 hover:shadow-lg`}
    >
      {/* Header */}
<div className="flex flex-wrap items-center justify-between mb-4 gap-y-2">
  {/* Left: Question number + title */}
  <div className="flex items-center gap-3">
    <div
      className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
        darkMode
          ? "bg-blue-500/10 text-blue-400"
          : "bg-blue-50 text-blue-700"
      }`}
    >
      {index + 1}
    </div>
  </div>

  {/* Right: “Select all that apply” — stays on right even on small screens */}
  {isMultiple && (
    <span
      className={`text-xs flex items-center gap-1 ${
        darkMode ? "text-gray-400" : "text-gray-500"
      }`}
    >
      <HelpCircle size={14} /> (Select all that apply)
    </span>
  )}
</div>


      {/* Question Text */}
      <p
        className={`text-base mb-6 leading-relaxed ${
          darkMode ? "text-gray-200" : "text-gray-800"
        }`}
      >
        <strong className="text-blue-500">Q:</strong> {question.question}
      </p>

      {/* Options */}
      <div
        className={`grid ${
          hasLongOptions ? "grid-cols-1" : "sm:grid-cols-2"
        } gap-4`}
      >
        {question.options.map((opt, idx) => {
          const optionValue = opt.originalIndex !== undefined ? opt.originalIndex : idx;
          const checked = selected.includes(optionValue);

          // Dynamic icons for MCQ vs MSQ
          const IconChecked = isMultiple ? CheckSquare : CheckCircle;
          const IconUnchecked = isMultiple ? Square : Circle;

          const icon = checked ? (
            <IconChecked
              size={18}
              className={`${
                darkMode ? "text-blue-400" : "text-blue-600"
              } transition-transform duration-150 scale-110`}
            />
          ) : (
            <IconUnchecked
              size={18}
              className={`${
                darkMode ? "text-gray-400" : "text-gray-500"
              } transition-transform duration-150`}
            />
          );

          return (
            <label
              key={idx}
              className={`flex items-start gap-4 p-4 rounded-xl cursor-pointer border transition-all duration-200 ${
                checked
                  ? `border-blue-500 ring-1 ring-blue-500/30 ${
                      darkMode ? "bg-blue-600/10" : "bg-blue-50"
                    }`
                  : darkMode
                  ? "border-gray-800 bg-gray-900/40 hover:border-gray-700 hover:bg-gray-900/60"
                  : "bg-white border-gray-300 hover:bg-gray-50 hover:border-gray-400"
              }`}
            >
              <input
                type={isMultiple ? "checkbox" : "radio"}
                checked={checked}
                onChange={() => handleOptionToggle(qid, optionValue, isMultiple)}
                className="hidden"
              />
              <span className="mt-[2px]">{icon}</span>
              <span
                className={`text-sm leading-snug flex-1 ${
                  darkMode ? "text-gray-200" : "text-gray-800"
                }`}
              >
                {String.fromCharCode(65 + idx)}) {opt.text}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

export default QuestionCard;
