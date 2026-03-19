import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Moon,
  Sun,
  Compass,
  LayoutDashboard,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { useDarkMode } from "../context/DarkModeContext";
import { themeColors } from "../constant/themeColors";
import logo from "/niit_logo.png";

export default function Navbar() {
  const location = useLocation();
  const { darkMode, setDarkMode } = useDarkMode();
  const navigate = useNavigate();
  const isLogin = location.pathname === "/login";

  const [_profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  const handleToggleDarkMode = () => {
    setDarkMode((prev) => {
      localStorage.setItem("darkMode", !prev);
      return !prev;
    });
    setProfileOpen(false);
  };

  useEffect(() => {
    if (isLogin) return;

    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, [isLogin]);

  const handleNavClick = (path) => {
    navigate(path);
    setProfileOpen(false);
    setMobileMenuOpen(false);
  };

  const handleAssessmentJourneyClick = () => {
    if (location.pathname === "/") {
      const journeySection = document.getElementById("assessment-journey");

      if (journeySection) {
        journeySection.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    } else {
      navigate("/", { state: { scrollToJourney: true } });
    }

    setProfileOpen(false);
    setMobileMenuOpen(false);
  };

  const headerBg =
    themeColors.navbar.headerBg[darkMode ? "dark" : "light"];

  const modeToggleIcon = darkMode ? (
    <Sun className="w-4 h-4" />
  ) : (
    <Moon className="w-4 h-4" />
  );

  const modeToggleText = darkMode ? "Light Mode" : "Dark Mode";

  const mobileText =
    themeColors.navbar.mobileText[darkMode ? "dark" : "light"];

  const mobileHover = darkMode
    ? "hover:bg-white/10"
    : "hover:bg-black/10";

  const mobileMenuTextSize = "text-[1.05rem]";

  const mobileSolidBg = darkMode ? "bg-black" : "bg-white";

  const mobileBg = darkMode
    ? "bg-[linear-gradient(135deg,_#181818f2,_#0f0f1a55,_#0f0f1a)]"
    : "bg-[linear-gradient(135deg,_#fff,_#f5f5f5,_#e5e5e5)]";

  if (isLogin) return null;

  const navBtn = darkMode
    ? "border border-white/10 bg-white/5 text-gray-200 hover:bg-white/10"
    : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-100";

  return (
    <>
      <header
        className={`fixed top-0 left-0 w-full flex justify-between items-center shadow-md px-5 sm:px-8 py-2 border-b z-50 backdrop-blur-md ${headerBg}`}
      >
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleNavClick("/")}>
          <img src={logo} alt="AI Readiness Index" className="w-18 object-contain" />
          <div className="hidden sm:block">
            <h1 className="text-xl md:text-xl py-1 font-bold bg-gradient-to-r from-yellow-400 via-yellow-500 to-amber-600 bg-clip-text text-transparent">
              AI Readiness Index
            </h1>
            <span className="text-[0.7rem] text-slate-400 -mt-1 italic hidden sm:block">
              Build and scale your AI capability
            </span>
          </div>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-2">
          <button
            onClick={handleAssessmentJourneyClick}
            className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-md text-sm font-medium ${navBtn} transition-colors`}
          >
            <Compass size={16} />
            <span className="hidden lg:inline">Journey</span>
          </button>

          <button
            onClick={() => handleNavClick("/dashboard")}
            className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-md text-sm font-medium ${navBtn} transition-colors`}
          >
            <LayoutDashboard size={16} />
            <span className="hidden lg:inline">Dashboard</span>
          </button>

          <span
            className={`w-px h-5 mx-1 ${darkMode ? "bg-white/40" : "bg-gray-400"
              }`}
          />

          <button
            onClick={handleToggleDarkMode}
            className={`flex items-center justify-center w-9 h-9 cursor-pointer rounded-md ${navBtn} transition-colors`}
            title={modeToggleText}
          >
            {modeToggleIcon}
          </button>

          {(location.pathname === "/" || location.pathname === "/dashboard") && (
            <button
              onClick={() => handleNavClick("/logout")}
              className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-md text-sm font-medium border ${darkMode
                ? "border-red-400/30 bg-red-400/10 text-red-300 hover:bg-red-400/20"
                : "border-red-500/20 bg-red-500/10 text-red-600 hover:bg-red-500/20"
                } transition-colors`}
            >
              <LogOut size={16} />
              <span className="hidden lg:inline">Logout</span>
            </button>
          )}
        </div>

        {/* Mobile Hamburger */}
        <div className="lg:hidden">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className={`p-2 rounded-md ${navBtn} transition-colors`}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Menu */}
        <div
          className={`fixed inset-0 z-40 h-screen transition-opacity ${mobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
            }`}
        >
          <div
            role="presentation"
            onClick={() => setMobileMenuOpen(false)}
            className={`absolute inset-0 ${mobileSolidBg}`}
          />

          <div
            role="dialog"
            className={`relative flex flex-col h-full w-full max-w-sm ml-auto ${mobileBg} shadow-xl transition-transform ${mobileMenuOpen ? "translate-x-0" : "translate-x-full"
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Menu
              </span>

              <button
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-md ${mobileHover} ${mobileText}`}
                aria-label="Close menu"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <nav className="flex flex-col gap-1 p-4 w-full">
              <button
                onClick={handleAssessmentJourneyClick}
                className={`flex items-center gap-3 py-3 px-4 rounded-md font-medium ${mobileMenuTextSize} ${mobileText} ${mobileHover} transition-colors`}
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-md bg-white/10 dark:bg-white/5">
                  <Compass size={18} />
                </span>
                Journey
              </button>

              <button
                onClick={() => handleNavClick("/dashboard")}
                className={`flex items-center gap-3 py-3 px-4 rounded-md font-medium ${mobileMenuTextSize} ${mobileText} ${mobileHover} transition-colors`}
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-md bg-white/10 dark:bg-white/5">
                  <LayoutDashboard size={18} />
                </span>
                Dashboard
              </button>

              <button
                onClick={handleToggleDarkMode}
                className={`flex items-center gap-3 py-3 px-4 rounded-md font-medium ${mobileMenuTextSize} ${mobileText} ${mobileHover} transition-colors`}
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-md bg-white/10 dark:bg-white/5">
                  {modeToggleIcon}
                </span>
                {modeToggleText}
              </button>

              {(location.pathname === "/" || location.pathname === "/dashboard") && (
                <button
                  onClick={() => handleNavClick("/logout")}
                  className={`flex items-center gap-3 py-3 px-4 rounded-md font-medium ${mobileMenuTextSize} ${mobileText} ${mobileHover} transition-colors`}
                >
                  <span className="flex items-center justify-center w-9 h-9 rounded-md bg-red-500/10">
                    <LogOut size={18} className="text-red-500" />
                  </span>

                  <span className="text-red-500 dark:text-red-400">
                    Logout
                  </span>
                </button>
              )}
            </nav>
          </div>
        </div>
      </header>

      <div className="h-[64px]" />
    </>
  );
}
