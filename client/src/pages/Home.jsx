import { useMemo, useState, useEffect } from "react";
import { useDarkMode } from "../context/DarkModeContext.jsx";
import { themeColors } from "../constant/themeColors.js";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Gamepad2,
  LineChart,
  Target,
} from "lucide-react";
import HeroSection from "../components/home/HeroSection.jsx";
import FeatureCard from "../components/home/FeatureCard.jsx";
import JourneyRow from "../components/home/JourneyRow.jsx";
import { apiEndpoints } from "../apiEndpoints.js";
import api from "../services/api.js";
import Loader from "../components/ui/Loader.jsx";
import Modal from "../components/ui/Modal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import McqIntroModal from "../components/home/McqIntroModal.jsx";
import SubjectiveIntroModal from "../components/home/SubjectiveIntroModal.jsx";
import GameIntroModal from "../components/home/GameIntroModal.jsx";

const Home = () => {
  const { darkMode } = useDarkMode();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [criteria, setCriteria] = useState([]);
  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mcqIntroOpen, setMcqIntroOpen] = useState(false);
  const [subjectiveIntroOpen, setSubjectiveIntroOpen] = useState(false);
  const [gameIntroOpen, setGameIntroOpen] = useState(false);
  const [preferredName, setPreferredName] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("preferred_display_name") || "";
  });

  // Fetch evaluation metrics
  useEffect(() => {
    const fetchEvalMetrics = async () => {
      try {
        const res = await api.get(apiEndpoints.GET_EVALUATION_METRICS);
        setCriteria(res.data || []);
      } catch (error) {
        console.error("Error fetching metrics:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvalMetrics();
  }, []);

  // Scroll to Assessment Journey section when navigating from navbar
  useEffect(() => {
    if (location.state?.scrollToJourney) {
      setTimeout(() => {
        const journeySection = document.getElementById('assessment-journey');
        if (journeySection) {
          journeySection.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        }
      }, 100);
    }
  }, [location]);

  const goToAssessment = () => setMcqIntroOpen(true);

  const goToGame = () => navigate("/game");

  // Wider container to reduce unused side space on large screens
  const container = "mx-auto w-full max-w-screen-2xl px-3 sm:px-6 lg:px-10 2xl:px-12";
  const sectionGap = "mt-10 sm:mt-12";
  // IMPORTANT: In this app, the public base path is always /ptc (see Router basename + nginx).
  // Using a hardcoded base avoids broken asset URLs if a build is produced with BASE_URL="/".

  const levels = useMemo(
    () => [
      {
        key: "L1",
        status: "Foundational Diagnostic",
        title: "AI Baselining and Knowledge Check",
        description:
          "Targeted diagnostic evaluations designed to validate foundational prompt engineering concepts and technical terminology.",
        infoTitle: "AI Baselining and Knowledge Check",
        infoBody: (
          <>
            <p className="text-sm sm:text-base leading-relaxed">
              Targeted diagnostic evaluations designed to validate foundational prompt engineering concepts and technical terminology. This stage provides instantaneous baseline performance data.
            </p>
            <div className={`mt-4 rounded-xl border px-4 py-4 ${darkMode ? "border-slate-800 bg-slate-800/50" : "border-slate-100 bg-slate-50"}`}>
              <div className="text-sm font-bold mb-1">Evaluation Methodology</div>
              <div className="text-sm leading-relaxed opacity-90">
                Automated algorithmic scoring with immediate competency gap identification and reporting.
              </div>
            </div>
          </>
        ),
        route: "/mcq",
      },
      {
        key: "L2",
        status: "Applied reasoning",
        title: "Applied Skill Assessment",
        description:
          "Comprehensive performance evaluation platform requiring high-fidelity prompt construction for complex commercial scenarios.",
        infoTitle: "Applied Skill Assessment",
        infoBody: (
          <>
            <p className="text-sm sm:text-base leading-relaxed">
              Comprehensive performance evaluation platform requiring high-fidelity prompt construction for complex commercial scenarios. Responses are analyzed across multiple qualitative and quantitative dimensions.
            </p>
            <div className={`mt-4 rounded-xl border px-4 py-4 ${darkMode ? "border-slate-800 bg-slate-800/50" : "border-slate-100 bg-slate-50"}`}>
              <div className="text-sm font-bold mb-3">Assessment Rubric</div>
              {loading ? (
                <div className="py-2">
                  <Loader />
                </div>
              ) : (
                <ul className="grid gap-2">
                  {criteria.map((item) => (
                    <li key={item._id} className="text-sm leading-relaxed flex gap-2">
                      <span className={`font-bold min-w-[100px] ${darkMode ? "text-indigo-400" : "text-indigo-600"}`}>{item.name}:</span>{" "}
                      <span className="opacity-80">{item.description}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 text-sm leading-relaxed opacity-90 pt-3 border-t border-slate-600/30">
                <span className="font-bold">Visualization:</span> Dynamic radar analytics provide multi-axis performance insights with peer benchmarking and targeted reskilling recommendations.
              </div>
            </div>
          </>
        ),
        route: "/subjective-questions",
      },
      {
        key: "L3",
        status: "Practical Simulation",
        title: "Applied Scenario Simulation",
        description:
          "Engaging, high-fidelity environment that tests the limits of prompt engineering skills through progressive architectural challenges.",
        infoTitle: "Applied Scenario Simulation",
        infoBody: (
          <>
            <p className="text-sm sm:text-base leading-relaxed">
              High-fidelity environment that tests the operational limits of prompt engineering skills through progressive architectural challenges and dynamic reasoning tests.
            </p>
            <div className={`mt-4 rounded-xl border px-4 py-4 ${darkMode ? "border-slate-800 bg-slate-800/50" : "border-slate-100 bg-slate-50"}`}>
              <div className="text-sm font-bold mb-3">Simulation Performance Tracking</div>
              <ul className="space-y-3 text-sm leading-relaxed">
                <li className="flex gap-2">
                  <span className={`font-bold min-w-[120px] ${darkMode ? "text-indigo-400" : "text-indigo-600"}`}>Performance KPIs:</span>{" "}
                  <span className="opacity-80">Real-time quantification of prompt precision, efficiency, and safety compliance.</span>
                </li>
              </ul>
              <div className="mt-4 text-sm leading-relaxed opacity-90 pt-3 border-t border-slate-700/30">
                <span className="font-bold">Universal Framework:</span> Applies a standardized rubric to ensure scoring consistency across all evaluation modalities.
              </div>
            </div>
          </>
        ),
        route: "/game",
      },
    ],
    [criteria, loading, darkMode]
  );



  return (
    <div
      className={`${darkMode ? themeColors.bgMain.dark : themeColors.bgMain.light
        } min-h-screen pb-16`}
    >
      <div className="w-full">
        <HeroSection onAssessment={goToAssessment} onGame={goToGame} />

        <div className={`${container}`}>
          <div id="assessment-journey" className={`${sectionGap} scroll-mt-24`}>
            <JourneyRow
              onLaunch={(item) => {
                if (item.key === "mcq") {
                  setMcqIntroOpen(true);
                } else if (item.key === "subjective") {
                  setSubjectiveIntroOpen(true);
                } else if (item.key === "game") {
                  setGameIntroOpen(true);
                } else {
                  navigate(item.route);
                }
              }}
            />
          </div>

          {/* FEATURES */}
          <section className={`${sectionGap}`} data-fade-in>
            <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
              <FeatureCard
                icon={<Target size={28} />}
                title="Skill Assessment"
                description="Comprehensive evaluation of your prompt engineering abilities with detailed feedback."
              />
              <FeatureCard
                icon={<Gamepad2 size={28} />}
                title="Interactive Challenges"
                description="Engaging game-based learning with progressive difficulty and real-world scenarios."
              />
              <FeatureCard
                icon={<LineChart size={28} />}
                title="Progress Tracking"
                description="Monitor your growth with detailed analytics, achievement badges, and skill progression insights."
              />
            </div>
          </section>

          {/* WHY THIS APPROACH (compressed + info popups) */}
          <section className={`${sectionGap}`} data-fade-in>
            <div
              className={`relative overflow-hidden rounded-3xl border px-6 py-10 sm:px-10 sm:py-12 text-center
                ${darkMode
                  ? "bg-slate-900 border-slate-800 text-slate-100 shadow-2xl backdrop-blur-xl"
                  : "bg-white border-slate-200 text-slate-900 shadow-lg backdrop-blur-xl"}
              `}
            >
              <div className="absolute top-0 left-0 w-full h-[4px] bg-indigo-600 z-10" />

              <h3 className={`text-2xl sm:text-4xl font-bold mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                Methodological Framework
              </h3>
              <p
                className={`text-base sm:text-lg max-w-3xl mx-auto leading-relaxed mb-10 ${darkMode ? "text-slate-400" : "text-slate-600"
                  }`}
              >
                Our readiness model evaluates critical dimensions — including technical proficiency, tool literacy, and governance — to ensure AI adoption is driven by empirical data, not assumptions.
              </p>

              <div className="mt-7">
                {/* Roadmap-style horizontal journey */}
                <div className="relative mx-auto max-w-4xl px-4">
                  {/* Connecting line behind the steps */}
                  <div
                    className={`pointer-events-none absolute left-12 right-12 top-8 h-0.5 hidden sm:block ${darkMode ? "bg-slate-800" : "bg-slate-100"
                      }`}
                    aria-hidden="true"
                  />

                  <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-10 sm:gap-6 text-center">
                    {[
                      {
                        k: "why-l1",
                        level: "1",
                        status: "Foundational Diagnostic",
                        title: "AI Baselining and Knowledge Check",
                        description:
                          "Validated assessments for core concepts and terminology with automated feedback loops.",
                      },
                      {
                        k: "why-l2",
                        level: "2",
                        status: "Applied reasoning",
                        title: "Applied Skill Assessment",
                        description:
                          "Multi-dimensional evaluation of complex prompt crafting across professional rubrics.",
                      },
                      {
                        k: "why-l3",
                        level: "3",
                        status: "Iterative mastery",
                        title: "Applied Scenario Simulation",
                        description:
                          "High-fidelity simulations that measure operational performance in dynamic environments.",
                      },
                    ].map((item, index) => (
                      <button
                        key={item.k}
                        type="button"
                        onClick={() =>
                          setInfo({
                            title: `Phase ${item.level}: ${item.title}`,
                            body: (
                              <div className="space-y-4 pt-2">
                                <div className="flex items-center gap-3">
                                  <span
                                    className={`inline-flex items-center justify-center rounded-lg h-8 w-8 font-bold ${darkMode
                                      ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                                      : "bg-indigo-50 text-indigo-600 border border-indigo-100"
                                      }`}
                                  >
                                    {item.level}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest border ${darkMode ? "border-slate-800 bg-slate-800 text-slate-300" : "border-slate-100 bg-slate-50 text-slate-600"
                                      }`}
                                  >
                                    {item.status}
                                  </span>
                                </div>
                                <p className="text-sm sm:text-base leading-relaxed opacity-90">{item.description}</p>
                              </div>
                            ),
                          })
                        }
                        className="group relative flex flex-col items-center gap-4 focus-visible:outline-none cursor-pointer"
                      >
                        <div className="relative z-10">
                          <div
                            className={`flex items-center justify-center h-16 w-16 rounded-2xl border-2 transition-all duration-300 shadow-lg
                              ${darkMode
                                ? "bg-slate-900 border-slate-800 text-indigo-400 group-hover:border-indigo-500 shadow-black/40"
                                : "bg-white border-slate-100 text-indigo-600 group-hover:border-indigo-300 shadow-slate-200"
                              } group-hover:scale-110`}
                          >
                            <span className="text-xl font-bold">
                              {item.level}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className={`text-[10px] font-bold uppercase tracking-widest ${darkMode ? "text-indigo-400" : "text-indigo-600"} opacity-80`}>
                            {item.status}
                          </div>
                          <div className={`text-base font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
                            {item.title}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              <p className={`mt-12 text-sm sm:text-base max-w-3xl mx-auto leading-relaxed border-t pt-8 ${darkMode ? "text-slate-500 border-slate-800" : "text-slate-500 border-slate-100"}`}>
                All evaluation stages utilize a shared competency framework, ensuring longitudinal data consistency while offering multiple engagement modalities.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Info modal */}
      <Modal open={!!info} title={info?.title} onClose={() => setInfo(null)}>
        <div className={`${darkMode ? "text-gray-200" : "text-gray-800"}`}>{info?.body}</div>
      </Modal>

      {/* Profile modal */}
      <Modal open={profileOpen} title="Profile" onClose={() => setProfileOpen(false)} maxWidthClass="max-w-xl">
        <div className="space-y-5">
          <div className="grid gap-3">
            <label className={`text-xs font-semibold ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
              Preferred display name
            </label>
            <input
              value={preferredName}
              onChange={(e) => setPreferredName(e.target.value)}
              placeholder={user?.name || user?.username || "Enter a preferred name"}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none
                ${darkMode ? "bg-white/5 border-white/10 text-gray-100 placeholder:text-gray-500" : "bg-white border-gray-200 text-gray-900 placeholder:text-gray-400"}
              `}
            />
            <div className={`text-xs ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
              Saved locally in your browser and used for personalization.
            </div>
          </div>

          <div className={`rounded-2xl border p-4 ${darkMode ? "border-white/10 bg-white/5" : "border-gray-200 bg-gray-50"}`}>
            <div className="text-sm font-semibold mb-3">Account details</div>
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className={`${darkMode ? "text-gray-400" : "text-gray-600"}`}>Name</span>
                <span className="font-medium truncate max-w-[70%]">{user?.name || user?.username || "—"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className={`${darkMode ? "text-gray-400" : "text-gray-600"}`}>Email</span>
                <span className="truncate max-w-[70%]">{user?.email || "—"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className={`${darkMode ? "text-gray-400" : "text-gray-600"}`}>Company</span>
                <span className="truncate max-w-[70%]">{user?.company_name || "—"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className={`${darkMode ? "text-gray-400" : "text-gray-600"}`}>Department</span>
                <span className="truncate max-w-[70%]">{user?.department_name || "—"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className={`${darkMode ? "text-gray-400" : "text-gray-600"}`}>Role</span>
                <span className="truncate max-w-[70%]">{user?.role || "—"}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  localStorage.setItem("preferred_display_name", preferredName);
                }
                setProfileOpen(false);
              }}
              className={`rounded-xl px-4 py-2 text-sm font-semibold border transition cursor-pointer
                ${darkMode
                  ? "bg-gradient-to-r from-cyan-600/80 to-purple-600/80 text-white border-white/10 hover:from-cyan-500 hover:to-purple-500"
                  : "bg-gradient-to-r from-cyan-600 to-purple-600 text-white border-cyan-600/20 hover:from-cyan-700 hover:to-purple-700"}
              `}
            >
              Save
            </button>
          </div>
        </div>
      </Modal>

      <McqIntroModal
        open={mcqIntroOpen}
        onClose={() => setMcqIntroOpen(false)}
        darkMode={darkMode}
      />

      <SubjectiveIntroModal
        open={subjectiveIntroOpen}
        onClose={() => setSubjectiveIntroOpen(false)}
        darkMode={darkMode}
        criteria={criteria}
        loading={loading}
      />

      <GameIntroModal
        open={gameIntroOpen}
        onClose={() => setGameIntroOpen(false)}
        darkMode={darkMode}
        criteria={criteria}
        loading={loading}
      />
    </div>
  );
};

export default Home;