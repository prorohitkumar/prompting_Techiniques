import { useNavigate } from "react-router-dom";
import { Target, Rocket, ArrowRight, Gamepad2 } from "lucide-react";
import Modal from "../ui/Modal";

import Loader from "../ui/Loader";

export default function GameIntroModal({ open, onClose, darkMode, criteria, loading }) {
    const navigate = useNavigate();

    return (
        <Modal
            open={open}
            title="Prompt Quest: Scenario Simulation"
            onClose={onClose}
            maxWidthClass="max-w-2xl"
        >
            <div className="space-y-8 py-2">
                <div className="space-y-6">
                    <p className={`text-sm sm:text-base leading-relaxed ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                        Embark on a high-fidelity journey through the mystical realm of AI. Guide digital spirits and solve progressive architectural challenges using your prompt engineering skills.
                    </p>

                    <div className={`mt-4 rounded-xl border px-4 py-4 ${darkMode ? "border-slate-800 bg-slate-800/50" : "border-slate-100 bg-slate-50"}`}>
                        <div className="flex items-center gap-2 mb-3">

                            <div className="text-sm font-bold">Assessment Rubric</div>
                        </div>

                        {loading ? (
                            <div className="py-2">
                                <Loader />
                            </div>
                        ) : (
                            <ul className="grid gap-2">
                                {criteria?.map((item) => (
                                    <li key={item._id} className="text-sm leading-relaxed flex gap-2">
                                        <span className={`font-bold min-w-[100px] flex-shrink-0 ${darkMode ? "text-indigo-400" : "text-indigo-600"}`}>{item.name}:</span>{" "}
                                        <span className={`opacity-80 ${darkMode ? "text-gray-300" : "text-slate-600"}`}>{item.description}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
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
                        <div>
                            <h5 className={`text-[11px] font-bold uppercase tracking-[0.2em] mb-2 ${darkMode ? "text-amber-500" : "text-amber-700"}`}>
                                Important Note
                            </h5>
                            <div className={`space-y-3 text-sm leading-relaxed font-medium ${darkMode ? "text-amber-200/80" : "text-amber-900/80"}`}>
                                <p>• You can attempt each question up to <span className="font-bold underline decoration-2 underline-offset-4">5 times</span>.</p>
                                <p>• Every submission is first checked by a <span className="italic">pre-validator</span> to ensure the response is relevant to the task and not random or unrelated input.</p>
                                <p>• If the response passes this check, it proceeds to the final evaluation, where it is graded using an <span className="italic">LLM-as-a-judge</span> system.</p>
                                <p className="pt-1 opacity-90 italic underline decoration-1 underline-offset-4 font-bold">Please note: After 5 attempts, you will no longer be able to attempt the question.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end pt-2">
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            navigate("/game");
                        }}
                        className={`group flex items-center gap-3 rounded-md px-8 py-3.5 text-sm font-bold border transition-all duration-300 transform active:scale-95 cursor-pointer
              ${darkMode
                                ? "bg-indigo-600 text-white border-white/10 hover:bg-indigo-500 shadow-lg shadow-indigo-900/40"
                                : "bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-200 hover:bg-slate-800"}
            `}
                    >
                        <Rocket size={16} className={`${darkMode ? "text-indigo-400" : "text-indigo-300"} fill-current`} />
                        Launch Simulation
                        <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                    </button>
                </div>
            </div>
        </Modal>
    );
}
