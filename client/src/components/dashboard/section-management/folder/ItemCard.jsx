import { useState, useEffect } from "react";
import ActionButtons from "../../../ui/ActionButtons.jsx";
import ActiveStatusToggleButton from "../../../ui/ActiveStatusToggleButton.jsx";
import Shimmer from "../../../ui/Shimmer.jsx";
import StatusCheckbox from "../../../ui/StatusCheckbox.jsx";

function ItemCard({
  id,
  title,
  content,
  loading,
  error,
  onEdit,
  onDelete,
  darkMode,
  dataId,
  actions,
  area,
  active,
  onToggleActive,
  folderActive,
  folderName,
  isMaster,
  isSelected,
  onToggleSelect,
  levelNum
}) {

  const cardSizeClasses = `w-full overflow-hidden flex flex-col justify-between ${area !== "prompt"
    ? "min-h-[11rem] h-[11rem] max-h-[11rem]"
    : "min-h-[9rem] h-auto"
    }`;

  const [activeState, setActiveState] = useState(active ?? false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setActiveState(active ?? false);
  }, [active]);

  const handleToggle = async (e) => {
    e.stopPropagation();

    if (!id) return;

    const newActive = !activeState;

    setActiveState(newActive);
    setToggling(true);

    try {
      if (onToggleActive) await onToggleActive(id, newActive);
    } catch {
      setActiveState(!newActive);
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div
        className={`rounded-lg shadow-lg p-5 border flex flex-col gap-2 ${cardSizeClasses} ${darkMode
          ? "bg-[#181f2a] border-gray-700"
          : "bg-white border-cyan-200"
          }`}
      >
        <div className="flex justify-between items-center mb-2">
          <Shimmer className="h-6 w-32 rounded" />
          <Shimmer className="h-6 w-32 rounded" />
        </div>

        <div className="text-sm mt-2 flex flex-col gap-2 flex-1">
          <Shimmer className="h-6 w-32 rounded" />
          <Shimmer className="h-6 w-32 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onEdit();
      }}
      className={`relative rounded-lg shadow-lg p-5 border flex flex-col justify-between cursor-pointer transition-all duration-300 ${cardSizeClasses}
      ${isSelected
          ? darkMode
            ? "bg-[#232b3b] border-amber-500/50 ring-1 ring-amber-500/20"
            : "bg-amber-50/50 border-amber-300 shadow-amber-100/50"
          : darkMode
            ? "bg-[#181f2a] border-gray-700 hover:bg-[#232b3b]"
            : "bg-white border-cyan-200 hover:bg-cyan-50"
        }`}
      data-id={dataId}
    >



      <div className="flex justify-between items-start">
        <div className="flex flex-col truncate pr-2">

          <div className="font-bold text-sm truncate">
            {title}
          </div>

          {folderName && (
            <span
              className={`mt-1 text-[10px] px-2 py-[2px] rounded-full border w-fit ${darkMode
                ? "bg-amber-900/40 border-amber-700/50 text-amber-300"
                : "bg-amber-200 border-amber-200 text-amber-700 font-medium shadow-sm"
                }`}
            >
              {folderName}
            </span>
          )}

        </div>

        {actions ? (
          actions
        ) : (
          <ActionButtons
            onEdit={onEdit}
            onDelete={onDelete}
            showEdit={!!onEdit}
            showDelete={!!onDelete}
            darkMode={darkMode}
            isMaster={isMaster}
          />
        )}
      </div>

      <div className="text-sm mt-3 flex-1 overflow-hidden">
        <p
          className={`line-clamp-2 whitespace-pre-line text-ellipsis ${darkMode ? "text-gray-400" : "text-gray-600"
            }`}
        >
          {error ? (
            <span className="text-red-400">{error}</span>
          ) : content ? (
            content
          ) : (
            <span className="text-gray-400">No content found.</span>
          )}
        </p>
      </div>

      {area !== "prompt" && onToggleActive && (
        <div className="flex justify-end items-center gap-2 mt-3">

          <ActiveStatusToggleButton
            active={activeState}
            darkMode={darkMode}
          />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();

              if (!folderActive) return;

              handleToggle(e);
            }}
            disabled={toggling || !folderActive}
            className={`relative inline-flex items-center h-5 w-10 rounded-full transition-colors duration-50 ease-in-out focus:outline-none
            ${activeState
                ? darkMode
                  ? "bg-green-500"
                  : "bg-green-400"
                : darkMode
                  ? "bg-gray-600"
                  : "bg-gray-300"
              }
            ${!folderActive ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
            title={
              !folderActive
                ? "This section is inactive — activate it first"
                : ""
            }
          >

            <span
              className={`inline-block w-4 h-4 transform rounded-full bg-white shadow-md transition-transform duration-50 ease-in-out
              ${activeState ? "translate-x-5" : "translate-x-0.5"}
              ${!folderActive
                  ? "bg-gray-300 shadow-none"
                  : "bg-white"
                }`}
            />

          </button>

        </div>
      )}

      {area === "level" && levelNum === 0 && (
        <div className="flex justify-end mt-auto">
          <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${darkMode
            ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
            : "bg-indigo-100 text-indigo-700 border border-indigo-200"
            }`}>
            Intro
          </span>
        </div>
      )}

      {area === "mcq" && isMaster && (
        <div
          className={`absolute bottom-3 left-3 z-10 flex items-center gap-2 px-2 py-1 rounded-md
  ${darkMode
              ? "bg-[#1f2735]/80 text-gray-300 border border-gray-700"
              : "bg-white/90 text-gray-700 border border-gray-200 shadow-sm"
            }`}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <span className="text-xs font-medium select-none">
            {isSelected ? "Selected" : "Select"}
          </span>

          <StatusCheckbox
            checked={isSelected}
            onChange={onToggleSelect}
            darkMode={darkMode}
          />
        </div>
      )}
    </div>
  );
}

export default ItemCard;