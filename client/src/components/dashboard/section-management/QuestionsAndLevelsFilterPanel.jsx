import { Folder } from "lucide-react";

export default function FilterPanel({ darkMode, filter, setFilter, searchTerm, setSearchTerm, folders, setPage }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">Filter Questions</label>
      <div className="flex flex-wrap gap-2 mb-3">
        {["all", "subjectivequestion", "level"].map(a => (
          <button key={a} type="button"
            onClick={() => { setFilter(a === "all" ? "" : `area-${a}`); setPage(1); }}
            className={`px-3 py-1.5 rounded-md text-sm border cursor-pointer transition-colors ${filter === `area-${a}` || (a === "all" && !filter)
              ? darkMode ?
                "bg-blue-600/30 text-blue-100 border-blue-500/50 hover:bg-blue-600/40" :
                "bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200"

              : darkMode ?
                "border-gray-600 text-gray-300 hover:bg-gray-700" :
                "border-gray-300 text-gray-700 hover:bg-gray-100"

              }`}
          >
            {a === "all" ? "All" : a === "subjectivequestion" ? "Subjective" : "Game"}
          </button>
        ))}
      </div>
      <input
        value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
        placeholder="Search sections..."
        className={`w-full rounded-md border px-3 py-2 mb-2 ${darkMode ? "bg-[#22272e66] text-white border-gray-700" : "bg-white text-black border-gray-300"}`}
      />
      <div className={`max-h-[23vh] overflow-y-auto custom-scroll border rounded-md p-2 ${darkMode ? "border-gray-700" : "border-gray-300"}`}>
        {folders
          .filter(f => {
            const nameMatch = f.name.toLowerCase().includes(searchTerm.toLowerCase());
            if (!filter) return nameMatch; // "All" → show everything
            if (filter.startsWith("area-")) {
              const area = filter.slice(5);
              return f.area === area && nameMatch;
            }
            return nameMatch;
          })
          .map(f => (
            <div
              key={f._id}
              onClick={() => { setFilter(`folder-${f._id}`); setPage(1); }}
              className={`cursor-pointer px-2 py-1 rounded-md text-sm transition-colors ${filter === `folder-${f._id}`
                ? darkMode ?
                  "bg-blue-600/30 text-blue-100 border-blue-500/50 hover:bg-blue-600/40" :
                  "bg-blue-100 text-blue-800 hover:bg-blue-200"
                : darkMode ?
                  "hover:bg-gray-700 text-gray-300" :
                  "hover:bg-gray-100 text-gray-800"
                }`}
            >
              <div className="flex items-center gap-2">
                <Folder size={18} /> {f.name} ({f.area === "level" ? "Game" : "Subjective Question"})
              </div>
            </div>
          ))}

      </div>
    </div>
  );
}
