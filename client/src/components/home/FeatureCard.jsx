import { useDarkMode } from "../../context/DarkModeContext";

const FeatureCard = ({ icon, title, description }) => {
  const { darkMode } = useDarkMode();

  const shell = darkMode
    ? "bg-slate-900 border-slate-800 hover:border-slate-700 shadow-xl"
    : "bg-white border-slate-200 hover:border-slate-300 shadow-sm";

  return (
    <div
      data-fade-in
      className={`relative overflow-hidden group border rounded-3xl px-6 py-8 text-center transition-all duration-300 ${shell}`}
    >
      {/* subtle hover accent */}
      <div className={`absolute top-0 left-0 w-full h-1 bg-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />

      {/* icon */}
      <div className="relative flex items-center justify-center mb-6">
        <div
          className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl border transition-colors duration-300
            ${darkMode
              ? "border-slate-800 bg-slate-800/50 text-indigo-400 group-hover:text-indigo-300"
              : "border-slate-100 bg-slate-50 text-indigo-600 group-hover:text-indigo-700"}
          `}
        >
          {icon}
        </div>
      </div>

      {/* title */}
      <h3
        className={`relative mb-3 text-lg sm:text-xl font-bold tracking-tight ${darkMode
          ? "text-slate-100"
          : "text-slate-900"
          }`}
      >
        {title}
      </h3>

      {/* description */}
      <p
        className={`relative mx-auto max-w-sm text-sm sm:text-base leading-relaxed ${darkMode ? "text-slate-400" : "text-slate-600"
          }`}
      >
        {description}
      </p>
    </div>
  );
};

export default FeatureCard;
