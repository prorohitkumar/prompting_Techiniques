import { useDarkMode } from "../../context/DarkModeContext";

export default function CancelButton({ onClick }) {
    const { darkMode } = useDarkMode();

    return (
        <button
            type="button"
            onClick={onClick}
            className={`px-4 py-2 rounded font-semibold border cursor-pointer transition disabled:opacity-50 ${darkMode
                ? "border-gray-600 bg-transparent text-gray-300 hover:bg-gray-700 transition duration-200"
                : "border-gray-400 bg-transparent text-gray-900 hover:bg-gray-200 transition duration-200"}`}
        >
            Cancel
        </button>
    );
}
