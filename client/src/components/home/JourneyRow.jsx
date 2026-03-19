import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDarkMode } from "../../context/DarkModeContext";
import { motion } from "framer-motion";
import {
  Info,
  ArrowRight,
  ClipboardList,
  BarChart3,
  Terminal,
  LineChart
} from "lucide-react";

export default function JourneyRow({ onLaunch }) {
  const { darkMode } = useDarkMode();
  const navigate = useNavigate();

  const items = useMemo(
    () => [
      {
        key: "mcq",
        step: "01",
        title: "AI Baselining and Knowledge Check",
        description:
          "Benchmark your core knowledge of prompt engineering principles and terminology.",
        icon: ClipboardList,
        route: "/mcq"
      },
      {
        key: "subjective",
        step: "02",
        title: "Applied Skill Assessment",
        description:
          "Craft high-fidelity prompts for real-world scenarios with AI-driven multi-dimensional scoring.",
        icon: BarChart3,
        route: "/subjective-questions"
      },
      {
        key: "game",
        step: "03",
        title: "Applied Scenario Simulation",
        description:
          "Apply your reasoning and skills in complex, progressive environments with real-time feedback.",
        icon: Terminal,
        route: "/game"
      },
      {
        key: "dashboard",
        step: "04",
        title: "Dashboard View",
        description:
          "View breakdowns of your skill metrics in a clean visual dashboard and track your progress.",
        icon: LineChart,
        route: "/dashboard"
      }
    ],
    []
  );

  const titleColor = darkMode ? "text-slate-100" : "text-slate-900";
  const mutedColor = darkMode ? "text-slate-400" : "text-slate-500";

  return (
    <section className="w-full mt-12 mb-16 px-4">
      {/* Header */}
      <div className="mb-10 text-center max-w-2xl mx-auto">
        <h2 className={`text-3xl sm:text-4xl font-bold tracking-tight mb-4 ${titleColor}`}>
          Assessment Journey
        </h2>
        <div className={`h-1.5 w-20 bg-indigo-500 mx-auto rounded-full mb-6 opacity-80`} />
        <p className={`text-lg font-medium leading-relaxed ${mutedColor}`}>
          A structured methodology to transition from foundational knowledge to applied mastery.
        </p>
      </div>

      {/* Cards container with connecting line */}
      <div className="relative">
        {/* Horizontal Connecting Line (visible on large screens) */}
        <div
          className={`absolute top-8 left-[10%] right-[10%] h-[2px] hidden xl:block 
            ${darkMode ? "bg-slate-800" : "bg-slate-300"}`}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
          {items.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className="group relative flex flex-col"
              >
                {/* Step Indicator & Icon Container */}
                <div className="flex flex-col items-center mb-8">
                  <div
                    className={`relative z-20 flex h-16 w-16 items-center justify-center rounded-2xl border-2 transition-all duration-300
                      ${darkMode
                        ? "bg-slate-900 border-slate-800 group-hover:border-indigo-500 text-slate-300 group-hover:text-indigo-400 shadow-2xl"
                        : "bg-white border-slate-100 group-hover:border-indigo-300 text-slate-600 group-hover:text-indigo-600 shadow-md"
                      }`}
                  >
                    <Icon className="h-7 w-7" />

                    {/* Step number badge */}
                    <div className={`absolute -top-3 -right-3 h-7 w-7 flex items-center justify-center rounded-full text-[10px] font-bold border-2
                      ${darkMode
                        ? "bg-slate-800 border-slate-950 text-slate-400 group-hover:text-indigo-300"
                        : "bg-slate-100 border-white text-slate-500 group-hover:text-indigo-600"
                      }`}
                    >
                      {item.step}
                    </div>
                  </div>
                </div>

                {/* Content Card */}
                <div
                  className={`flex flex-col h-full p-7 rounded-2xl border transition-all duration-300 text-center xl:text-left
                    ${darkMode
                      ? "bg-slate-900/40 border-slate-800/50 hover:bg-slate-900/60 hover:border-slate-700 shadow-xl"
                      : "bg-white border-slate-200/60 hover:border-slate-300 hover:shadow-lg shadow-sm"
                    }`}
                >
                  <div className="flex-grow">
                    <h3 className={`text-xl font-bold tracking-tight mb-3 ${titleColor} group-hover:text-indigo-500 transition-colors`}>
                      {item.title}
                    </h3>
                    <p className={`text-sm leading-relaxed mb-6 ${mutedColor}`}>
                      {item.description}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-center xl:justify-start gap-4 mt-auto pt-2">
                    <button
                      onClick={() => onLaunch ? onLaunch(item) : navigate(item.route)}
                      className={`flex items-center justify-center gap-2 cursor-pointer text-sm font-bold px-5 h-10 rounded-lg transition-all duration-300 transform active:scale-95
                        ${darkMode
                          ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/40"
                          : "bg-slate-900 hover:bg-slate-800 text-white shadow-md shadow-slate-200"
                        }`}
                    >
                      Launch
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
