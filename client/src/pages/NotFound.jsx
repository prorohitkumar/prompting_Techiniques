import { FileWarning, ArrowLeftCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useDarkMode } from "../context/DarkModeContext.jsx";
import notfoundLight from "../assets/notfound_light.png";
import notfoundDark from "../assets/notfound_dark.png";

const NotFound = () => {
  const navigate = useNavigate();
  const { darkMode } = useDarkMode();

  // Pick image depending on theme
  const displayImage = darkMode ? notfoundDark : notfoundLight;

  return (
    <div
      className={`relative flex flex-col items-center justify-center min-h-[calc(100vh-5rem)] px-4 sm:px-6 lg:px-12 ${
        darkMode
          ? "bg-gradient-to-br from-gray-900 via-black to-gray-950 text-white"
          : "bg-gradient-to-br from-slate-100 via-white to-slate-50 text-gray-900"
      }`}
    >
      {/* Subtle background glow effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {darkMode ? (
          <>
            <div className="absolute -top-[20vh] left-1/2 -translate-x-1/2 w-[70vw] max-w-[40rem] aspect-square bg-purple-500/25 blur-3xl rounded-full animate-pulse" />
            <div className="absolute bottom-0 right-1/2 translate-x-1/2 w-[50vw] max-w-[25rem] aspect-square bg-blue-500/20 blur-3xl rounded-full animate-pulse" />
          </>
        ) : (
          <>
            <div className="absolute -top-[25vh] left-1/2 -translate-x-1/2 w-[65vw] max-w-[38rem] aspect-square bg-sky-200/40 blur-3xl rounded-full animate-pulse" />
            <div className="absolute bottom-0 right-1/2 translate-x-1/2 w-[50vw] max-w-[22rem] aspect-square bg-pink-200/40 blur-3xl rounded-full animate-pulse" />
          </>
        )}
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-center gap-10 sm:gap-12 max-w-6xl w-full">
        {/* Left: Image */}
        <div className="relative flex justify-center md:w-1/2">
          <img
            src={displayImage}
            alt="Not Found Illustration"
            className={`w-3/5 sm:w-2/5 md:w-3/4 lg:w-2/3 max-w-[18rem] md:max-w-[22rem] ${
              darkMode
                ? "drop-shadow-[0_0_20px_rgba(139,92,246,0.3)]"
                : "drop-shadow-[0_0_10px_rgba(100,116,139,0.2)]"
            }`}
            draggable="false"
          />
        </div>

        {/* Right: Content */}
        <div
          className={`flex flex-col items-center md:items-start text-center md:text-left gap-6 md:w-1/2 backdrop-blur-sm p-6 sm:p-8 rounded-xl shadow-2xl border transition-all duration-300 ${
            darkMode
              ? "bg-white/5 border-white/10"
              : "bg-white/70 border-gray-200"
          }`}
        >
          <div
            className={`flex items-center gap-3 ${
              darkMode ? "text-purple-400" : "text-sky-600"
            }`}
          >
            <FileWarning className="w-6 h-6 sm:w-7 sm:h-7" />
            <span className="uppercase tracking-widest text-xs sm:text-sm font-semibold">
              404 Error
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
            You seem to have wandered{" "}
            <span
              className={`text-transparent bg-clip-text bg-gradient-to-r ${
                darkMode
                  ? "from-purple-400 to-blue-400"
                  : "from-sky-600 to-indigo-500"
              }`}
            >
              into the wrong domain
            </span>
            .
          </h1>

          <p className="text-sm sm:text-base md:text-lg opacity-80 max-w-md">
            Even the best explorers take a wrong turn sometimes. Let's guide you
            back home before the magic fades.
          </p>

          <button
            onClick={() => navigate("/")}
            className={`flex items-center justify-center cursor-pointer gap-2 px-5 sm:px-6 py-2.5 sm:py-3 mt-2 rounded-lg font-semibold text-white shadow-lg transition-all duration-300 group ${
              darkMode
                ? "bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 hover:shadow-purple-500/30"
                : "bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 hover:shadow-sky-500/30"
            }`}
          >
            <ArrowLeftCircle className="w-5 h-5 sm:w-6 sm:h-6 group-hover:-translate-x-1 transition-transform" />
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
