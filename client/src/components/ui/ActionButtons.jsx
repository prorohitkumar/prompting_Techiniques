import { Edit, Trash2 } from "lucide-react";

export default function ActionButtons({ onEdit, onDelete, darkMode, showDelete = true, showEdit = true, isMaster = false }) {
  return (
    <div className="flex items-center gap-[0.4rem]">
      {showEdit && (
        <button
          onClick={e => { e.stopPropagation(); onEdit(); }}
          className={`p-[0.3rem] rounded-md transition-colors cursor-pointer
            ${darkMode ? "text-blue-400 hover:bg-blue-900" : "text-blue-700 hover:bg-blue-100"}`}
          aria-label="Edit folder"
          type="button"
        >
          <Edit size={17} />
        </button>
      )}
      {showDelete && (
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          className={`p-[0.3rem] rounded-md transition-colors cursor-pointer
            ${darkMode ? "text-red-400 hover:bg-red-900" : "text-red-600 hover:bg-red-300"}`}
          aria-label="Delete folder"
          type="button"
        >
          <Trash2 size={17} />
        </button>
      )}
    </div>
  );
}
