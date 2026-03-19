import { useState, useEffect, useMemo } from "react";
import { Folder } from "lucide-react";

export default function SystemPromptsFilterPanel({
  darkMode,
  allPrompts,
  folders,
  onFilteredChange,
  page,
  setPage,
  itemsPerPage,
}) {
  const [filter, setFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // filtering logic stays the same
  const filtered = useMemo(() => {
    let result = [...allPrompts];
    if (filter.startsWith("folder-")) {
      const fid = filter.slice(7);
      result = result.filter(p => (p.folder?._id || p.folder) === fid);
    } else if (filter.startsWith("area-")) {
      const area = filter.slice(5);
      const folderIds = folders
        .filter(f => f.area === area)
        .map(f => f._id);
      result = result.filter(p =>
        folderIds.includes(p.folder?._id || p.folder)
      );
    }
    return result;
  }, [filter, allPrompts, folders]);

  const pagePrompts = useMemo(
    () => filtered.slice((page - 1) * itemsPerPage, page * itemsPerPage),
    [filtered, page, itemsPerPage]
  );

  useEffect(() => {
    onFilteredChange(pagePrompts);
  }, [pagePrompts, onFilteredChange]);

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium mb-1">
        Filter System Prompts
      </label>

      {/* search + folders list */}
      <input
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
        placeholder="Search folders..."
        className={`w-full rounded-md border px-3 py-2 mb-2 ${darkMode
            ? "bg-[#22272e66] text-white border-gray-700"
            : "bg-white text-black border-gray-300"
          }`}
      />

      <div
        className={`max-h-[23vh] overflow-y-auto custom-scroll border rounded-md p-2 ${darkMode ? "border-gray-700" : "border-gray-300"
          }`}
      >
        {folders
          .filter(f =>
            f.name.toLowerCase().includes(searchTerm.toLowerCase())
          )
          .map(f => (
            <div
              key={f._id}
              onClick={() => {
                setFilter(prev => (prev === `folder-${f._id}` ? "" : `folder-${f._id}`));
                setPage(1);
              }}
              className={`cursor-pointer px-2 py-1 rounded-md text-sm transition-colors ${filter === `folder-${f._id}`
                  ? darkMode
                    ? "bg-blue-600/30 text-blue-100"
                    : "bg-blue-100 text-blue-800"
                  : darkMode
                    ? "hover:bg-gray-700 text-gray-300"
                    : "hover:bg-gray-100 text-gray-800"
                }`}
            >
              <div className="flex items-center gap-2">
                <Folder size={18} /> {f.name}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
