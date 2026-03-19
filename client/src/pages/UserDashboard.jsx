import { useEffect, useState } from "react";
import { useDarkMode } from "../context/DarkModeContext";
import { themeColors } from "../constant/themeColors";
import { AlertTriangle, FileText, CheckCircle, History, Building2, Briefcase } from "lucide-react";
import api from "../services/api";
import Loader from "../components/ui/Loader";
import { apiEndpoints } from "../apiEndpoints";
import UserProgress from "../components/dashboard/user-management/UserDetailsModal/UserProgress";
import UserRadarChart from "../components/dashboard/user-management/UserDetailsModal/UserRadarChart";
import UserAttemptsSection from "../components/dashboard/user-management/UserDetailsModal/UserAttemptsSection";
import ReportView from "../components/ReportView";
import McqDiagnosticView from "../components/dashboard/user-management/UserDetailsModal/McqDiagnosticView";

function UserDashboard({ userObj }) {
  const { darkMode } = useDarkMode();

  // State management
  const [userDetails, setUserDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedAttemptType, setSelectedAttemptType] = useState("MCQ");
  const [l1Page, setL1Page] = useState(1);
  const [l2Page, setL2Page] = useState(1);
  const [l3Page, setL3Page] = useState(1);
  const [isNarrow, setIsNarrow] = useState(false);
  const [showReport, setShowReport] = useState(false);

  const ITEMS_PER_PAGE = 20;

  // Fetch user details
  useEffect(() => {
    const fetchUserDetails = async () => {
      if (!userObj?._id) return;
      try {
        const resDetails = await api.get(apiEndpoints.USER_DETAILS(userObj._id), {
          params: {
            progress: true,
            mcqResponses: true,
            subjectiveResponses: true,
            levelResponses: true,
          },
        });
        setUserDetails(resDetails.data);
      } catch (error) {
        console.error("❌ Error fetching user details:", error);
        setUserDetails(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUserDetails();
  }, [userObj?._id]);

  // Responsive layout logic
  useEffect(() => {
    const handleResize = () => {
      const vw = window.innerWidth;
      setIsNarrow(vw <= 1000);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Loading State
  if (loading) {
    return (
      <div
        className={`h-[85vh] flex items-center justify-center ${themeColors.bgMain[darkMode ? "dark" : "light"]}`}
      >
        <Loader />
      </div>
    );
  }

  // Error State
  if (!userDetails) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${themeColors.bgMain[darkMode ? "dark" : "light"]}`}
      >
        <p className="flex items-center justify-center gap-2 text-red-500 text-sm font-medium">
          <AlertTriangle className="w-4 h-4" />
          Unable to load user data. Please try again later.
        </p>
      </div>
    );
  }

  // Extract Data
  const { user, totals } = userDetails;
  const l1Attempts = userDetails.mcqResponses || [];
  const l2Attempts = userDetails.subjectiveResponsesByFolder || [];
  const l3Attempts = userDetails.levelResponsesByFolder || [];

  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  // Professional Card Styles
  const cardClass = `rounded-2xl p-6 transition-all duration-500 border relative overflow-hidden ${darkMode
    ? "bg-[#0f172a]/40 border-slate-800 shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:shadow-blue-500/10"
    : "bg-white border-slate-200 shadow-[0_8px_32px_rgba(31,38,135,0.07)] hover:border-slate-300"
    }`;

  return (
    <div
      className={`min-h-screen px-3 sm:px-6 lg:px-10 py-10 space-y-10 ${themeColors.bgMain[darkMode ? "dark" : "light"]
        }`}
    >
      <div className="max-w-8xl mx-auto w-full space-y-10">

        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">

          <div>
            <h1
              className={`text-2xl sm:text-3xl font-bold ${darkMode ? "text-white" : "text-gray-900"
                }`}
            >
              Welcome back,{" "}
              <span
                className={
                  darkMode
                    ? "text-blue-500 font-semibold"
                    : "text-blue-700 font-semibold"
                }
              >
                {user?.username || "User"}
              </span>{" "}
              !👋
            </h1>

            <p
              className={`text-sm mt-1 ${darkMode ? "text-gray-400" : "text-gray-600"
                }`}
            >
              Here’s your personal performance dashboard.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">

            {/* Member Since */}
            <div
              className={`flex items-center gap-3 px-5 py-3 rounded-2xl border text-sm font-semibold transition-all ${darkMode
                ? "bg-slate-900/50 text-slate-300 border-slate-800"
                : "bg-white text-slate-600 border-slate-200 shadow-sm"
                }`}
            >
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500">
                <CheckCircle className="w-4 h-4" />
              </div>

              <span>
                Joined{" "}
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric"
                  })
                  : "—"}
              </span>
            </div>

            {/* Company */}
            {user?.company_name && (
              <div
                className={`flex items-center gap-3 px-5 py-3 rounded-2xl border text-sm font-semibold transition-all ${darkMode
                  ? "bg-slate-900/50 text-slate-300 border-slate-800"
                  : "bg-white text-slate-600 border-slate-200 shadow-sm"
                  }`}
              >
                <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
                  <Building2 className="w-4 h-4" />
                </div>
                <span>{user.company_name}</span>
              </div>
            )}

            {/* Department */}
            {user?.department_name && (
              <div
                className={`flex items-center gap-3 px-5 py-3 rounded-2xl border text-sm font-semibold transition-all ${darkMode
                  ? "bg-slate-900/50 text-slate-300 border-slate-800"
                  : "bg-white text-slate-600 border-slate-200 shadow-sm"
                  }`}
              >
                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-500">
                  <Briefcase className="w-4 h-4" />
                </div>
                <span>{user.department_name}</span>
              </div>
            )}

            {/* Generate Report Button */}
            {/* <button
              onClick={() => setShowReport(true)}
              className={`group flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer font-semibold transition-all hover:scale-[1.02] active:scale-95 ${darkMode
                ? "bg-blue-600 text-white hover:bg-blue-700"
                : "bg-slate-900 text-white hover:bg-slate-800 shadow-xl shadow-slate-200"
                }`}
            >
              <FileText className="w-4 h-4" />
              Report
            </button> */}

          </div>
        </div>

        <section
          className={`${cardClass} transition-all duration-700 w-full`}
        >
          {/* Subtle Gradient Overlay */}
          <div className={`absolute top-0 right-0 w-32 h-32 blur-[60px] opacity-20 transition-colors ${darkMode ? 'bg-blue-500' : 'bg-blue-100'}`} />
          <UserProgress
            user={user}
            totals={totals}
            darkMode={darkMode}
          />
        </section>

        {/* AI Baselining and Knowledge Check Matrix */}
        {l1Attempts.length > 0 && (
          <section className={`${cardClass} transition-all duration-700 w-full pt-4`}>
            <div className="mb-4 px-2">
              <span className={`text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full ${darkMode ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-blue-50 text-blue-700 border border-blue-100'}`}>
                Latest Attempt's Data
              </span>
            </div>
            <McqDiagnosticView mcqResponses={l1Attempts} darkMode={darkMode} />
          </section>
        )}

        {/* Performance Radar Section - High-Level Visualization */}
        <section
          className={`${cardClass} transition-all duration-700 w-full relative group`}
        >
          {/* Subtle Gradient Overlay */}
          <div className={`absolute bottom-0 right-0 w-48 h-48 blur-[80px] opacity-10 transition-colors group-hover:opacity-20 ${darkMode ? 'bg-purple-500' : 'bg-purple-100'}`} />

          <div className="mb-4 px-2 relative z-10">
            <span className={`text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full ${darkMode ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-blue-50 text-blue-700 border border-blue-100'}`}>
              Latest Attempt's Data
            </span>
          </div>

          <UserRadarChart userId={user.id} darkMode={darkMode} latest={true} />
        </section>

        {/* Assessment History Section */}
        <div className="space-y-8 pt-4">
          <div className="flex items-center gap-4 mb-8 mt-10">
            <div className={`p-2.5 rounded-xl ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600 shadow-sm"}`}>
              <History className="w-5 h-5" />
            </div>
            <h2 className={`text-xl font-bold uppercase tracking-tight ${darkMode ? "text-white" : "text-slate-900"}`}>
              Assessment <span className="text-blue-600">History</span>
            </h2>
            <div className={"h-[1px] flex-1 bg-slate-500"}></div>
          </div>

          <section className={`${cardClass} !p-0 border-none bg-transparent shadow-none overflow-visible`}>
            <UserAttemptsSection
              user={user}
              selectedAttemptType={selectedAttemptType}
              setSelectedAttemptType={setSelectedAttemptType}
              l1Attempts={l1Attempts}
              l2Attempts={l2Attempts}
              l3Attempts={l3Attempts}
              l1Page={l1Page}
              setL1Page={setL1Page}
              l2Page={l2Page}
              setL2Page={setL2Page}
              l3Page={l3Page}
              setL3Page={setL3Page}
              ITEMS_PER_PAGE={ITEMS_PER_PAGE}
              formatDate={formatDate}
              darkMode={darkMode}
            />
          </section>
        </div>
      </div >

      {/* Report Modal */}
      {
        showReport && (
          <ReportView
            user={user}
            onClose={() => setShowReport(false)}
          />
        )
      }
    </div >
  );
}

export default UserDashboard;
