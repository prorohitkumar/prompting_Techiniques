import { useEffect, useState, useRef } from "react";
import { apiEndpoints } from "../../apiEndpoints.js";
import api from "../../services/api.js";
import Assessment from "../../components/game/Assessment.jsx";
import AppNotification from "../../components/ui/AppNotification.jsx";
import { useDarkMode } from "../../context/DarkModeContext.jsx";
import { Loader2, Sparkles, ClipboardList, ArrowRight, Map } from "lucide-react";
import GameMap from "../../components/game/GameMap.jsx";
import LLM_ResultSection from "../../components/LLM_ResultSection.jsx";

function Game({ userObj }) {
  const { darkMode } = useDarkMode();
  const [levels, setLevels] = useState([]);
  const [currentLevelIndex, setCurrentLevelIndex] = useState(null);
  const [currentLevelData, setCurrentLevelData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLevels, setLoadingLevels] = useState(true);
  const [notification, setNotification] = useState(null);
  const [hasSetInitialLevel, setHasSetInitialLevel] = useState(false);
  const [levelAttempts, setLevelAttempts] = useState({});
  const [imageSrc, setImageSrc] = useState(null);
  const [userProgress, setUserProgress] = useState({
    completedLevels: [],
  });
  const [simulationState, setSimulationState] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(null);
  const [animatingMovement, setAnimatingMovement] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [showAssessmentResult, setShowAssessmentResult] = useState(false);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [isEnteringLevel, setIsEnteringLevel] = useState(false);
  const mapRef = useRef(null);
  const headerRef = useRef(null);

  const [games, setGames] = useState([]);
  const [selectedGameId, setSelectedGameId] = useState(null);
  const [introLevel, setIntroLevel] = useState(null);
  const [loadingGames, setLoadingGames] = useState(true);
  const [isLoadingImage, setIsLoadingImage] = useState(false);

  const fetchUserProgress = async () => {
    try {
      if (!userObj?._id) return;
      const res = await api.get(apiEndpoints.USER_DETAILS(userObj._id), {
        params: { progress: true },
      });
      const progress = res.data?.user?.progress || {};
      setUserProgress({
        ...progress,
        completedLevels: progress.completedLevels || []
      });
    } catch (err) {
      console.error("Error fetching progress:", err);
    } finally {
      setProgressLoaded(true);
    }
  };

  useEffect(() => {
    const loadImage = async () => {
      // Use introLevel image if we are in intro state
      const targetData = simulationState === 'intro' ? introLevel : currentLevelData;

      if (!targetData?.image) {
        setImageSrc(null);
        setIsLoadingImage(false);
        return;
      }

      if (!imageSrc) setIsLoadingImage(true);

      const img = targetData.image;

      // Already base64
      if (typeof img === 'string' && img.startsWith("data:")) {
        setImageSrc(img);
        setIsLoadingImage(false);
        return;
      }

      // Otherwise fetch and reconstruct
      try {
        const res = await api.get(apiEndpoints.GET_LEVEL_IMAGE(img));
        const { mimeType, data } = res.data;
        setImageSrc(`data:${mimeType};base64,${data}`);
      } catch (err) {
        console.error("Failed to load level image", err);
        setImageSrc(null);
      } finally {
        setIsLoadingImage(false);
      }
    };

    loadImage();
  }, [currentLevelData, introLevel, simulationState]);

  useEffect(() => {
    if (userObj && userObj._id) {
      fetchUserProgress();
    }
  }, [userObj?._id]);

  // Fetch Games (Folders)
  useEffect(() => {
    const fetchGames = async () => {
      try {
        setLoadingGames(true);
        const res = await api.get(apiEndpoints.FOLDERS, {
          params: {
            active: true,
            area: 'level',
            companyId: userObj.company_id,
            departmentId: userObj.department_id,
          },
        });
        if (Array.isArray(res.data)) {
          setGames(res.data);
          if (res.data.length === 1) {
            setSelectedGameId(res.data[0]._id);
          }
        }
      } catch (error) {
        console.error("Failed to fetch games:", error);
      } finally {
        setLoadingGames(false);
      }
    };
    fetchGames();
  }, [userObj]);

  useEffect(() => {
    const fetchLevels = async () => {
      if (!selectedGameId) return;
      try {
        setLoadingLevels(true);
        // Reset game-specific state to avoid contamination when switching games
        setIntroLevel(null);
        setLevels([]);
        setHasSetInitialLevel(false);
        setSimulationState(null);
        setCurrentLevelIndex(null);
        setCurrentLevelData(null);
        setImageSrc(null);

        const res = await api.get(apiEndpoints.GET_ALL_LEVELS, {
          params: {
            active: true,
            folder: selectedGameId // Filter by selected game
          },
        });
        if (Array.isArray(res.data)) {
          // Identify level 0 (intro)
          const intro = res.data.find(l => l.levelNum === 0);
          const others = res.data.filter(l => l.levelNum !== 0).sort((a, b) => a.levelNum - b.levelNum);

          if (intro) {
            // No need for a second API call, we already have all fields in 'intro'
            setIntroLevel(intro);
          }
          setLevels(others);
        }
      } catch (error) {
        console.error("Failed to fetch levels:", error);
      } finally {
        setLoadingLevels(false);
      }
    };
    fetchLevels();
  }, [selectedGameId]);

  useEffect(() => {
    // Wait until BOTH levels and progress have loaded from the API
    if (selectedGameId && !loadingLevels && progressLoaded) {
      if (hasSetInitialLevel) return;

      // Only keep completed IDs that still exist in the level list
      const validLevelIds = new Set(levels.map(l => l._id));
      const completedValid = new Set(
        (userProgress.completedLevels || []).filter(id => validLevelIds.has(id))
      );

      // Pick the first level that is NOT completed; if all completed, stay at the last
      const firstUncompletedIndex = levels.findIndex(l => !completedValid.has(l._id));
      const nextIndex = firstUncompletedIndex === -1 ? (levels.length > 0 ? levels.length - 1 : 0) : firstUncompletedIndex;

      setCurrentLevelIndex(nextIndex);
      setHasSetInitialLevel(true);

      // Ensure we stay in loading state while the intro/level image is fetched
      const targetLevel = completedValid.size > 0 ? levels[nextIndex] : introLevel;
      if (targetLevel?.image) {
        setIsLoadingImage(true);
      }

      // If the user already has progress (completed at least 1 level),
      // skip the intro landing page and jump straight to the map.
      if (completedValid.size > 0) {
        setSimulationState('playing');
        setPreviewIndex(nextIndex);
        setShowMap(true);
      } else {
        // Brand new user — show the intro landing page
        setSimulationState('intro');
      }
    }
  }, [levels, userProgress, hasSetInitialLevel, progressLoaded, loadingLevels, selectedGameId, introLevel]);

  useEffect(() => {
    const updateLevelData = async () => {
      if (!Array.isArray(levels) || levels.length === 0) return;
      if (currentLevelIndex === null || currentLevelIndex < 0 || currentLevelIndex >= levels.length)
        return;

      const levelObj = levels[currentLevelIndex];
      // Instead of re-fetching, we use the pre-loaded data to avoid jitter
      if (levelObj) {
        setIsLoading(true);
        setCurrentLevelData(levelObj);
        setIsLoading(false);
      }
    };

    updateLevelData();
  }, [levels, currentLevelIndex]);

  // Only count completion for levels that actually exist
  const validLevelIdsSet = new Set(levels.map(l => l._id));
  const completedValidSet = new Set(
    (userProgress.completedLevels || []).filter(id => validLevelIdsSet.has(id))
  );

  const total = levels.length;
  const completedCount = levels.filter(l => completedValidSet.has(l._id)).length;
  const progressPercent = total > 0 ? Math.round((completedCount / total) * 100) : 0;
  const completedIds = Array.from(completedValidSet);

  // Next level is available if the current one is completed and there *is* a next level
  const nextLevelAvailable =
    currentLevelIndex !== null &&
    Array.isArray(levels) &&
    currentLevelIndex < levels.length - 1 &&
    completedValidSet.has(levels[currentLevelIndex]?._id);

  const fetchLevelAttempts = async (levelId) => {
    if (!userObj?._id || !levelId) return;
    const res = await api.get(apiEndpoints.GET_LEVEL_ATTEMPTS(userObj._id, levelId));
    setLevelAttempts(prev => ({
      ...prev,
      [levelId]: res.data
    }));
  };

  useEffect(() => {
    if (currentLevelData?._id) {
      fetchLevelAttempts(currentLevelData._id);
    }
  }, [currentLevelData?._id]);

  const handleStartSimulation = () => {
    setSimulationState('playing');
    // Start map at the current uncompleted level, not always level 0
    setPreviewIndex(currentLevelIndex ?? 0);
    setShowMap(true);
  };

  const handleLevelTransition = (nextIndex) => {
    // Jump to map immediately
    if (mapRef.current) {
      mapRef.current.scrollIntoView({ behavior: 'auto', block: 'center' });
    }

    setPreviewIndex(currentLevelIndex); // start at old index
    setShowMap(true);
    setAnimatingMovement(true);

    // Give map time to mount, then trigger CSS transition
    setTimeout(() => {
      setPreviewIndex(nextIndex);
    }, 100);

    // AUTO REDIRECT: Enter level after map animation
    setTimeout(() => {
      setAnimatingMovement(false);
      handleEnterLevel(nextIndex);
    }, 1800);
  };

  const handleEnterLevel = (levelIdx) => {
    const idx = levelIdx ?? previewIndex;
    if (idx !== null && idx !== undefined && idx < levels.length) {
      setIsEnteringLevel(true); // Trigger fade-out/in
      setCurrentLevelIndex(idx);
      setPreviewIndex(idx);

      // End fade transition after content starts loading
      setTimeout(() => {
        setIsEnteringLevel(false);
      }, 500);
    }
    setShowMap(false);

    // After map closes, scroll back up to the game title
    setTimeout(() => {
      if (headerRef.current) {
        const y =
          headerRef.current.getBoundingClientRect().top +
          window.pageYOffset -
          50;

        window.scrollTo({ top: y, behavior: "smooth" });
      }
    }, 500);
  };

  // 1. GAME SELECTION SCREEN (Only if multiple games assigned)
  if (!selectedGameId && games.length > 1) {
    return (
      <div className={`relative flex flex-col items-center justify-center overflow-hidden min-h-[calc(100vh-4rem)] ${darkMode ? 'bg-black text-slate-100' : 'bg-[#f8fafc] text-slate-900'}`}>
        <div className="relative z-10 text-center max-w-4xl px-6">
          <Map className={`w-14 h-14 mx-auto mb-8 ${darkMode ? "text-blue-400" : "text-blue-500"}`} />
          <h1 className="text-4xl sm:text-5xl font-black mb-4 tracking-tight">
            Which realm to traverse to?
          </h1>
          <p className="text-lg opacity-70 mb-12 max-w-2xl mx-auto">
            Select your destination and begin your journey into the art of prompting.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {games.map(game => (
              <button
                key={game._id}
                onClick={() => setSelectedGameId(game._id)}
                className={`flex flex-col items-center p-8 cursor-pointer rounded-3xl border-2 transition-all duration-300 transform hover:scale-[1.03] group ${darkMode
                  ? "bg-[#111827]/80 border-slate-800 hover:border-blue-500/50 hover:bg-blue-500/5 shadow-2xl"
                  : "bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50 shadow-xl"
                  }`}
              >
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-colors ${darkMode ? "bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20" : "bg-blue-50 text-blue-600 group-hover:bg-blue-100"}`}>
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">{game.intro?.levelName || game.name}</h3>
                <p className="text-sm opacity-60 leading-relaxed line-clamp-2">{game.intro?.description || game.description}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 1b. NO GAMES FOUND
  if (!loadingGames && games.length === 0) {
    return (
      <div className={`relative flex flex-col items-center justify-center overflow-hidden min-h-[calc(100vh-4rem)] ${darkMode ? 'bg-black text-slate-100' : 'bg-[#f8fafc] text-slate-900'}`}>
        <div className="relative z-10 text-center max-w-2xl px-6">
          <div className={`w-20 h-20 mx-auto mb-8 rounded-3xl flex items-center justify-center ${darkMode ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-500"}`}>
            <Map className="w-10 h-10 opacity-50" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black mb-4 tracking-tight">
            No Realms Found
          </h1>
          <p className="text-lg opacity-70 mb-8 max-w-md mx-auto">
            It looks like there aren't any games assigned to you yet. Please check back later or contact your administrator.
          </p>
        </div>
      </div>
    );
  }

  // 2. LOADING SCREEN (Simplified to avoid double loading flicker)
  const isTransitioning = simulationState === null || loadingLevels || (introLevel === null && selectedGameId);

  if (isTransitioning) {
    return (
      <div className={`flex items-center justify-center min-h-[calc(100vh-6rem)] ${darkMode ? 'bg-black' : 'bg-[#f8fafc]'}`}>
        <div className="flex flex-col items-center gap-4">
          <Loader2 className={`w-12 h-12 animate-spin ${darkMode ? 'text-blue-400' : 'text-blue-600'}`} />
          <p className={`text-sm font-medium tracking-widest uppercase animate-pulse ${darkMode ? 'text-blue-400/60' : 'text-blue-600/60'}`}>
            Synchronizing Realm…
          </p>
        </div>
      </div>
    );
  }

  // 3. INTRO PAGE (Level 0)
  if (simulationState === 'intro') {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden min-h-[calc(100vh-4rem)] ${darkMode ? 'bg-black' : 'bg-[#f8fafc]'}`}>
        {imageSrc && (
          <img
            src={imageSrc}
            className={`absolute inset-0 w-full h-full object-cover blur-s ${darkMode ? "opacity-100" : "opacity-70"}`}
          />
        )}

        {/* Overlay */}
        <div
          className={`absolute inset-0 bg-gradient-to-t ${darkMode
            ? "from-black via-black to-black/80"
            : "from-white/100 via-white/80 to-white"
            }`}
        ></div>

        <div className="relative z-10 text-center max-w-3xl px-6">
          <Sparkles
            className={`w-12 h-12 mx-auto mb-6 animate-pulse ${darkMode ? "text-blue-400" : "text-blue-500"
              }`}
          />

          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-[11px] font-bold uppercase tracking-[0.2em] mb-8 animate-fade-in
            ${darkMode ? "border-blue-500/30 bg-blue-500/10 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)]" : "border-blue-200 bg-blue-50 text-blue-600"}`}>
            <Sparkles className="w-3.5 h-3.5" />
            Realm Entrance
          </div>

          <h1
            className={`text-[clamp(3rem,8vw,5rem)] font-black text-transparent bg-clip-text bg-gradient-to-r mb-6 drop-shadow-lg leading-tight ${darkMode
              ? "from-blue-400 to-emerald-400 drop-shadow-[0_0_30px_rgba(59,130,246,0.5)]"
              : "from-blue-500 to-emerald-500 drop-shadow-[0_0_20px_rgba(59,130,246,0.35)]"
              }`}
          >
            {introLevel?.levelName || "Prompt Quest"}
          </h1>

          <p
            className={`text-xl sm:text-2xl mb-10 font-medium leading-relaxed ${darkMode ? "text-gray-300 drop-shadow-lg" : "text-gray-800 drop-shadow-sm"
              }`}
          >
            {introLevel?.description}
          </p>

          <button
            onClick={handleStartSimulation}
            className={`px-10 py-4 rounded-full font-bold cursor-pointer text-lg uppercase tracking-widest transition-all duration-300 transform hover:scale-105 ${darkMode
              ? "bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_30px_rgba(37,99,235,0.6)] hover:shadow-[0_0_50px_rgba(37,99,235,0.8)]"
              : "bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_25px_rgba(37,99,235,0.45)] hover:shadow-[0_0_50px_rgba(37,99,235,0.8)]"
              }`}
          >
            {introLevel?.tag}
          </button>
        </div>
      </div>
    );
  }



  return (
    <div
      className={`relative pb-16 ${darkMode
        ? "bg-black text-slate-100"
        : "bg-[#f8fafc] text-slate-900"
        }`}
    >
      {notification && (
        <div className="fixed top-6 right-6 z-50">
          <AppNotification
            message={notification.message}
            type={notification.type}
            duration={2500}
            onClose={() => setNotification(null)}
          />
        </div>
      )}

      {/* Header */}
      <header className="px-5 sm:px-10 pt-12 pb-10 text-center relative z-10">
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium tracking-wide mb-3 ${darkMode
            ? "border-white/20 bg-white/5 text-white/70"
            : "border-gray-300 bg-white text-gray-600"
            }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Game Challenge
        </div>
        <h1
          className={`text-[clamp(2rem,6vw,4rem)] font-bold mb-4 sm:mb-6 
            bg-gradient-to-r from-sky-400 via-blue-400 to-fuchsia-400 bg-clip-text text-transparent 
          ${darkMode
              ? "drop-shadow-[0_0_25px_rgba(96,165,250,0.6)]"
              : "drop-shadow-[0_0_20px_rgba(59,130,246,0.4)]"} 
          `}
        >
          {introLevel?.levelName || "Prompt Quest"}
        </h1>
        <p
          className={`max-w-2xl mx-auto text-base sm:text-lg ${darkMode ? "text-gray-300" : "text-gray-700"
            }`}
        >
          Craft the perfect incantations to guide digital spirits through the mystical realm of
          artificial intelligence!
        </p>
      </header>

      <main className="px-2 sm:px-10 sm:pb-2">
        <div className="grid grid-cols-1 xl:grid-cols-[420px,1fr] gap-8 items-start content-start relative">
          <div ref={mapRef} className="w-full">
            <GameMap
              isExpanded={showMap}
              setIsExpanded={setShowMap}
              levels={levels}
              previewIndex={previewIndex}
              setPreviewIndex={setPreviewIndex}
              completedIds={completedIds}
              onEnterLevel={handleEnterLevel}
              currentLevelIndex={currentLevelIndex}
              introLevel={introLevel}
            />
          </div>

          {/* Main Level Area */}
          <section ref={headerRef}
            className={`rounded-2xl border p-2 sm:p-8 backdrop-blur-xl shadow-md transition-opacity duration-500 ${isEnteringLevel ? "opacity-0" : "opacity-100"
              } ${darkMode ? "border-gray-800 bg-[#111827]/50" : "border-gray-300 bg-white"}`}
          >
            {loadingLevels ? (
              // Still fetching from backend
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2
                  className={`w-10 h-10 animate-spin ${darkMode ? "text-indigo-400" : "text-indigo-600"
                    }`}
                />
                <p className="mt-3 text-sm opacity-70">Loading levels…</p>
              </div>
            ) : levels.length === 0 ? (
              // Got empty array from backend
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <p className="text-base sm:text-lg opacity-70">
                  No levels available.
                </p>
              </div>
            ) : isLoading || currentLevelIndex === null ? (
              // Levels exist, just fetching details for one
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2
                  className={`w-10 h-10 animate-spin ${darkMode ? "text-indigo-400" : "text-indigo-600"
                    }`}
                />
                <p className="mt-3 text-sm opacity-70">Loading level…</p>
              </div>
            ) : currentLevelData ? (
              <>
                <div className="flex flex-col 2xl:flex-row gap-6 w-full items-start">

                  {/* Left Column: Context (Title, Desc, Task, Image) */}
                  <div className="flex flex-col gap-4 w-full flex-shrink-0">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                          {currentLevelData.levelName}
                        </h2>
                        {currentLevelData?.tag && (
                          <span
                            className={`inline-block mt-2 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full border ${darkMode
                              ? "border-amber-300/30 text-amber-200 bg-amber-500/10"
                              : "border-amber-200 text-amber-800 bg-amber-50"
                              }`}
                          >
                            {currentLevelData.tag}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Description & Task Area */}
                    <div
                      className={`flex flex-col gap-3 w-full overflow-y-auto pr-2 
                      [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-gray-700 hover:[&::-webkit-scrollbar-thumb]:bg-gray-400 dark:hover:[&::-webkit-scrollbar-thumb]:bg-gray-600 [&::-webkit-scrollbar-thumb]:rounded-full`}
                    >
                      <div
                        className={`w-full p-4 sm:p-5 whitespace-pre-wrap text-sm sm:text-base border-l-4 rounded-sm ${darkMode
                          ? "bg-black/60 border-l-blue-500 text-gray-200 shadow-[inset_0_0_15px_rgba(0,0,0,0.5)]"
                          : "bg-gray-100 border-l-blue-600 text-gray-800 shadow-sm"
                          }`}
                      >
                        {currentLevelData.description}
                      </div>

                      {currentLevelData.task && (
                        <div
                          className={`flex items-start w-full gap-3 p-3 sm:p-4 rounded-sm border-l-4 ${darkMode
                            ? "bg-amber-900/40 border-l-amber-400 text-gray-200 shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]"
                            : "bg-amber-100 border-l-amber-400 text-gray-800 shadow-sm"
                            }`}
                        >
                          <ClipboardList
                            className={`w-5 h-5 mt-0.5 flex-shrink-0 ${darkMode ? "text-amber-400" : "text-amber-500"
                              }`}
                          />
                          <div className="text-sm pb-1 whitespace-pre-line leading-relaxed flex-1">
                            <span
                              className={`font-semibold tracking-wide ${darkMode ? "text-amber-400" : "text-amber-700"
                                } mr-2`}
                            >
                              Task:
                            </span>
                            {currentLevelData.task}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Image Area with fixed aspect ratio to prevent jump */}
                    {(imageSrc || isLoadingImage) && (
                      <div className="w-full mt-2">
                        <div
                          className={`flex flex-col lg:flex-row rounded-xl overflow-hidden shadow-md border min-h-[300px] sm:min-h-[420px] relative ${darkMode
                            ? "bg-black/40 border-gray-800"
                            : "bg-gray-50 border-gray-200"
                            }`}
                        >
                          {isLoadingImage && (
                            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
                              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                            </div>
                          )}

                          {/* Left Column: Image */}
                          <div className={`w-full lg:w-1/2 flex items-center justify-center p-3 transition-opacity duration-300 ${isLoadingImage ? "opacity-30" : "opacity-100"}`}>
                            {imageSrc && (
                              <img
                                src={imageSrc}
                                alt={currentLevelData.levelName}
                                className="w-full h-full max-h-[420px] object-contain rounded-lg"
                              />
                            )}
                          </div>

                          {/* Right Column: Assessment */}
                          <div className={`w-full lg:w-1/2 flex flex-col rounded-2xl sm:p-3 transition-opacity duration-300 ${isLoadingImage ? "opacity-30" : "opacity-100"}`}>
                            <Assessment
                              key={currentLevelData._id}
                              userObj={userObj}
                              level={currentLevelData}
                              attempts={levelAttempts[currentLevelData._id]}
                              refreshAttempts={fetchLevelAttempts}
                              setNotification={setNotification}
                              onLevelComplete={fetchUserProgress}
                              onResultChange={({ result, showResult }) => {
                                setAssessmentResult(result);
                                setShowAssessmentResult(showResult);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {showAssessmentResult && assessmentResult && <LLM_ResultSection result={assessmentResult} />}

                    {/* Next Level Button */}
                    {nextLevelAvailable && (
                      <div className="mt-6 flex justify-end">
                        <button
                          onClick={() => handleLevelTransition(currentLevelIndex + 1)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-md text-lg font-semibold transition-all border shadow-sm cursor-pointer
                  ${darkMode
                              ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-400 hover:bg-emerald-600/30"
                              : "bg-emerald-200 border-emerald-400 text-emerald-700 hover:bg-emerald-300"
                            }`}
                        >
                          Next Level
                          <ArrowRight className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-center opacity-70 py-10">No level data available.</p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default Game;