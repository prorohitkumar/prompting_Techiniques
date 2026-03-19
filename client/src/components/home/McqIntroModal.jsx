import { useNavigate } from "react-router-dom";
import { Target, Rocket, ArrowRight } from "lucide-react";
import Modal from "../ui/Modal";

const diagnosticRows = [
    { d: "Awareness & Mindset", m: "Psychological orientation + conceptual grounding" },
    { d: "Tool Literacy", m: "Ability to use AI tools effectively" },
    { d: "Universal AI Work Practices", m: "Ability to apply AI in one's job (Practical application patterns applicable to all roles)" },
    { d: "Governance & Safety", m: "Risk control & compliance discipline" },
    { d: "Transformation Capability", m: "Strategic AI leadership" },
];

export default function McqIntroModal({ open, onClose, darkMode }) {
    const navigate = useNavigate();

    return (
        <Modal
            open={open}
            title="AI Baselining and Knowledge Check"
            onClose={onClose}
            maxWidthClass="max-w-2xl"
        >
            <div className="space-y-8 py-2">
                <div className="space-y-4">
                    <p className={`text-sm sm:text-base leading-relaxed ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                        The assessment measures readiness across {diagnosticRows.length} core dimensions:
                    </p>

                    <div className={`overflow-hidden rounded-2xl border ${darkMode ? "border-slate-800 bg-slate-900/50" : "border-slate-200 bg-white shadow-sm"}`}>
                        <table className="w-full text-left border-collapse">
                            <thead className={`${darkMode ? "bg-slate-800/80 text-gray-300" : "bg-slate-50 text-slate-700"} text-xs uppercase font-bold tracking-wider`}>
                                <tr>
                                    <th className="px-5 py-4 w-1/3 border-b border-inherit">Dimension</th>
                                    <th className="px-5 py-4 border-b border-inherit">What it Measures</th>
                                </tr>
                            </thead>
                            <tbody className={`text-sm ${darkMode ? "text-gray-400" : "text-slate-600"}`}>
                                {diagnosticRows.map((row, i, arr) => (
                                    <tr key={row.d} className={`group ${i !== arr.length - 1 ? (darkMode ? "border-b border-slate-800" : "border-b border-slate-100") : ""}`}>
                                        <td className={`px-5 py-4 font-semibold ${darkMode ? "text-indigo-400" : "text-indigo-600"}`}>{row.d}</td>
                                        <td className="px-5 py-4 leading-relaxed">{row.m}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className={`rounded-xl border px-5 py-4 ${darkMode ? "border-slate-800 bg-slate-800/50" : "border-slate-100 bg-slate-50"}`}>
                    <div className="text-sm font-bold mb-1">Evaluation Methodology</div>
                    <div className={`text-sm leading-relaxed ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                        Automated algorithmic scoring with immediate competency gap identification and reporting. This stage provides instantaneous performance insights.
                    </div>
                </div>

                <div className={`relative overflow-hidden rounded-2xl border p-5 transition-all
          ${darkMode
                        ? "bg-amber-500/5 border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.05)]"
                        : "bg-amber-50/50 border-amber-200 shadow-sm"
                    }
        `}>
                    <div className="flex items-start gap-4">
                        <div className={`mt-0.5 p-2 rounded-xl flex-shrink-0 ${darkMode ? "bg-amber-500/20 text-amber-500" : "bg-amber-100 text-amber-600"}`}>
                            <Target size={20} />
                        </div>
                        <div className="space-y-2">
                            <h5
                                className={`text-[11px] font-bold uppercase tracking-[0.2em] ${darkMode ? "text-amber-500" : "text-amber-700"
                                    }`}
                            >
                                Important Note
                            </h5>

                            <p
                                className={`text-sm leading-relaxed font-medium ${darkMode ? "text-amber-200/80" : "text-amber-900/80"
                                    }`}
                            >
                                Every attempt is a{" "}
                                <span className="font-bold underline decoration-2 underline-offset-4">
                                    fresh attempt
                                </span>.
                            </p>

                            <p
                                className={`text-sm leading-relaxed ${darkMode ? "text-amber-200/80" : "text-amber-900/80"
                                    }`}
                            >
                                Each evaluation serves as a clean benchmark of your current capability.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end pt-2">
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            navigate("/mcq");
                        }}
                        className={`group flex items-center gap-3 rounded-xl px-8 py-3.5 text-sm font-bold border transition-all duration-300 transform active:scale-95 cursor-pointer
              ${darkMode
                                ? "bg-indigo-600 text-white border-white/10 hover:bg-indigo-500 shadow-lg shadow-indigo-900/40"
                                : "bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-200 hover:bg-slate-800"}
            `}
                    >
                        <Rocket size={16} className={`${darkMode ? "text-indigo-400" : "text-indigo-300"} fill-current`} />
                        Start Assessment
                        <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                    </button>
                </div>
            </div>
        </Modal>
    );
}
