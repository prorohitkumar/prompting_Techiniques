import { useLocation } from "react-router-dom";
import { useDarkMode } from "../context/DarkModeContext";
import {
  Globe2,
  Facebook,
  Linkedin,
  Instagram,
  BriefcaseBusiness
} from "lucide-react";
import logo from "/niit_logo.png";

const socialLinks = [
  { label: "Website", href: "https://www.niit.com/india/", Icon: Globe2 },
  { label: "Facebook", href: "https://www.facebook.com/NIITLimited/", Icon: Facebook },
  { label: "LinkedIn", href: "https://in.linkedin.com/company/niit-limited", Icon: Linkedin },
  { label: "Instagram", href: "https://www.instagram.com/niit_ltd/", Icon: Instagram },
  { label: "Naukri", href: "https://www.naukri.com/niit-overview-3700", Icon: BriefcaseBusiness },
];

export default function Footer() {
  const { darkMode } = useDarkMode();

  const location = useLocation();

  if (location.pathname === "/login") return null;
  const baseBackground = darkMode
    ? "bg-[#020617] text-gray-300 border-t border-white/10"
    : "bg-slate-100 text-slate-700 border-t border-slate-300";

  const muted = darkMode ? "text-gray-400" : "text-slate-500";

  return (
    <footer className={`relative overflow-hidden ${baseBackground}`}>

      {/* Ambient Gradient Layers */}
      <div className="absolute inset-0 pointer-events-none z-0">

        {/* top sweep */}
        <div
          className="absolute w-[200%] h-[320px] -top-1/2 -left-1/2 rotate-[20deg]
          bg-gradient-to-r from-[#1e3a8a]/40 via-transparent to-[#0891b2]/40
          blur-3xl opacity-60 dark:opacity-90"
        />

        {/* bottom sweep */}
        <div
          className="absolute w-[140%] h-[260px] -bottom-10 right-[-30%] rotate-[40deg]
          bg-gradient-to-r from-[#0891b2]/30 via-transparent to-[#1e3a8a]/30
          blur-2xl opacity-50 dark:opacity-80"
        />

        {/* radial glow */}
        <div
          className="absolute top-0 right-0 w-[600px] h-[400px]
          bg-[radial-gradient(circle,rgba(56,189,248,0.25),transparent_60%)]
          blur-3xl opacity-50"
        />

        {/* top boundary fade */}
        <div className="absolute top-0 left-0 w-full h-[120px] bg-gradient-to-b from-black/5 to-transparent dark:hidden" />

        {/* bottom fade */}
        <div className="absolute bottom-0 left-0 w-full h-[120px] bg-gradient-to-t from-black/10 to-transparent dark:from-white/10" />

      </div>

      <div className="relative z-10 mx-auto max-w-screen-2xl px-6 lg:px-12 py-12">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">

          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">

              <img
                src={logo}
                alt="NIIT"
                className="h-9 w-auto object-contain"
                draggable={false}
              />

              <div className="h-7 w-px bg-slate-300/60 dark:bg-white/20" />

              <span className="font-semibold text-lg tracking-wide">
                AI Readiness Index
              </span>

            </div>

            <p className={`${muted} text-sm leading-relaxed`}>
              From awareness to automation — a platform by NIIT to assess and grow AI communication skills.
            </p>
          </div>

          <div className="md:justify-self-end">

            <h3 className="font-semibold mb-4 tracking-wide">
              Connect with NIIT
            </h3>

            <div className="flex flex-wrap gap-3">

              {socialLinks.map(({ label, href, Icon }) => {

                let iconColor = "";

                switch (label) {
                  case "Website":
                    iconColor = "text-emerald-500";
                    break;
                  case "Facebook":
                    iconColor = "text-[#1877F2]";
                    break;
                  case "LinkedIn":
                    iconColor = "text-[#0A66C2]";
                    break;
                  case "Instagram":
                    iconColor = "text-[#E1306C]";
                    break;
                  case "Naukri":
                    iconColor = "text-[#0094E8]";
                    break;
                  default:
                    iconColor = darkMode ? "text-cyan-200" : "text-slate-600";
                }

                return (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className={`flex items-center gap-2 px-3 py-2 rounded-md border transition ${darkMode
                      ? "border-white/15 hover:bg-white/10"
                      : "border-slate-200 hover:bg-slate-100"
                      }`}
                  >
                    <Icon className={`h-4 w-4 ${iconColor}`} />
                    <span className="text-sm">{label}</span>
                  </a>
                );
              })}

            </div>
          </div>

        </div>

        <div
          className={`mt-10 pt-6 text-xs flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between border-t ${darkMode
            ? "border-white/10 text-gray-400"
            : "border-slate-200 text-slate-500"
            }`}
        >

          <span>
            © {new Date().getFullYear()} NIIT Limited. All rights reserved.
          </span>

          <span>
            AI Readiness Index Platform
          </span>

        </div>

      </div>
    </footer>
  );
}