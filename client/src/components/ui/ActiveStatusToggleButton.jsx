export default function ActiveStatusToggleButton({ active, darkMode }) {
  return (
    <span
      className={`text-[0.7rem] ${active
        ? darkMode
          ? "text-green-400"
          : "text-green-600"
        : darkMode
          ? "text-gray-400"
          : "text-gray-500"
        }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}
