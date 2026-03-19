import {
  LayoutGrid,
  FileText,
  Gamepad2,
  Trophy,
  CheckCircle2,
  TrendingUp
} from "lucide-react";
import { motion } from "framer-motion";

function UserProgress({ user, totals, darkMode, customCounts }) {
  const items = [
    {
      label: "AI Baselining and Knowledge Check",
      count: customCounts?.mcq ?? (user.progress?.completedMCQs?.length || 0),
      total: totals.totalMCQs || 0,
      icon: LayoutGrid,
      desc: "Foundational Diagnostic",
    },
    {
      label: "Applied Skill Assessment",
      count: customCounts?.subjective ?? (user.progress?.completedQuestions?.length || 0),
      total: totals.totalQuestions || 0,
      icon: FileText,
      desc: "Applied reasoning",
    },
    {
      label: "Applied Scenario Simulation",
      count: customCounts?.game ?? (user.progress?.completedLevels?.length || 0),
      total: totals.totalLevels || 0,
      icon: Gamepad2,
      desc: "Iterative mastery",
    },
  ];

  return (
    <div className="w-full">
      <div className="flex items-center gap-4 mb-8">
        <div className={`p-2.5 rounded-xl ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600 shadow-sm"}`}>
          <TrendingUp className="w-5 h-5" />
        </div>
        <h2 className={`text-xl font-bold uppercase tracking-tight ${darkMode ? "text-white" : "text-slate-900"}`}>
          Progress <span className="text-blue-600">Overview</span>
        </h2>
        <div className={"h-[1px] flex-1 hidden md:block bg-slate-500"}></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((item, idx) => {
          const displayCount = Math.min(item.count, item.total);
          const percent = item.total > 0 ? Math.min(100, Math.round((displayCount / item.total) * 100)) : 0;

          return (
            <div
              key={idx}
              className={`group p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden ${darkMode
                ? "bg-slate-900/40 border-slate-800 hover:border-slate-700"
                : "bg-white border-slate-100 hover:shadow-lg shadow-sm"
                }`}
            >
              {/* Vertical Accent Line */}
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-600/30 group-hover:bg-blue-600 transition-colors" />

              <div className="flex items-start justify-between mb-4">
                <div className={`p-2.5 rounded-xl ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600"}`}>
                  <item.icon className="w-5 h-5" />
                </div>
                {percent === 100 && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    <CheckCircle2 className="w-3 h-3" />
                    <span className="text-[10px] font-bold uppercase">Completed</span>
                  </div>
                )}
              </div>

              <div className="space-y-1 mb-6">
                <h5 className={`text-sm font-bold tracking-tight ${darkMode ? "text-slate-200" : "text-slate-800"}`}>
                  {item.label}
                </h5>
                <p className="text-[10px] font-semibold opacity-80 uppercase tracking-widest">{item.desc}</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-end justify-between">
                  <div className="flex items-baseline gap-1">
                    <span className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-600'}`}>{displayCount}</span>
                    <span className="text-sm font-bold opacity-50 uppercase tracking-tighter">/ {item.total}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[13px] font-bold text-blue-500">{percent}%</span>
                  </div>
                </div>

                <div className={`h-1.5 w-full rounded-full overflow-hidden ${darkMode ? "bg-slate-800" : "bg-slate-300"}`}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percent}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full rounded-full bg-blue-600 relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-white/10" />
                  </motion.div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default UserProgress;
