import { useDarkMode } from "../../../../context/DarkModeContext";

function AttemptTypeTabs({ selectedAttemptType, setSelectedAttemptType }) {
  const { darkMode } = useDarkMode();
  const types = [
    { key: "MCQ", label: "MCQ Attempts" },
    { key: "Subjective", label: "Subjective Question Attempts" },
    { key: "Game", label: "Game Attempts" },
  ];

  return (
    <div
      className={`
        flex flex-wrap justify-center sm:justify-start 
        gap-3 mb-6
      `}
    >
      {types.map(({ key, label }) => (
        <button
          key={key}
          onClick={() => setSelectedAttemptType(key)}
          className={`
            px-4 py-2 text-sm sm:text-[15px] font-semibold rounded-lg border 
            text-center cursor-pointer transition-all duration-200
            w-full sm:w-auto
            ${selectedAttemptType === key
              ? "bg-blue-600 text-white border-blue-700 shadow-md"
              : darkMode
                ? "bg-gray-800 text-gray-200 border-gray-700 hover:bg-gray-700"
                : "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
            }
          `}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default AttemptTypeTabs;
