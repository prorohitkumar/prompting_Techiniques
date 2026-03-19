import { useState, useEffect, useMemo } from "react";
import { Sparkles, X, Maximize2, Map, Loader2 } from "lucide-react";
import api from "../../services/api.js";
import { apiEndpoints } from "../../apiEndpoints.js";

const TRAVEL_DURATION = 1600;

export default function GameMap({
  isExpanded,
  setIsExpanded,
  levels,
  previewIndex,
  setPreviewIndex,
  completedIds,
  onEnterLevel,
  currentLevelIndex,
  introLevel
}) {
  const [traveling, setTraveling] = useState(false);
  const [bgLoaded, setBgLoaded] = useState(false);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const [loadedNodes, setLoadedNodes] = useState(new Set());
  const [mapBg, setMapBg] = useState(null);
  const [playerIcon, setPlayerIcon] = useState(null);
  const [nodeIcons, setNodeIcons] = useState({});

  useEffect(() => {
    if (!isExpanded) setTraveling(false);
  }, [isExpanded]);

  const nodesWithIconsCount = useMemo(() => {
    return levels.filter(lvl => lvl.charIcon).length;
  }, [levels]);

  const allAssetsReady = bgLoaded &&
    (!introLevel?.charIcon || playerLoaded) &&
    (loadedNodes.size >= nodesWithIconsCount);

  // --- Map Geometry Generation ---
  const { nodes, path } = useMemo(() => {
    if (!levels || levels.length === 0) return { nodes: [], path: "" };

    const n = levels.length;
    const generatedNodes = [];
    const ySequence = [50, 20, 80, 30, 70, 25, 75, 40, 60]; // Wave pattern

    if (n === 1) {
      generatedNodes.push({ x: 50, y: 50 });
      return { nodes: generatedNodes, path: "M 50 50" };
    }

    const padding = 10;
    const availableWidth = 100 - (2 * padding);
    const stepX = availableWidth / (n - 1);

    for (let i = 0; i < n; i++) {
      generatedNodes.push({
        x: padding + (i * stepX),
        y: ySequence[i % ySequence.length]
      });
    }

    // Build cubic bezier path
    let d = `M ${generatedNodes[0].x} ${generatedNodes[0].y}`;
    for (let i = 1; i < n; i++) {
      const prev = generatedNodes[i - 1];
      const curr = generatedNodes[i];
      const midX = prev.x + (curr.x - prev.x) / 2;
      d += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
    }

    return { nodes: generatedNodes, path: d };
  }, [levels]);

  const echoPos = nodes[Math.min(previewIndex ?? 0, nodes.length - 1)];
  useEffect(() => {
    const loadMapBg = async () => {
      if (!introLevel?.image) {
        setBgLoaded(true);
        return;
      }
      const img = introLevel.image;
      if (typeof img === 'string' && img.startsWith("data:")) {
        setMapBg(img);
        return;
      }
      try {
        const res = await api.get(apiEndpoints.GET_LEVEL_IMAGE(img));
        const { mimeType, data } = res.data;
        setMapBg(`data:${mimeType};base64,${data}`);
      } catch (err) {
        console.error("Failed to load map background", err);
      }
    };
    loadMapBg();
  }, [introLevel]);

  // Handle Global Player Icon from Level 0 
  useEffect(() => {
    const loadPlayerIcon = async () => {
      if (!introLevel?.charIcon) {
        setPlayerLoaded(true);
        setPlayerIcon(null);
        return;
      }
      const icon = introLevel.charIcon;
      if (typeof icon === 'string' && icon.startsWith("data:")) {
        setPlayerIcon(icon);
        return;
      }
      try {
        const res = await api.get(apiEndpoints.GET_LEVEL_IMAGE(icon));
        const { mimeType, data } = res.data;
        setPlayerIcon(`data:${mimeType};base64,${data}`);
      } catch (err) {
        console.error("Failed to load player character icon", err);
      }
    };
    loadPlayerIcon();
  }, [introLevel]);


  // Handle Dynamic Node Icons
  useEffect(() => {
    const loadNodeIcons = async () => {
      setLoadedNodes(new Set());
      const icons = {};
      for (const lvl of levels) {
        // Look for charIcon field (as requested by user)
        if (lvl.charIcon) {
          if (typeof lvl.charIcon === 'string' && lvl.charIcon.startsWith("data:")) {
            icons[lvl._id] = lvl.charIcon;
          } else {
            try {
              const res = await api.get(apiEndpoints.GET_LEVEL_IMAGE(lvl.charIcon));
              const { mimeType, data } = res.data;
              icons[lvl._id] = `data:${mimeType};base64,${data}`;
            } catch (err) {
              console.error(`Failed to load icon for level ${lvl.levelNum}`, err);
            }
          }
        }
      }
      setNodeIcons(icons);
    };
    loadNodeIcons();
  }, [levels]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape" && isExpanded) {
        setIsExpanded(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isExpanded, setIsExpanded]);

  const handleNodeClick = (e, idx, isUnlocked) => {
    e.stopPropagation();
    if (!isExpanded) {
      setIsExpanded(true);
      return;
    }

    if (!isUnlocked || traveling) return;

    if (idx === currentLevelIndex) {
      onEnterLevel(idx);
      return;
    }

    setPreviewIndex(idx);
    setTraveling(true);
    setTimeout(() => {
      setTraveling(false);
      onEnterLevel(idx);
    }, TRAVEL_DURATION);
  };

  const handleMapClick = () => {
    if (!isExpanded) {
      setIsExpanded(true);
    }
  };

  return (
    <>
      <div
        onClick={handleMapClick}
        className={`ease-in-out overflow-hidden ${isExpanded
          ? "fixed inset-0 bg-black/80 backdrop-blur-md flex flex-col cursor-default z-51"
          : "relative w-full h-[300px] sm:h-[400px] xl:h-[480px] rounded-2xl border border-gray-700/50 shadow-2xl group cursor-pointer hover:border-blue-500/50 bg-[#0d1527] flex flex-col z-49"
          }`}
      >
        {/* Map Loader */}
        {!allAssetsReady && (
          <div className="absolute inset-0 flex items-center justify-center z-50 bg-black">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-12 h-12 animate-spin text-blue-400" />
              <p className="text-sm font-medium tracking-widest uppercase animate-pulse text-blue-400/60">
                Synchronizing Realm…
              </p>
            </div>
          </div>
        )}

        {/* Map BG */}
        {mapBg && (
          <img
            src={mapBg}
            onLoad={() => setBgLoaded(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 pointer-events-none ${isExpanded ? "opacity-30 mix-blend-screen" : "opacity-40 mix-blend-screen group-hover:opacity-50"}`}
            alt="Map BG"
          />
        )}

        {/* Header */}
        <div className={`relative z-20 flex justify-between items-center bg-gradient-to-b from-black/90 via-black/50 to-transparent transition-all duration-300 pointer-events-auto ${isExpanded ? "px-6 py-5 sm:px-10 sm:py-7" : "px-4 py-3 opacity-0 group-hover:opacity-100 absolute top-0 left-0 right-0 rounded-t-2xl"}`}>
          <h2
            className={`font-black flex items-center gap-2 leading-none transition-all ${isExpanded ? "text-2xl sm:text-3xl lg:text-4xl pb-1" : "text-base drop-shadow-md"}`}
            style={{ WebkitTextFillColor: 'transparent', backgroundImage: 'linear-gradient(to right, #60a5fa, #34d399)', WebkitBackgroundClip: 'text', backgroundClip: 'text' }}
          >
            <Sparkles className={`text-blue-400 shrink-0 ${isExpanded ? "w-6 h-6 sm:w-7 sm:h-7" : "w-4 h-4"}`} style={{ WebkitTextFillColor: 'initial', backgroundImage: 'none' }} />
            {isExpanded ? introLevel?.levelName : "Open Map"}
          </h2>

          <div className="flex items-center gap-3">
            {traveling && isExpanded && (
              <span className="text-blue-300 text-sm font-mono animate-pulse px-3 py-1.5 bg-blue-900/40 rounded-full border border-blue-500/30">
                Travelling…
              </span>
            )}

            {isExpanded ? (
              <button
                onClick={(e) => { e.stopPropagation(); setIsExpanded(false); }}
                disabled={traveling}
                className="cursor-pointer p-2.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-all border border-white/10 hover:border-white/30 backdrop-blur-sm disabled:opacity-40 disabled:cursor-not-allowed"
                title="Close Map"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <div className="p-1.5 bg-blue-500/20 backdrop-blur-md rounded-lg text-blue-400 border border-blue-500/30 shadow-md">
                <Maximize2 className="w-4 h-4" />
              </div>
            )}
          </div>
        </div>

        {/* Overlay instruction for mini-map */}
        {!isExpanded && (
          <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <div className="bg-black/60 px-5 py-2.5 rounded-full text-white/90 text-sm font-medium backdrop-blur-md border border-white/20 flex items-center gap-2 shadow-xl shrink-0 translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
              <Map className="w-4 h-4 text-blue-400" />
              Click to Expand
            </div>
          </div>
        )}

        {/* Graphical Path Area */}
        <div className={`relative flex-1 flex items-center justify-center overflow-hidden transition-all duration-500 ${isExpanded ? "p-4 sm:p-10 pt-24 pb-10" : "p-4 pb-10 pointer-events-none"}`}>
          <div className={`relative w-full mx-auto transition-all duration-500 ${isExpanded ? "max-w-7xl h-[55vh] sm:h-[65vh] min-h-[300px] max-h-[620px]" : "h-[90%] w-[90%] scale-[0.85] opacity-90 group-hover:scale-[0.9] group-hover:opacity-100"}`}>

            {/* SVG Curvy Path */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 100">
              <defs>
                <clipPath id="progressClip">
                  <rect
                    x="0" y="0"
                    width={`${nodes[Math.min(previewIndex || 0, nodes.length - 1)]?.x || 10}%`}
                    height="100%"
                    style={{ transition: `width ${isExpanded ? TRAVEL_DURATION : 0}ms ease-in-out` }}
                  />
                </clipPath>
              </defs>
              <path d={path} fill="none" stroke="rgba(127, 127, 127, 0.4)" strokeWidth={isExpanded ? "4" : "6"} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
              <path d={path} fill="none" stroke="#3b82f6" strokeWidth={isExpanded ? "6" : "9"} className="drop-shadow-[0_0_15px_rgba(59,130,246,0.6)]" vectorEffect="non-scaling-stroke" clipPath="url(#progressClip)" />
            </svg>


            {/* Nodes */}
            {levels.map((lvl, idx) => {
              const pos = nodes[idx] || { x: 10 + (idx * 20), y: 50 };
              const isUnlocked = idx === 0 || completedIds.includes(levels[idx - 1]?._id) || completedIds.includes(lvl._id);
              const isCurrent = idx === previewIndex;
              const clickable = (isUnlocked && !traveling) || !isExpanded;

              const characterImg = nodeIcons[lvl._id];

              return (
                <div
                  key={idx}
                  className={`absolute -translate-y-1/2 -translate-x-1/2 flex flex-col items-center group/node z-10 ${clickable ? 'cursor-pointer' : 'cursor-not-allowed'} ${!isExpanded ? 'pointer-events-auto' : ''}`}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  onClick={(e) => handleNodeClick(e, idx, isUnlocked)}
                  title={!isExpanded ? "Click to interact" : isUnlocked ? (traveling ? "Travelling…" : `Enter: ${lvl.levelName}`) : "Locked"}
                >
                  {/* Node Circle */}
                  <div className={`relative rounded-full border-[3px] sm:border-[4px] flex items-center justify-center bg-gray-900 transition-all duration-300
                      ${isExpanded ? "w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20" : "w-10 h-10 sm:w-12 sm:h-12"}
                      ${isCurrent ? (isExpanded ? "border-blue-400 shadow-[0_0_30px_#60a5fa] scale-110 xl:scale-125 z-20" : "border-blue-400 shadow-[0_0_20px_#60a5fa] scale-[1.15] z-20")
                      : isUnlocked ? "border-emerald-500 hover:shadow-[0_0_20px_#10b981] group-hover/node:scale-110"
                        : "border-gray-700 opacity-60"}`}
                  >
                    {characterImg ? (
                      <img
                        src={characterImg}
                        onLoad={() => setLoadedNodes(prev => new Set([...prev, lvl._id]))}
                        className={`object-contain drop-shadow-md group-hover/node:drop-shadow-[0_0_10px_white] transition-all ${isExpanded ? "w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12" : "w-6 h-6"}`}
                        alt={lvl.char || "character"}
                      />
                    ) : (
                      <div className={`rounded-full bg-black border border-gray-700 transition-all ${isExpanded ? "w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12" : "w-6 h-6"}`} />
                    )}

                    {/* Locked Overlay */}
                    {!isUnlocked && (
                      <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center backdrop-blur-[1px]">
                        <div className="bg-gray-900 rounded-full p-0.5 sm:p-1 border border-gray-700 shadow-md flex items-center justify-center min-w-[16px] min-h-[16px]">
                          <span className={isExpanded ? "text-[10px] sm:text-xs leading-none" : "text-[8px] leading-none"}>🔒</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Node Label */}
                  {isExpanded && (
                    <div className={`absolute top-full mt-3 sm:mt-4 lg:mt-5 font-bold tracking-wider text-[10px] sm:text-xs lg:text-sm text-center w-max max-w-[120px] sm:max-w-[150px] px-2 py-1 sm:px-3 sm:py-1.5 rounded-md shadow-lg border backdrop-blur-md transition-all duration-300
                                          ${isCurrent ? "bg-blue-900/80 text-blue-300 border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.4)] z-20 scale-105"
                        : isUnlocked ? "bg-black/70 text-emerald-400 border-emerald-500/30 group-hover/node:border-emerald-500/60"
                          : "bg-black/50 text-gray-500 border-gray-800"}`}
                    >
                      {lvl.levelName || `Level ${lvl.levelNum}`}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Echo-7 Animated Mover */}
            {previewIndex !== null && (
              <div
                className={`absolute -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center
                  ${isExpanded ? "-translate-y-[150%] sm:-translate-y-[130%] lg:-translate-y-[120%]" : "-translate-y-[130%]"}`}
                style={{
                  left: `${echoPos?.x || 10}%`,
                  top: `${echoPos?.y || 50}%`,
                  transition: `left ${isExpanded ? TRAVEL_DURATION : 0}ms cubic-bezier(0.4, 0, 0.2, 1), top ${isExpanded ? TRAVEL_DURATION : 0}ms cubic-bezier(0.4, 0, 0.2, 1)`
                }}
              >
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-[140%] h-[140%] rounded-full border-t-2 border-b-2 border-blue-400/40 animate-spin"></div>
                  <div className="absolute w-[180%] h-[180%] rounded-full border-l border-r border-indigo-500/20 animate-[spin_3s_linear_infinite_reverse]"></div>
                  {playerIcon ? (
                    <img
                      src={playerIcon}
                      onLoad={() => setPlayerLoaded(true)}
                      className={`object-contain drop-shadow-[0_0_25px_rgba(96,165,250,0.8)] filter brightness-110 
                        ${isExpanded ? "w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20" : "w-10 h-10"}
                        ${traveling ? "animate-bounce" : "animate-[pulse_3s_ease-in-out_infinite]"}`}
                      alt="Player"
                    />
                  ) : (
                    <div
                      className={`rounded-full bg-black border-2 border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.5)] 
                        ${isExpanded ? "w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20" : "w-10 h-10"}
                        ${traveling ? "animate-bounce" : "animate-[pulse_3s_ease-in-out_infinite]"}`}
                    />
                  )}
                </div>
                <div className={`bg-gradient-to-b from-blue-400/80 to-transparent rounded-full opacity-60 
                  ${isExpanded ? "w-[2px] h-4 sm:h-6 lg:h-8 mt-3" : "w-[2px] h-3 mt-2"}`}></div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* If expanded, render a placeholder in the DOM flow so the grid doesn't collapse */}
      {isExpanded && (
        <div className="hidden xl:flex w-full h-[480px] rounded-2xl border border-gray-700/30 bg-[#0d1527]/40 shadow-inner items-center justify-center">
          <div className="text-gray-500 flex flex-col items-center gap-3">
            <Map className="w-8 h-8 opacity-50 animate-pulse" />
            <span className="text-sm font-medium tracking-widest uppercase opacity-70">Map is open</span>
          </div>
        </div>
      )}
    </>
  );
}
