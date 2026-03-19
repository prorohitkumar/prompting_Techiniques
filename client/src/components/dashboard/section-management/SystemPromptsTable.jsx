import { useState, useMemo, useEffect } from "react";
import { CheckCircle2, Link2, Circle, Unlink } from "lucide-react";
import Pagination from "../../ui/Pagination";
import StatusCheckbox from "../../ui/StatusCheckbox";

export default function SystemPromptsTable({
  prompts = [],
  darkMode,
  question = {},
  selectedPromptId,
  setSelectedPromptId,
  itemsPerPage = 10,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [checkedId, setCheckedId] = useState(null);
  const [willDetach, setWillDetach] = useState(false);

  // Initialize checkedId per question
  useEffect(() => {
    const initialId = question?._id ? question.systemPrompt : null;
    setCheckedId(initialId || null);
    setSelectedPromptId(initialId || null);
    setWillDetach(false);
  }, [question?._id, setSelectedPromptId]);

  const totalPages = Math.ceil(prompts.length / itemsPerPage) || 1;
  const pagePrompts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return (prompts || []).slice(start, start + itemsPerPage);
  }, [prompts, currentPage, itemsPerPage]);

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  const status = (p) => {
    const isAttached = p._id === question?.systemPrompt;
    const isSelected = p._id === checkedId;

    // states with colors/icons/labels
    if (willDetach && isAttached && !isSelected)
      return [
        darkMode
          ? "bg-pink-700/40 hover:bg-pink-700/60"
          : "bg-pink-300 hover:bg-pink-400",
        "Will detach",
        Unlink,
        "text-pink-500",
      ];

    if (isAttached && (!checkedId || checkedId === p._id))
      return [
        darkMode
          ? "bg-blue-500/30 hover:bg-blue-500/50"
          : "bg-blue-100 hover:bg-blue-300",
        "Attached",
        Link2,
        "text-blue-500",
      ];

    if (isAttached && checkedId && checkedId !== p._id)
      return [
        darkMode
          ? "bg-pink-700/40 hover:bg-pink-700/60"
          : "bg-pink-300 hover:bg-pink-400",
        "Will detach",
        Unlink,
        "text-pink-500",
      ];

    if (isSelected && !isAttached)
      return [
        darkMode
          ? "bg-green-700/40 hover:bg-green-700/60"
          : "bg-green-200 hover:bg-green-300",
        "Will attach",
        CheckCircle2,
        "text-green-500",
      ];

    return [
      darkMode ? "hover:bg-gray-700/70" : "hover:bg-gray-200",
      "Available",
      Circle,
      darkMode ? "text-gray-500" : "text-gray-400",
    ];
  };

  return (
    <div>
      <div
        className={`overflow-y-auto custom-scroll rounded-md border ${darkMode ? "border-gray-700" : "border-gray-300"
          }`}
      >
        <table className="w-full text-sm">
          <thead
            className={
              darkMode
                ? "bg-[#2d3748aa] text-gray-100 font-semibold uppercase tracking-wide text-xs border-b border-gray-600 sticky top-0"
                : "bg-gray-200 text-gray-800 font-semibold uppercase tracking-wide text-xs border-b border-gray-300 sticky top-0"
            }
          >
            <tr>
              <th className="p-2 text-center w-12"></th>
              <th className="p-2 text-left">System Prompt</th>
              <th className="p-2 text-left">Status</th>
            </tr>
          </thead>

          <tbody>
            {(pagePrompts || []).map((p) => {
              if (!p) return null;
              const [rowBg, label, Icon, color] = status(p);
              const attachedQs = Array.isArray(p.questions) ? p.questions : [];
              const hasAttachments = attachedQs.length > 0;
              const isAttachedToCurrent = attachedQs.some(
                (q) => q._id === question?._id
              );

              const isChecked = p._id === checkedId;

              return (
                <tr
                  key={p._id}
                  className={`${rowBg} border-t ${darkMode ? "border-gray-700" : "border-gray-300"
                    } transition-colors`}
                >
                  {/* Checkbox */}
                  <td className="text-center p-2">
                    <div className="flex items-center justify-center">
                      <StatusCheckbox
                        id={`prompt-checkbox-${p._id}`}
                        checked={isChecked}
                        onChange={() => {
                          const isAttached = p._id === question?.systemPrompt;
                          const isSelected = p._id === checkedId;

                          if (isSelected) {
                            // user is unchecking
                            setCheckedId(null);
                            setSelectedPromptId(null);
                            setWillDetach(isAttached);
                          } else {
                            // new selection
                            setCheckedId(p._id);
                            setSelectedPromptId(p._id);
                            setWillDetach(false);
                          }
                        }}
                        darkMode={darkMode}
                      />

                      <span
                        className={`ml-2 text-xs font-medium transition-colors duration-200 ${isChecked
                          ? darkMode
                            ? "text-blue-400"
                            : "text-blue-600"
                          : darkMode
                            ? "text-gray-400"
                            : "text-gray-600"
                          }`}
                      >
                      </span>
                    </div>
                  </td>

                  {/* Prompt Info */}
                  <td className="p-2">
                    <div className="font-medium">{p.title || "—"}</div>
                    {p.description && (
                      <div
                        className={`text-xs italic mb-2 ${darkMode ? "text-gray-400" : "text-gray-500"
                          } line-clamp-2`}
                      >
                       <strong>Description:</strong> {p.description}
                      </div>
                    )}
                    {p.content && (
                      <div
                        className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-500"
                          } line-clamp-2`}
                      >
                       <strong>Prompt:</strong> {p.content}
                      </div>
                    )}
                  </td>

                  {/* Status */}
                  <td className="p-2 text-xs">
                    <div className="flex items-center gap-1">
                      <Icon size={16} className={color} /> {label}
                    </div>
                    {hasAttachments && !isAttachedToCurrent && (
                      <div
                        className={`text-[10px] mt-1 ${darkMode ? "text-gray-400" : "text-gray-500"
                          }`}
                      >
                        Linked elsewhere
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
