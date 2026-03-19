import { useDarkMode } from "../context/DarkModeContext";
import {
  AlertTriangle,
  CloudOff,
  LogOut,
  ShieldAlert,
  Building2,
  Network,
  RotateCcw
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function AuthError() {
  const navigate = useNavigate();
  const { darkMode } = useDarkMode();

  return (
    <div
      className={"relative h-full h-full p-20 flex flex-col items-center justify-center text-center overflow-hidden transition-colors duration-300"}
      role="status"
      aria-live="polite"
    >
      {/* background geometry */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="relative h-[320px] w-[520px]">
          <div className={`absolute left-8 top-36 h-14 w-44 rounded-xl rotate-[-6deg] ${darkMode ? 'bg-gray-800/70' : 'bg-gray-100/80'}`} />
          <div className={`absolute right-12 top-44 h-12 w-36 rounded-xl rotate-[6deg] ${darkMode ? 'bg-gray-800/70' : 'bg-gray-100/80'}`} />
          <div className={`absolute left-36 top-22 h-10 w-28 rounded-lg rotate-[3deg] ${darkMode ? 'bg-gray-700/80' : 'bg-gray-50/90'}`} />
          <div className={`absolute right-40 top-18 h-8 w-24 rounded-lg rotate-[-4deg] ${darkMode ? 'bg-gray-700/80' : 'bg-gray-50/90'}`} />

          <span className={`absolute left-[60px] top-[120px] block h-2.5 w-2.5 rounded-full ${darkMode ? 'bg-gray-600' : 'bg-gray-300'}`} />
          <span className={`absolute left-[300px] top-[200px] block h-2 w-2 rounded-full ${darkMode ? 'bg-gray-600' : 'bg-gray-300'}`} />
          <span className={`absolute right-[70px] top-[140px] block h-2 w-2 rounded-full ${darkMode ? 'bg-gray-600' : 'bg-gray-300'}`} />

          {/* center icon stack */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="relative flex items-center justify-center">
              <div className={`absolute h-36 w-36 rounded-full blur-2xl ${darkMode ? 'bg-gray-900/40' : 'bg-red-100/40'}`} />
              <CloudOff className={`h-28 w-28 ${darkMode ? 'text-gray-700' : 'text-gray-200'}`} strokeWidth={1.2} />
            </div>
          </div>
        </div>
      </div>

      {/* foreground card */}
      <div className={`relative z-10 mt-6 flex flex-col items-center max-w-xl px-6`}> 
        <div className={`mb-6 rounded-2xl border ${darkMode ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-white'} px-7 py-6 shadow-[0_6px_18px_rgba(15,23,42,0.06)] flex items-center gap-3`}>
          <AlertTriangle className="h-10 w-10 text-red-500" strokeWidth={1.4} />
          <span className="text-sm font-medium text-red-600">Authentication Blocked</span>
        </div>

        <h2 className={`text-2xl font-semibold tracking-tight ${darkMode ? 'text-gray-100' : 'text-gray-900'}`}>
          Access configuration error
        </h2>

        <p className={`mt-3 text-sm leading-relaxed ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          The system could not complete authentication because your account is not
          mapped to any company or department.
        </p>

        {/* status chips */}
        <div className={`mt-4 flex gap-3 text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <Building2 className="h-3.5 w-3.5" /> Company
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <Network className="h-3.5 w-3.5" /> Department
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${darkMode ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-600'}`}>
            <ShieldAlert className="h-3.5 w-3.5" /> Missing mapping
          </span>
        </div>

        <p className={`mt-4 text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          Please contact your system administrator to assign the correct department and company to your account.
        </p>

        {/* actions */}
        <div className="mt-8 flex gap-4">
          <button
            onClick={() => navigate('/')}
            className={`group inline-flex items-center justify-center cursor-pointer gap-1 rounded-lg px-4 py-2 text-base font-semibold shadow-lg transition-all duration-150 focus:outline-none cursor-pointer border-1 ${darkMode ? 'bg-blue-700 border-blue-600 text-white hover:bg-blue-800 hover:border-blue-500 focus:ring-2 focus:ring-blue-400/40' : 'bg-blue-600 border-blue-500 text-white hover:bg-blue-700 hover:border-blue-600 focus:ring-2 focus:ring-blue-300/40'}`}
          >
            <RotateCcw className="w-5 h-5 mr-1 mt-1 opacity-80 group-hover:scale-110 transition-transform" />
            Retry
          </button>
          {/* <button
            onClick={() => navigate('/logout')}
            className={`group inline-flex items-center justify-center cursor-pointer gap-1 rounded-lg px-4 py-2 text-base font-semibold shadow-lg transition-all duration-150 focus:outline-none border-1 ${darkMode ? 'border-red-700 bg-gray-900 text-red-300 hover:bg-red-900 hover:text-white hover:border-red-500 focus:ring-2 focus:ring-red-400/40' : 'border-red-400 bg-white text-red-600 hover:bg-red-50 hover:text-white hover:bg-red-600 hover:border-red-600 focus:ring-2 focus:ring-red-300/40'}`}
          >
            <LogOut className="w-5 h-5 mr-1 mt-1 group-hover:scale-110 transition-transform" />
            Logout
          </button> */}
        </div>
      </div>
    </div>
  );
}
