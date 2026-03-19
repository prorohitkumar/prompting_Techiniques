const CategorySummary = ({ categories = [], darkMode, activeCategory, onSelect }) => {
  // Hide entire category if there's only 1 (or none)
  if (!Array.isArray(categories) || categories.length <= 1) return null;

  return (
    <div
      className={`sm:rounded-xl border p-5 sm:p-6 shadow-md ${darkMode
        ? "bg-[#111827]/50 border-gray-800 text-gray-100"
        : "bg-white border-gray-300 text-gray-900"
        }`}
    >
      <h2 className="text-lg sm:text-xl font-semibold mb-3">Category-wise Scores</h2>
      <p
        className={`text-xs mb-4 ${darkMode ? "text-gray-400" : "text-gray-500"
          }`}
      >
        Tap or click a category to see its respective question attempts.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {categories.map((s) => {
          const active = activeCategory === s.id;
          return (
            <button
              key={s.id}
              onClick={() => onSelect(active ? null : s.id)}
              className={`p-3 rounded-md text-left transition border cursor-pointer ${active
                  ? darkMode
                    ? "bg-blue-600/20 border-blue-500"
                    : "bg-blue-100 border-blue-400"
                  : darkMode
                    ? "bg-[#252b34] border-gray-700 hover:bg-[#2f3641]"
                    : "bg-white border-gray-200 hover:bg-gray-100"
                }`}
            >
              <h3 className="font-semibold truncate mb-1">{s.name}</h3>
              <p className="text-xs">
                Total: {s.total} | Attempted: {s.attempted}
              </p>
              <p className="text-xs">
                Correct:{" "}
                <span className="font-semibold text-emerald-500">{s.correct}</span>{" "}
                | Score:{" "}
                <span
                  className={`font-semibold ${s.score >= 80
                    ? "text-emerald-500"
                    : s.score >= 50
                      ? "text-yellow-500"
                      : "text-red-500"
                    }`}
                >
                  {s.score}%
                </span>
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CategorySummary;
