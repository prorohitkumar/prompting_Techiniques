import React, { useEffect, useState, useMemo } from "react";
import {
    RadarChart,
    Radar,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    ResponsiveContainer,
    Tooltip as RechartsTooltip
} from "recharts";
import { Info, Target, MousePointer2, Activity, Filter } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../../../services/api";
import { apiEndpoints } from "../../../../apiEndpoints";

/**
 * UserRadarChart - High Fidelity Performance Visualization
 * Visualizes evaluation metrics from Subjective and Game sources.
 */
function UserRadarChart({ userId, darkMode, latest = false }) {
    const [metricData, setMetricData] = useState([]);
    const [selectedSources, setSelectedSources] = useState(["Subjective", "Game"]);

    useEffect(() => {
        if (!userId) return;
        const fetchMetrics = async () => {
            try {
                const res = await api.get(apiEndpoints.USER_RESPONSE_VALUES(userId), {
                    params: { latest: latest ? "true" : "false" }
                });
                setMetricData(res.data.metrics || []);
            } catch (err) {
                console.error("❌ Error fetching metric values:", err);
            }
        };
        fetchMetrics();
    }, [userId, latest]);

    // Processing Logic
    const combinedMetrics = useMemo(() => {
        const filtered = metricData.filter((m) => selectedSources.includes(m.source || "ALL"));
        const merged = {};
        filtered.forEach((m) => {
            const key = m.metric.trim().toLowerCase();
            if (!merged[key]) {
                merged[key] = { total: 0, count: 0, displayName: m.metric };
            }
            merged[key].total += m.score;
            merged[key].count += 1;
        });

        return Object.values(merged).map((m) => ({
            subject: m.displayName.charAt(0).toUpperCase() + m.displayName.slice(1).toLowerCase(),
            score: Math.round(m.total / m.count),
            full: m.displayName
        })).sort((a, b) => b.score - a.score);
    }, [metricData, selectedSources]);

    const toggleSource = (source) => {
        setSelectedSources((prev) => {
            if (source === "All") return ["Subjective", "Game"];
            const updated = prev.includes(source)
                ? prev.filter((s) => s !== source)
                : [...prev, source];
            return updated.length === 0 ? [source] : updated;
        });
    };

    const buttons = ["Subjective", "Game"];

    return (
        <div className="w-full space-y-6 animate-in fade-in duration-700">
            {/* Header Section */}
            <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4 md:pb-0 ${darkMode ? "border-slate-800" : "border-slate-200"}`}>
                <div className="flex items-center gap-4 flex-1">
                    <div className="p-2 rounded-lg bg-blue-500/10">
                        <Target className="w-5 h-5 text-blue-500" />
                    </div>
                    <div>
                        <h2 className={`text-lg md:text-xl font-bold uppercase tracking-tight ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Subjective + Game <span className="text-blue-600">Chart</span>
                        </h2>
                    </div>
                    <div className="h-[1px] flex-1 hidden lg:block bg-slate-500/30"></div>
                </div>

                {/* Filter Pills */}
                <div className={`p-1 rounded-lg border flex flex-wrap items-center gap-1 ${darkMode ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-200 shadow-sm"}`}>
                    <div className="flex items-center gap-2 px-3 py-1 border-r border-slate-500/10 mr-1">
                        <Filter className="w-3 h-3 text-blue-500 opacity-60" />
                        <span className={`text-[10px] md:text-xs font-bold uppercase tracking-wider opacity-60 ${darkMode ? "text-slate-300" : "text-slate-700"}`}>Source:</span>
                    </div>
                    <div className="flex items-center gap-1">
                        {buttons.map((btn) => (
                            <button
                                key={btn}
                                onClick={() => toggleSource(btn)}
                                className={`px-2 md:px-3 py-1 md:py-1.5 rounded-md text-[10px] md:text-sm font-bold transition-all cursor-pointer ${selectedSources.includes(btn)
                                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                                    : darkMode ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-800 hover:text-slate-900 hover:bg-slate-50"}`}
                            >
                                {btn}
                            </button>
                        ))}
                        <button
                            onClick={() => toggleSource("All")}
                            className={`px-2 md:px-3 py-1 md:py-1.5 rounded-md text-[10px] md:text-sm font-bold transition-all cursor-pointer ${selectedSources.length === 2
                                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                                : darkMode ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-800 hover:text-slate-900 hover:bg-slate-50"}`}
                        >
                            All
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Radar Chart Panel */}
                <div className={`lg:col-span-8 p-6 rounded-2xl border relative overflow-hidden h-[450px] shadow-xl transition-all ${darkMode ? "bg-black/40 border-slate-800" : "bg-white border-slate-200"}`}>
                    <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-blue-500/0 via-blue-500 to-blue-500/0 opacity-70" />

                    {combinedMetrics.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={50}>
                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={combinedMetrics}>
                                <PolarGrid stroke={darkMode ? "#334155" : "#c2c2c2ff"} />
                                <PolarAngleAxis
                                    dataKey="subject"
                                    tick={{ fill: darkMode ? "#94a3b8" : "#1e293b", fontSize: 11, fontWeight: 700 }}
                                />
                                <PolarRadiusAxis
                                    angle={30}
                                    domain={[0, 100]}
                                    tick={false}
                                    axisLine={false}
                                />
                                <Radar
                                    name="Evaluation"
                                    dataKey="score"
                                    stroke="#3b82f6"
                                    fill="#3b82f6"
                                    fillOpacity={0.15}
                                    strokeWidth={2}
                                    dot={{ r: 4, fill: "#3b82f6", strokeWidth: 2, stroke: darkMode ? "#000" : "#fff" }}
                                    activeDot={{ r: 6, strokeWidth: 0, fill: "#2563eb" }}
                                />
                                <RechartsTooltip
                                    cursor={{ stroke: '#3b82f6', strokeWidth: 1 }}
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            const data = payload[0].payload;
                                            return (
                                                <div className={`px-4 py-3 rounded-lg border shadow-2xl backdrop-blur-md ${darkMode ? 'bg-black border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <div className="w-3 h-3 rounded-full bg-blue-500" />
                                                        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-500">{data.full}</p>
                                                    </div>
                                                    <div className="flex items-baseline gap-2">
                                                        <span className="text-lg font-bold">{data.score}%</span>
                                                        <span className="text-[10px] font-bold opacity-50 uppercase tracking-widest">Mastery</span>
                                                    </div>
                                                </div>
                                            );
                                        }
                                        return null;
                                    }}
                                />
                            </RadarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-40">
                            <MousePointer2 className="w-12 h-12 text-slate-500 animate-pulse" />
                            <p className={`text-sm font-bold uppercase tracking-widest ${darkMode ? "text-slate-500" : "text-slate-800"}`}>No evaluation metrics found</p>
                        </div>
                    )}
                </div>

                {/* Info & Insights Panel */}
                <div className="lg:col-span-4 space-y-6">
                    <div className={`p-6 rounded-2xl border flex flex-col h-full shadow-lg transition-all ${darkMode ? "bg-slate-950/20 border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 rounded-lg bg-blue-500/10">
                                <Info className="w-4 h-4 text-blue-500" />
                            </div>
                            <h5 className={`text-[11px] font-bold uppercase tracking-widest ${darkMode ? "text-slate-400" : "text-slate-800"}`}>
                                calibration logic ({latest ? "Latest Attempt" : "Historical Average"})
                            </h5>
                        </div>

                        <div className="space-y-6">
                            <div className="space-y-2">
                                <p className={`text-[11px] font-bold uppercase tracking-widest ${darkMode ? "text-slate-100 opacity-60" : "text-slate-700 opacity-80"}`}>
                                    Targeted Metrics
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {combinedMetrics.map((m, idx) => (
                                        <span key={idx} className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all ${darkMode ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "bg-blue-50 text-blue-700 border border-blue-100"}`}>
                                            {m.subject}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <p className={`text-[11px] font-bold uppercase tracking-widest ${darkMode ? "text-slate-100 opacity-60" : "text-slate-700 opacity-80"}`}>
                                    Data Source Profile
                                </p>
                                <p className={`text-[12px] leading-relaxed font-medium ${darkMode ? "text-slate-100" : "text-slate-800"}`}>
                                    Extracted from {latest ? "performance in the latest attempt" : "average performance across all attempts"} in:
                                    <span className="flex gap-2 mt-2">
                                        {selectedSources.map(s => (
                                            <span key={s} className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-700"}`}>
                                                {s}
                                            </span>
                                        ))}
                                    </span>
                                </p>
                            </div>

                            <div className={`p-4 rounded-md border border-dashed ${darkMode ? "bg-black/20 border-slate-800" : "bg-white border-gray-400"}`}>
                                <p className={`text-[11px] leading-relaxed italic ${darkMode ? "text-slate-400" : "text-slate-600"}`}>
                                    "The proximity to the outer perimeter (100%) indicates stabilized mastery in that specific evaluation criterion."
                                </p>
                            </div>
                        </div>

                        <div className="mt-auto pt-6">
                            <div className={`p-2 rounded-md border flex items-center justify-between shadow-inner ${darkMode ? "bg-slate-900/40 border-gray-800" : "bg-white border-gray-300"}`}>
                                <div className="flex flex-col">
                                    <span className={`text-xs font-bold uppercase tracking-widest ${darkMode ? "opacity-40" : "opacity-80"}`}>Aggregate Mastery</span>
                                    <span className={`text-lg font-bold ${darkMode ? "text-slate-100" : "text-slate-900"}`}>
                                        {combinedMetrics.length > 0 ? Math.round(combinedMetrics.reduce((acc, m) => acc + m.score, 0) / combinedMetrics.length) : 0}%
                                    </span>
                                </div>
                                <div className="p-2 rounded-lg bg-emerald-500/10">
                                    <Activity className="w-5 h-5 text-emerald-500" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default UserRadarChart;
