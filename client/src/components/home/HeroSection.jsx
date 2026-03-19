import { useEffect, useMemo, useState } from "react";
import { useDarkMode } from "../../context/DarkModeContext";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Play,
  BrainCircuit,
  Gauge,
  Cpu,
  ShieldCheck,
  Zap,
  Sparkles,
} from "lucide-react";

const OrbitItem = ({ delay, children, className }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay, duration: 0.5 }}
    className={`absolute ${className}`}
  >
    <motion.div
      animate={{
        y: [0, -12, 0],
        rotate: [0, 8, -8, 0]
      }}
      transition={{
        duration: 5,
        repeat: Infinity,
        ease: "easeInOut",
        delay
      }}
      className="relative z-10"
    >
      {children}
    </motion.div>
  </motion.div>
);

const HeroSection = ({ onAssessment, onGame }) => {
  const { darkMode } = useDarkMode();

  const base = "/ptc/";

  const bgSlides = useMemo(() => {
    const all = [
      `${base}carousel/1.jpg`,
      `${base}carousel/2.jpg`,
      `${base}carousel/3.jpg`,
      `${base}carousel/4.jpg`,
      `${base}carousel/5.jpg`,
    ];
    return darkMode ? all : [`${base}carousel/4.jpg`];
  }, [base, darkMode]);

  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setBgIndex((i) => (i + 1) % bgSlides.length);
    }, 6000);

    return () => clearInterval(t);
  }, [bgSlides.length]);

  useEffect(() => {
    if (bgIndex >= bgSlides.length) {
      setBgIndex(0);
    }
  }, [bgSlides.length, bgIndex]);

  const features = [
    { icon: BrainCircuit, label: "AI Skill Intelligence" },
    { icon: Gauge, label: "Capability Benchmarking" },
    { icon: Cpu, label: "Technology Literacy" },
    { icon: ShieldCheck, label: "Future Readiness" }
  ];

  return (
    <section className="relative w-full min-h-[calc(100vh-3.5rem)] overflow-hidden">

      {/* Background slideshow */}
      <div className="absolute inset-0">
        {bgSlides.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            draggable={false}
            loading={i === 0 ? "eager" : "lazy"}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000
            ${i === bgIndex
                ? darkMode
                  ? "opacity-100 scale-100"
                  : "opacity-80 scale-100"
                : "opacity-0 scale-100"}`}
          />
        ))}

        <div className={`absolute inset-0 ${darkMode
          ? "bg-gradient-to-r from-black via-black/60 to-black"
          : "bg-gradient-to-r from-slate-50 via-slate-50/40  via-black to-slate-50"
          }`} />
      </div>

      {/* CENTERED CONTENT */}
      <div className="relative z-10 min-h-[calc(100vh-3.5rem)] flex items-center justify-center">

        <div className="w-full max-w-7xl mx-auto px-6 md:px-12 grid lg:grid-cols-2 gap-14 items-center">

          {/* LEFT CONTENT */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className={`text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight ${darkMode ? "text-white" : "text-slate-900"
              }`}>

              <span className="block">
                Know Your
              </span>

              <span className={`block bg-gradient-to-r bg-clip-text text-transparent py-1 ${darkMode
                ? "from-yellow-400 via-yellow-500 to-amber-600"
                : "from-yellow-500 via-amber-600 to-orange-700"
                }`}>
                AI Readiness Index
              </span>

            </h1>

            <p className={`mt-6 text-lg md:text-xl max-w-xl leading-relaxed ${darkMode ? "text-gray-300" : "text-slate-600"
              }`}>
              Measure how prepared you are for the AI era.
              Identify capability gaps, benchmark readiness,
              and enable data-driven talent transformation.
            </p>

            {/* CTA buttons */}
            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <button
                onClick={onAssessment}
                className={`cursor-pointer group inline-flex items-center bg-yellow-500 border-yellow-300 hover:bg-yellow-600/90 text-black justify-center gap-3 px-8 py-4 backdrop-blur-md border`}
              >
                <ArrowRight size={18} />
                Start Assessment
              </button>
            </div>

            {/* Feature icons */}
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 pb-10 gap-6 md:gap-20 max-w-2xl">

              {features.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className={`flex items-center gap-4 ${darkMode ? "text-gray-300" : "text-slate-600"
                    }`}
                >

                  <div className={`flex items-center justify-center w-10 h-10 border flex-shrink-0 ${darkMode
                    ? "border-white/20 bg-white/5"
                    : "border-slate-200 bg-slate-50 shadow-sm"
                    }`}>
                    <Icon size={18} />
                  </div>

                  <span className="text-sm font-medium leading-snug">
                    {label}
                  </span>

                </div>
              ))}

            </div>

          </motion.div>

          {/* RIGHT SIDE VISUAL */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            className="hidden lg:flex items-center justify-center"
          >
            <div className="relative w-[480px] h-[480px] flex items-center justify-center">

              {/* Rotating outer ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
                className={`absolute inset-0 border-2 border-dashed rounded-full ${darkMode ? 'border-slate-500' : 'border-slate-400'
                  }`}
              />

              {/* Rotating inner ring */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                className={`absolute inset-16 border border-dotted rounded-full ${darkMode ? 'border-gray-400' : 'border-slate-700'
                  }`}
              />

              {/* Central Glow background */}
              <div className={`absolute inset-20 blur-[100px] rounded-full transition-colors duration-700 ${darkMode ? 'bg-yellow-500/20' : 'bg-yellow-400/10'
                }`} />

              {/* Orbiting elements */}
              <OrbitItem delay={0.2} className="top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className={`p-3.5 rounded-2xl border flex items-center justify-center transition-all ${darkMode
                  ? 'bg-black/40 border-gray-600 backdrop-blur-xl shadow-xl'
                  : 'bg-white border-slate-200 shadow-md ring-1 ring-slate-100'
                  }`}>
                  <Cpu size={24} className="text-yellow-500" />
                </div>
              </OrbitItem>

              <OrbitItem delay={0.4} className="top-[34.5%] left-[97.5%] -translate-x-1/2 -translate-y-1/2">
                <div className={`p-3.5 rounded-2xl border flex items-center justify-center transition-all ${darkMode
                  ? 'bg-black/40 border-gray-600 backdrop-blur-xl shadow-xl'
                  : 'bg-white border-slate-200 shadow-md ring-1 ring-slate-100'
                  }`}>
                  <Zap size={24} className="text-orange-500" />
                </div>
              </OrbitItem>

              <OrbitItem delay={0.6} className="top-[90.5%] left-[79.4%] -translate-x-1/2 -translate-y-1/2">
                <div className={`p-3.5 rounded-2xl border flex items-center justify-center transition-all ${darkMode
                  ? 'bg-black/40 border-gray-600 backdrop-blur-xl shadow-xl'
                  : 'bg-white border-slate-200 shadow-md ring-1 ring-slate-100'
                  }`}>
                  <Sparkles size={24} className="text-fuchsia-500" />
                </div>
              </OrbitItem>

              <OrbitItem delay={0.8} className="top-[90.5%] left-[20.6%] -translate-x-1/2 -translate-y-1/2">
                <div className={`p-3.5 rounded-2xl border flex items-center justify-center transition-all ${darkMode
                  ? 'bg-black/40 border-gray-600 backdrop-blur-xl shadow-xl'
                  : 'bg-white border-slate-200 shadow-md ring-1 ring-slate-100'
                  }`}>
                  <ShieldCheck size={24} className="text-emerald-500" />
                </div>
              </OrbitItem>

              <OrbitItem delay={1.0} className="top-[34.5%] left-[2.5%] -translate-x-1/2 -translate-y-1/2">
                <div className={`p-3.5 rounded-2xl border flex items-center justify-center transition-all ${darkMode
                  ? 'bg-black/40 border-gray-600 backdrop-blur-xl shadow-xl'
                  : 'bg-white border-slate-200 shadow-md ring-1 ring-slate-100'
                  }`}>
                  <Gauge size={24} className="text-blue-500" />
                </div>
              </OrbitItem>

              {/* Central Brain with Pulse */}
              <motion.div
                animate={{
                  scale: [1, 1.05, 1],
                  opacity: [0.9, 1, 0.9]
                }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="relative z-0"
              >
                <BrainCircuit
                  size={180}
                  className={`${darkMode ? "text-yellow-400" : "text-yellow-500"}`}
                />
              </motion.div>
            </div>
          </motion.div>

        </div>

      </div>
    </section>
  );
};

export default HeroSection;