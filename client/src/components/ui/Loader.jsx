import { useDarkMode } from '../../context/DarkModeContext';

function Loader() {
  const { darkMode } = useDarkMode();
  const borderColor = darkMode
    ? 'border-gray-700 border-t-cyan-400'
    : 'border-gray-300 border-t-cyan-600';

  return (
    <div className="flex items-center justify-center w-full">
      <div className={`h-16 w-16 border-4 ${borderColor} rounded-full animate-spin`}></div>
    </div>
  );
}

export default Loader;
