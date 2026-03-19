import React, { useMemo, useState, useEffect } from "react";
import {
    RadarChart,
    Radar,
    BarChart,
    Bar,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    ResponsiveContainer,
} from "recharts";
import {
    Target,
    Activity,
    Info,
    Focus,
    Network,
    LayoutGrid,
    Filter
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiEndpoints } from "../../../../apiEndpoints";
import api from "../../../../services/api.js";

const McqDiagnosticView = ({ mcqResponses, darkMode }) => {
    const [activeDimension, setActiveDimension] = useState("All");
    const [metricDetails, setMetricDetails] = useState({});
    const [allMetrics, setAllMetrics] = useState([]);

    // Filter for only the latest attempt
    const latestMcqResponses = useMemo(() => {
        if (!mcqResponses || mcqResponses.length === 0) return [];
        // Since responses are typically sorted by createdAt desc, the first one's batchId is likely the latest
        const latestBatchId = mcqResponses[0].batchId;
        if (!latestBatchId) return mcqResponses; // Fallback if no batchId
        return mcqResponses.filter(r => r.batchId === latestBatchId);
    }, [mcqResponses]);

    useEffect(() => {
        const fetchMetricDetails = async () => {
            try {
                const res = await api.get(apiEndpoints.GET_DIAGNOSTIC_METRICS);
                if (res.data) {
                    setAllMetrics(res.data);
                    const mapping = {};
                    res.data.forEach(m => {
                        mapping[m.name] = m.description;
                    });
                    setMetricDetails(mapping);
                }
            } catch (err) {
                console.error("Error fetching diagnostic metrics:", err);
            }
        };
        fetchMetricDetails();
    }, []);

    const COLOR_MAP = {
        Maturity: { hex: "#10b981", label: "Maturity" },
        Proficiency: { hex: "#3b82f6", label: "Proficiency" },
        Fluency: { hex: "#f59e0b", label: "Fluency" },
        Literacy: { hex: "#ef4444", label: "Literacy" }
    };

    const getStatus = (score) => {
        if (score >= 80) return "Maturity";
        if (score >= 57) return "Proficiency";
        if (score >= 30) return "Fluency";
        return "Literacy";
    };

    const processData = (responses, metrics, metricDetailsMap) => {
        const dimMap = {};

        // Pre-fill dimMap with ALL available dimension metrics (to show zeros if untouched)
        if (metrics && metrics.length) {
            metrics.forEach(m => {
                const dim = m.dimensions || "Uncategorized";
                if (!dimMap[dim]) {
                    dimMap[dim] = { name: dim, sub: {} };
                }
                if (!dimMap[dim].sub[m.name]) {
                    dimMap[dim].sub[m.name] = {
                        name: m.name,
                        desc: m.description || metricDetailsMap[m.name] || "Standard evaluation.",
                        total: 0,
                        correct: 0,
                    };
                }
            });
        }

        const bloomsMap = {
            remember: { count: 0, correct: 0 },
            understand: { count: 0, correct: 0 },
            apply: { count: 0, correct: 0 },
            analyze: { count: 0, correct: 0 },
            evaluate: { count: 0, correct: 0 },
        };

        if (responses && responses.length) {
            responses.forEach((res) => {
                // Diagnostic Logic
                const diag = res.diagnosticMetric;
                if (diag && diag.dimensions && diag.name) {
                    if (!dimMap[diag.dimensions]) {
                        dimMap[diag.dimensions] = { name: diag.dimensions, sub: {} };
                    }
                    if (!dimMap[diag.dimensions].sub[diag.name]) {
                        dimMap[diag.dimensions].sub[diag.name] = {
                            name: diag.name,
                            desc: diag.description || metricDetailsMap[diag.name] || "Standard evaluation.",
                            total: 0,
                            correct: 0,
                        };
                    }
                    dimMap[diag.dimensions].sub[diag.name].total++;
                    if (res.pass === true || res.isCorrect === true) {
                        dimMap[diag.dimensions].sub[diag.name].correct++;
                    }
                }

                // Bloom's Logic
                if (res.bloomsLevel && bloomsMap[res.bloomsLevel.toLowerCase()]) {
                    const level = res.bloomsLevel.toLowerCase();
                    bloomsMap[level].count++;
                    if (res.pass === true || res.isCorrect === true) bloomsMap[level].correct++;
                }
            });
        }

        const diagnostic = Object.values(dimMap).map((d) => {
            const subDims = Object.values(d.sub).map((s) => {
                const score = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
                return {
                    ...s,
                    score,
                    status: getStatus(score),
                };
            });
            const total = subDims.reduce((a, b) => a + b.total, 0);
            const correct = subDims.reduce((a, b) => a + b.correct, 0);
            const avgScore = total > 0 ? Math.round((correct / total) * 100) : 0;
            return {
                name: d.name,
                subDimensions: subDims,
                avgScore,
                totalPoints: total,
                correctPoints: correct,
                status: getStatus(avgScore),
            };
        }).sort((a, b) => a.name.localeCompare(b.name));

        const blooms = Object.entries(bloomsMap)
            .filter(([_, data]) => data.count > 0)
            .map(([level, data]) => {
                const BLOOMS_LEVEL_COLORS = {
                    "remember": "#3b82f6",
                    "understand": "#10b981",
                    "apply": "#f59e0b",
                    "analyze": "#ef4444",
                    "evaluate": "#06b6d4"
                };
                return {
                    level: level.charAt(0).toUpperCase() + level.slice(1),
                    score: Math.round((data.correct / data.count) * 100),
                    count: data.count,
                    correct: data.correct,
                    color: BLOOMS_LEVEL_COLORS[level] || "#3b82f6"
                };
            });

        return { diagnostic, blooms };
    };

    const { diagnostic: diagnosticData, blooms: bloomsData } = useMemo(() => processData(latestMcqResponses, allMetrics, metricDetails), [latestMcqResponses, allMetrics, metricDetails]);

    const radarData = useMemo(() => diagnosticData
        .filter((d) => d.totalPoints > 0)
        .map((d) => ({
            subject: d.name.length > 30 ? d.name.substring(0, 30) + ".." : d.name,
            score: d.avgScore,
            full: d.name,
            correct: d.correctPoints,
            total: d.totalPoints
        })), [diagnosticData]);

    const numDimensions = diagnosticData.length;
    const numSubDims = diagnosticData.reduce((acc, d) => acc + d.subDimensions.length, 0);

    const activeDiagnosticData = diagnosticData;
    const filteredMetrics = useMemo(() => activeDimension === "All" ? activeDiagnosticData : activeDiagnosticData.filter(d => d.name === activeDimension), [activeDimension, activeDiagnosticData]);

    if (!diagnosticData.length) return null;

    return (
        <div className="w-full space-y-8 animate-in fade-in duration-700">
            <div className={`flex flex-col md:flex-row md:items-center justify-between gap-6 border-b ${darkMode ? "border-slate-800" : "border-slate-200"}`}>
                <div className="flex items-center gap-4 flex-1">
                    <div className={`p-2.5 rounded-xl ${darkMode ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-600 shadow-sm"}`}>
                        <Activity className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                        <h2 className={`text-xl font-bold uppercase tracking-tight ${darkMode ? "text-white" : "text-slate-900"}`}>
                            AI Baselining and{" "}<span className="text-blue-600">Knowledge Check </span>
                        </h2>
                        <p className={`text-[10px] font-bold uppercase opacity-80 ${darkMode ? "text-slate-400" : "text-slate-800"}`}>
                            Dimension-based proficiency analysis
                        </p>
                    </div>
                    <div className={"h-[1px] flex-1 hidden md:block bg-slate-500"}></div>
                </div>

                {/* Top Right Mini Indicators */}
                <div className="flex items-center gap-2">
                    <div className={`px-4 py-2 rounded-xl border flex items-center gap-3 transition-all hover:bg-blue-500/5 cursor-default ${darkMode ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-200 shadow-md"}`}>
                        <LayoutGrid className="w-4 h-4 text-emerald-500" />
                        <div className="flex flex-col leading-none">
                            <span className={`text-base font-bold ${darkMode ? "text-emerald-400" : "text-emerald-600"}`}>{numDimensions}</span>
                            <span className="text-[9px] font-bold uppercase opacity-70 tracking-widest">Dims</span>
                        </div>
                    </div>
                    <div className={`px-4 py-2 rounded-xl border flex items-center gap-3 transition-all hover:bg-blue-500/5 cursor-default ${darkMode ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-200 shadow-md"}`}>
                        <Network className="w-4 h-4 text-blue-500" />
                        <div className="flex flex-col leading-none">
                            <span className={`text-base font-bold ${darkMode ? "text-blue-400" : "text-blue-600"}`}>{numSubDims}</span>
                            <span className="text-[9px] font-bold uppercase opacity-70 tracking-widest">Sub-Dims</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Radar Chart */}
                <div className={`p-5 rounded-2xl border relative overflow-hidden flex flex-col shadow-xl transition-all ${darkMode ? "bg-black/40 border-slate-800" : "bg-white border-slate-200"}`}>
                    <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-blue-500/0 via-blue-500 to-blue-500/0 opacity-70" />
                    <div className="flex items-center justify-between mb-4 mt-1">
                        <div className="space-y-0.5">
                            <h4 className={`text-sm font-bold uppercase ${darkMode ? "text-slate-100" : "text-slate-800"}`}>Growth Profile</h4>
                            <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Dimension Map</p>
                        </div>
                        <Activity className="w-5 h-5 text-blue-500 opacity-60" />
                    </div>

                    <div className="h-[340px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={50}>
                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                <PolarGrid stroke={darkMode ? "#334155" : "#c2c2c2ff"} />
                                <PolarAngleAxis
                                    dataKey="subject"
                                    tick={{ fill: darkMode ? "#94a3b8" : "#1e293b", fontSize: 10, fontWeight: 700 }}
                                />
                                <PolarRadiusAxis
                                    angle={30}
                                    domain={[0, 100]}
                                    tick={false}
                                    axisLine={false}
                                />
                                <Radar
                                    name="Proficiency"
                                    dataKey="score"
                                    stroke="#3b82f6"
                                    fill="#3b82f6"
                                    fillOpacity={0.15}
                                    strokeWidth={2}
                                    dot={{ r: 3, fill: "#3b82f6", strokeWidth: 2, stroke: darkMode ? "#000" : "#fff" }}
                                    activeDot={{ r: 5, strokeWidth: 0 }}
                                />
                                <Tooltip
                                    cursor={{ stroke: '#3b82f6', strokeWidth: 1 }}
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            const data = payload[0].payload;
                                            const status = getStatus(data.score);
                                            return (
                                                <div className={`px-4 py-3 rounded-lg border shadow-2xl backdrop-blur-md ${darkMode ? 'bg-black border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <div className="w-3 h-3 rounded-full bg-blue-500" />
                                                        <p className="text-[11px] font-bold uppercase text-blue-500">{data.full}</p>
                                                    </div>
                                                    <div className="flex items-baseline justify-between gap-4">
                                                        <span className="text-lg font-bold">{data.score}%</span>
                                                        <p className="text-[10px] font-bold opacity-60 uppercase">{data.correct}/{data.total} Correct</p>
                                                    </div>
                                                </div>
                                            );
                                        }
                                        return null;
                                    }}
                                />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Bar Chart - Cognitive Bloom's */}
                <div className={`p-5 rounded-2xl border relative overflow-hidden flex flex-col shadow-xl transition-all ${darkMode ? "bg-black/40 border-slate-800" : "bg-white border-slate-200"}`}>
                    <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-blue-500/0 via-blue-500 to-blue-500/0 opacity-70" />
                    <div className="flex items-center justify-between mb-4 mt-1">
                        <div className="space-y-0.5">
                            <h4 className={`text-sm font-bold uppercase ${darkMode ? "text-slate-100" : "text-slate-800"}`}>Cognitive Overview</h4>
                            <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Bloom's Taxonomy</p>
                        </div>
                        <Target className="w-5 h-5 text-blue-500 opacity-60" />
                    </div>

                    <div className="h-[340px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={50}>
                            <BarChart
                                data={bloomsData}
                                margin={{ top: 10, right: 10, left: -25, bottom: 40 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={darkMode ? "#1e293b" : "#cbd5e1"} />
                                <XAxis
                                    dataKey="level"
                                    tick={{ fill: darkMode ? "#94a3b8" : "#1e293b", fontSize: 10, fontWeight: 700 }}
                                    interval={0}
                                    stroke={darkMode ? "#334155" : "#94a3b8"}
                                />
                                <YAxis
                                    domain={[0, 100]}
                                    tick={{ fill: darkMode ? "#94a3b8" : "#1e293b", fontSize: 10, fontWeight: 700 }}
                                    stroke={darkMode ? "#334155" : "#94a3b8"}
                                />
                                <Tooltip
                                    cursor={{ fill: darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)' }}
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            const data = payload[0].payload;
                                            return (
                                                <div className={`px-4 py-3 rounded-lg border shadow-2xl backdrop-blur-md ${darkMode ? 'bg-black border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: data.color || '#3b82f6' }} />
                                                        <p className="text-[11px] font-bold uppercase text-blue-600">{data.level}</p>
                                                    </div>
                                                    <div className="flex items-baseline justify-between gap-4">
                                                        <span className="text-lg font-bold">{data.score}%</span>
                                                        <p className="text-[10px] font-bold opacity-60 uppercase">{data.correct}/{data.count} Correct</p>
                                                    </div>
                                                </div>
                                            );
                                        }
                                        return null;
                                    }}
                                />
                                <Bar dataKey="score" radius={[4, 4, 0, 0]} barSize={28}>
                                    {bloomsData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color || "#3b82f6"} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* 3. Filter Navigation */}
            <div className={`p-1 rounded-lg border flex flex-wrap items-center gap-1 ${darkMode ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-200 shadow-sm"}`}>
                <div className="flex items-center gap-2 px-4 py-1 border-r border-slate-500/10 mr-1">
                    <Filter className="w-3 h-3 text-blue-500 opacity-60" />
                    <span className="text-xs font-bold uppercase opacity-60">Filters:</span>
                </div>
                <button
                    onClick={() => setActiveDimension("All")}
                    className={`px-4 py-2 rounded-md text-xs font-bold uppercase transition-all cursor-pointer ${activeDimension === "All"
                        ? "bg-blue-600 text-white shadow-lg"
                        : darkMode ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-800 hover:text-slate-900 hover:bg-slate-50"}`}
                >
                    Overall View
                </button>
                {activeDiagnosticData.map((dim, i) => (
                    <button
                        key={i}
                        onClick={() => setActiveDimension(dim.name)}
                        className={`px-4 py-2 rounded-md text-xs font-bold uppercase transition-all cursor-pointer ${activeDimension === dim.name
                            ? "bg-blue-600 text-white shadow-lg"
                            : darkMode ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-800 hover:text-slate-900 hover:bg-slate-50"}`}
                    >
                        {dim.name}
                    </button>
                ))}
            </div>

            {/* 4. Performance Matrix */}
            <div className={`p-6 rounded-2xl border transition-all ${darkMode ? "bg-slate-950/20 border-slate-900" : "bg-white border-slate-200 shadow-xl"}`}>
                <div className="flex items-center justify-between mb-8 pb-3 border-b border-slate-500/10">
                    <div className="flex items-center gap-3">
                        <Focus className="w-5 h-5 text-blue-500 opacity-60" />
                        <h4 className={`text-xs font-bold uppercase ${darkMode ? "text-slate-400" : "text-slate-800"}`}>
                            Metric Performance Matrix
                        </h4>
                    </div>
                </div>

                <div className="space-y-10">
                    <AnimatePresence mode="popLayout">
                        {filteredMetrics.map((dim) => (
                            <motion.div
                                key={dim.name}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-4"
                            >
                                {/* Dimension Header */}
                                <div className="flex items-center justify-between pb-1 border-b border-slate-500/5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-1 h-3.5 rounded-full" style={{ backgroundColor: (COLOR_MAP[dim.status] || COLOR_MAP.Literacy).hex }} />
                                        <h5 className={`text-[12px] font-bold uppercase ${darkMode ? "text-blue-400" : "text-slate-800"}`}>
                                            {dim.name}
                                        </h5>
                                    </div>

                                </div>

                                {/* Sub-Dimensions Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4 pl-1">
                                    {dim.subDimensions.filter(sd => sd.total > 0).map((sd, sidx) => (
                                        <div key={sidx} className={`group p-3 rounded-xl transition-all duration-300 border border-transparent hover:border-blue-500/10 ${darkMode ? 'hover:bg-blue-500/[0.03]' : 'hover:bg-blue-50/50'}`}>
                                            <div className="flex items-center justify-between mb-2">
                                                {/* Label with Hover Description */}
                                                <div className="relative group/tooltip">
                                                    <span className={`text-[12px] font-bold tracking-tight transition-colors cursor-help ${darkMode ? "text-slate-300 group-hover:text-blue-400" : "text-slate-800 group-hover:text-blue-600"}`}>
                                                        {sd.name}
                                                    </span>
                                                    {/* Description Tooltip */}
                                                    <div className="absolute left-0 bottom-full mb-3 hidden group-hover/tooltip:block z-50 w-72 pointer-events-none animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-200">
                                                        <div className={`p-4 rounded-xl border shadow-2xl backdrop-blur-xl ${darkMode ? "bg-black/90 border-slate-700 text-slate-100" : "bg-white/95 border-slate-300 text-slate-800"}`}>
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <div className="p-1.5 rounded-lg bg-blue-500/10">
                                                                    <Info className="w-4 h-4 text-blue-500" />
                                                                </div>
                                                                <span className="text-[11px] font-bold uppercase tracking-widest">{sd.name}</span>
                                                            </div>
                                                            <p className="text-[11px] leading-relaxed opacity-80 font-medium">
                                                                {metricDetails[sd.name] || sd.desc || sd.description}
                                                            </p>
                                                            <div className="mt-4 pt-4 border-t border-slate-500/10 flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
                                                                <span className="opacity-40 italic">Global Benchmark</span>
                                                                <span style={{ color: (COLOR_MAP[sd.status] || COLOR_MAP.Literacy).hex }}>{(COLOR_MAP[sd.status] || COLOR_MAP.Literacy).label}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${darkMode ? 'bg-slate-900 text-slate-200' : 'bg-slate-100 text-slate-900 border border-slate-200'}`}>
                                                        {sd.score}%
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Progress Bar */}
                                            <div className="h-1.5 w-full rounded-full relative overflow-hidden">
                                                <div className={`w-full h-full rounded-full absolute inset-0 ${darkMode ? "bg-slate-800" : "bg-slate-100 shadow-inner"}`} />
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${sd.score}%` }}
                                                    transition={{ duration: 1.2, ease: "easeOut", delay: sidx * 0.05 }}
                                                    className="h-full rounded-full relative z-10"
                                                    style={{
                                                        backgroundColor: (COLOR_MAP[sd.status] || COLOR_MAP.Literacy).hex,
                                                        boxShadow: `0 0 10px ${(COLOR_MAP[sd.status] || COLOR_MAP.Literacy).hex}40`
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default McqDiagnosticView;
