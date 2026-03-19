import { useState } from "react";
import { useDarkMode } from "../context/DarkModeContext";
import { themeColors } from "../constant/themeColors";
import SectionManagement from "../components/dashboard/section-management";
import UserManagement from "../components/dashboard/user-management";
import EvaluationMetrics from "../components/dashboard/evaluation-metrics";
import DiagnosticMetrics from "../components/dashboard/diagnostic-metrics";
import { Users, Layers, BarChart3, Binary } from "lucide-react";

function AdminDashboard({ userObj, isAdmin, isSuperAdmin }) {
  const { darkMode } = useDarkMode();
  const [activeTab, setActiveTab] = useState("user");

  // Tabs configuration
  const allTabs = [
    { id: "user", label: "User Management", icon: Users },
    { id: "section", label: "Section Management", icon: Layers },
    { id: "evaluation", label: "Evaluation Metrics", icon: BarChart3 },
    { id: "diagnostic", label: "Diagnostic Metrics", icon: Binary },
  ];

  // Show all tabs only for superadmin
  const visibleTabs = isSuperAdmin ? allTabs : [];

  return (
    <div
      className={`${darkMode ? "bg-[#0f0f1a]" : "bg-[#f9fafb]"
        } min-h-screen w-full`}
    >
      <div className="pt-6 mb-12 relative min-h-full shadow-xl">
        {/* Welcome Message */}
        <div
          className={`mx-4 sm:mx-6 mb-6 p-4 rounded-xl shadow-md border 
  ${darkMode
              ? "bg-gray-900 border-gray-700 text-gray-200"
              : "bg-white border-gray-200 text-gray-800"
            }`}
        >
          <h2 className="text-lg font-semibold">
            Welcome back,{" "}
            <span className={darkMode ? "text-blue-500 font-semibold" : "text-blue-700 font-semibold"}>
              {userObj?.name ? userObj.name : "User"}
            </span>{" "}! 👋
          </h2>
          <p
            className={`text-sm mt-1 ${darkMode ? "text-gray-400" : "text-gray-600"
              }`}
          >
            {isSuperAdmin
              ? "Here you can manage users, sections, evaluation metrics, and all platform settings."
              : "Here you can view each learner's progress and reports."}
          </p>
        </div>

        {/* Tabs Header */}
        {isSuperAdmin && (
          <div
            className={`flex flex-wrap items-center justify-center sm:justify-start gap-3 mb-8 px-2 sm:px-3 lg:px-6 py-3 rounded-xl`}
          >
            {visibleTabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center cursor-pointer gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-lg shadow-md border-2 text-sm sm:text-base font-medium transition-all duration-200 relative group
                  ${activeTab === id
                    ? darkMode
                      ? "text-cyan-300 bg-cyan-900/30 border-cyan-700 shadow-md"
                      : "text-cyan-800 bg-cyan-100 border-cyan-300 shadow-md"
                    : darkMode
                      ? "text-gray-400 hover:text-cyan-300 hover:bg-gray-800/70 border-gray-800"
                      : "text-gray-600 hover:text-cyan-700 hover:bg-gray-100 border-gray-200"
                  }`}
              >
                <Icon size={18} />
                <span>{label}</span>
                {activeTab === id && (
                  <span
                    className={`absolute -bottom-[6px] left-0 right-0 mx-auto w-4/5 h-[2px] rounded-full transition-all duration-200 ${darkMode ? "bg-cyan-400" : "bg-cyan-700"
                      }`}
                  />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Tab Content */}
        <div className="px-1 sm:px-3 lg:px-6">
          {/* Normal admins only see user management directly */}
          {!isSuperAdmin && (
            <UserManagement userObj={userObj} isAdmin={isAdmin} isSuperAdmin={isSuperAdmin} darkMode={darkMode} themeColors={themeColors} />
          )}

          {/* Superadmins can switch between tabs */}
          {isSuperAdmin && activeTab === "user" && (
            <UserManagement userObj={userObj} isAdmin={isAdmin} isSuperAdmin={isSuperAdmin} darkMode={darkMode} themeColors={themeColors} />
          )}
          {isSuperAdmin && activeTab === "section" && (
            <SectionManagement darkMode={darkMode} themeColors={themeColors} />
          )}
          {isSuperAdmin && activeTab === "evaluation" && (
            <EvaluationMetrics darkMode={darkMode} themeColors={themeColors} />
          )}
          {isSuperAdmin && activeTab === "diagnostic" && (
            <DiagnosticMetrics darkMode={darkMode} themeColors={themeColors} />
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
