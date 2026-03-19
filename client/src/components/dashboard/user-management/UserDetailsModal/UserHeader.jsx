import { X, FileText } from "lucide-react";

function UserHeader({ user, darkMode, onClose, onReportClick }) {
  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h3
          className={`text-xl font-bold ${darkMode ? "text-cyan-400" : "text-cyan-900"
            }`}
        >
          Details for {user.username}
        </h3>
        <div className="flex items-center gap-3">
          {/* {onReportClick && (
            <button
              onClick={onReportClick}
              className={`flex items-center gap-2 px-4 py-2 rounded-md cursor-pointer text-sm font-semibold transition-all duration-300 shadow-md ${darkMode
                ? "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-900/20"
                : "bg-blue-600 hover:bg-blue-600 text-white shadow-blue-500/20"
                }`}
              title="Generate Performance Report"
            >
              <FileText className="w-3.5 h-3.5" />
              Report
            </button>
          )} */}
          <button
            onClick={onClose}
            className={`cursor-pointer transition-colors p-1 rounded-lg ${darkMode
              ? "text-slate-400 hover:text-white hover:bg-white/5"
              : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div
        className={`mb-6 p-4 rounded-md border flex flex-wrap gap-x-8 gap-y-2 text-sm font-semibold shadow-sm ${darkMode ? "bg-slate-900/40 border-slate-600 text-slate-400" : "bg-slate-50 border-slate-300 text-slate-500"
          }`}
      >
        <p>
          Company: <span className={darkMode ? "text-slate-100" : "text-slate-900"}>{user.company_name || "—"}</span>
        </p>
        <p>
          Department: <span className={darkMode ? "text-slate-100" : "text-slate-900"}>{user.department_name || "—"}</span>
        </p>
        <p>
          Account Created: <span className={darkMode ? "text-slate-100" : "text-slate-900"}>{new Date(user.createdAt).toLocaleDateString()}</span>
        </p>
      </div>
    </>
  );
}

export default UserHeader;
