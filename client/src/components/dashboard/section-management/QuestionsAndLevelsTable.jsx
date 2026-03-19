import { CheckCircle2, Link2, Unlink, RefreshCw, AlertTriangle, Circle } from "lucide-react";
import StatusCheckbox from "../../ui/StatusCheckbox.jsx";

export default function QuestionsAndLevelsTable({ questions, darkMode, selected, toggle, promptId, folders }) {
  const status = (q, checked) => {
    const linked = q.systemPrompt === promptId;
    const elsewhere = q.systemPrompt && q.systemPrompt !== promptId;
    if (linked && checked) return ["bg-blue-200", "Already attached", Link2, "text-blue-600"];
    if (checked && elsewhere) return ["bg-orange-200", "Will overwrite", RefreshCw, "text-orange-500"];
    if (!checked && linked) return ["bg-pink-300", "Will detach", Unlink, "text-pink-500"];
    if (elsewhere) return ["bg-red-200", "Attached elsewhere", AlertTriangle, "text-red-500"];
    if (checked) return ["bg-green-200", "Will attach", CheckCircle2, "text-green-600"];
    return ["", "Available", Circle, darkMode ? "text-gray-400" : "text-gray-500"];
  };

  return (
    <div className={`overflow-y-auto custom-scroll rounded-md border ${darkMode ? "border-gray-700" : "border-gray-300"}`}>
      <table className="w-full text-sm min-w-[700px]">
        <thead className={`${darkMode ? "bg-[#2d3748aa] text-gray-100 border-gray-600" : "bg-gray-200 text-gray-800 border-gray-300"} font-semibold uppercase tracking-wide text-xs border-b  sticky top-0`}>
          <tr>
            <th className="p-2 text-center w-8">
              <StatusCheckbox
                checked={questions.length > 0 && questions.every(q => selected.includes(q._id))}
                indeterminate={questions.some(q => selected.includes(q._id)) && !questions.every(q => selected.includes(q._id))}
                onChange={e => {
                  const allIds = questions.map(q => q._id);
                  if (e.target.checked) {
                    // Add all visible ones
                    const newSel = Array.from(new Set([...selected, ...allIds]));
                    toggle(null, newSel);
                  } else {
                    // Remove all visible ones
                    const newSel = selected.filter(id => !allIds.includes(id));
                    toggle(null, newSel);
                  }
                }}
              />
            </th>
            <th className="p-2 text-left">Question</th>
            <th className="p-2 text-left">Category</th>
            <th className="p-2 text-left">Status</th>
          </tr>
        </thead>
        <tbody>
          {questions.map(q => {
            const [rowBg, label, Icon, color] = status(q, selected.includes(q._id));
            return (
              <tr
                key={q._id}
                className={`${rowBg} ${rowBg.includes("blue")
                  ? darkMode ? "bg-blue-500/30 hover:bg-blue-500/50" : "bg-blue-100 hover:bg-blue-300"
                  : rowBg.includes("green")
                    ? darkMode ? "bg-green-500/30 hover:bg-green-500/50" : "bg-green-100 hover:bg-green-300"
                    : rowBg.includes("pink")
                      ? darkMode ? "bg-pink-500/30 hover:bg-pink-500/50" : "bg-pink-100 hover:bg-pink-200"
                      : rowBg.includes("orange")
                        ? darkMode ? "bg-orange-500/30 hover:bg-orange-500/50" : "bg-orange-100 hover:bg-orange-200"
                        : rowBg.includes("red")
                          ? darkMode ? "bg-red-500/30 hover:bg-red-500/50" : "bg-red-100 hover:bg-red-200"
                          : darkMode ? "bg-[#16161a] hover:bg-gray-700/70" : "bg-gray-100 hover:bg-gray-200"
                  } border-t ${darkMode ? "border-gray-700" : "border-gray-300"} transition-colors`}
              >
                <td className="text-center p-2"><StatusCheckbox checked={selected.includes(q._id)} onChange={() => toggle(q._id)} id={`qcbx-${q._id}`} /></td>
                <td className="p-2">
                  <div className="font-medium flex flex-wrap items-center gap-1">
                    {q.levelName ? q.levelName : q.questionName || `Question ${q.questionNum}` || "—"}
                    {q.folder && (
                      <span
                        className={`text-xs italic opacity-70 ${darkMode ? "text-gray-400" : "text-gray-600"
                          }`}
                      >
                        ({folders.find(f => f._id === q.folder)?.name || "Unknown Folder"})
                      </span>
                    )}
                  </div>
                  {q.question && (
                    <div className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-500"} line-clamp-2`}>{q.question}</div>
                  )}
                  {q.description && (
                    <div className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-500"} line-clamp-2`}>{q.description}</div>
                  )}
                </td>
                <td className={`p-2 ${darkMode ? "text-gray-300" : "text-gray-500"}`}>
                  {q.question ? "Subjective Question" : "Game"}
                </td>
                <td className="p-2 text-xs w-30">
                  <div className="flex items-center justify-start gap-1 h-full">
                    <Icon size={18} className={color} /> {label}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
