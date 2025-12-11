import React, { useEffect, useState } from 'react';

interface EnergyOrbProps {
  percentage: number; // 0 to 100
  sectionScores: {
    sleep: number; // 0-1
    food: number;
    sport: number;
    stress: number;
    nature: number;
    learning: number;
    social: number;
    plan: number;
    reality: number;
  }
}

const SolarOrb: React.FC<EnergyOrbProps> = ({ percentage, sectionScores }) => {
  const [displayPercentage, setDisplayPercentage] = useState(0);

  // Smooth animation for the orb expansion
  useEffect(() => {
    requestAnimationFrame(() => {
        setDisplayPercentage(percentage);
    });
  }, [percentage]);

  // Visual State Calculation
  const isLowEnergy = displayPercentage < 30;
  const isHighEnergy = displayPercentage >= 80;
  
  // Orb Size: Min 60px radius, Max 130px (Slightly larger for impact)
  const baseRadius = 60;
  const radius = baseRadius + (displayPercentage / 100) * 70;

  // Colors & Themes
  const getOrbTheme = (p: number) => {
    if (p < 30) return { 
        core: '#ef4444', 
        mid: '#b91c1c',
        outer: '#7f1d1d', 
        glow: '#f87171',
        plasma: '#fca5a5'
    }; // Red/Unstable
    if (p < 60) return { 
        core: '#3b82f6', 
        mid: '#2563eb',
        outer: '#1e3a8a', 
        glow: '#60a5fa',
        plasma: '#93c5fd'
    }; // Blue/Building
    if (p < 90) return { 
        core: '#06b6d4', 
        mid: '#0891b2',
        outer: '#164e63', 
        glow: '#22d3ee',
        plasma: '#67e8f9'
    }; // Cyan/Stable
    return { 
        core: '#fbbf24', 
        mid: '#d97706',
        outer: '#b45309', 
        glow: '#fbbf24',
        plasma: '#fde68a'
    }; // Gold/Perfect
  };

  const theme = getOrbTheme(displayPercentage);
  
  // Orbit Data
  const orbits = [
      { id: 'sleep', radius: 150, speed: 25, color: '#818cf8', score: sectionScores.sleep },
      { id: 'food', radius: 175, speed: 30, color: '#10b981', score: sectionScores.food },
      { id: 'sport', radius: 200, speed: 20, color: '#f43f5e', score: sectionScores.sport },
      { id: 'stress', radius: 165, speed: -28, color: '#a78bfa', score: sectionScores.stress },
      { id: 'nature', radius: 190, speed: -35, color: '#fbbf24', score: sectionScores.nature },
      { id: 'learning', radius: 215, speed: 35, color: '#38bdf8', score: sectionScores.learning },
      { id: 'social', radius: 140, speed: -18, color: '#f472b6', score: sectionScores.social },
      { id: 'plan', radius: 230, speed: 40, color: '#94a3b8', score: sectionScores.plan },
      { id: 'reality', radius: 125, speed: 15, color: '#f59e0b', score: sectionScores.reality, size: 6 }
  ];

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        
        {/* Dynamic Styles for Animations */}
        <style dangerouslySetInnerHTML={{__html: `
            @keyframes orbit {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
            @keyframes pulse-core {
                0%, 100% { transform: scale(1); opacity: 1; }
                50% { transform: scale(0.98); opacity: 0.9; }
            }
            @keyframes float-dust {
                0%, 100% { transform: translateY(0px) translateX(0px); opacity: 0.3; }
                50% { transform: translateY(-20px) translateX(10px); opacity: 0.8; }
            }
        `}} />

        <svg
          viewBox="0 0 600 600"
          className="h-[100%] w-auto z-10"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Core Gradients */}
            <radialGradient id="orbCore" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={theme.plasma} stopOpacity="1" />
                <stop offset="40%" stopColor={theme.core} stopOpacity="0.9" />
                <stop offset="85%" stopColor={theme.mid} stopOpacity="0.6" />
                <stop offset="100%" stopColor={theme.outer} stopOpacity="0.2" />
            </radialGradient>
            
            {/* Glow Filters */}
            <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="8" result="coloredBlur"/>
                <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                </feMerge>
            </filter>

            <filter id="intenseGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="15" result="blur"/>
                <feComposite in="SourceGraphic" in2="blur" operator="over"/>
            </filter>
            
            {/* Mask for Plasma Effects */}
            <clipPath id="orbMask">
                <circle cx="0" cy="0" r={radius} />
            </clipPath>
          </defs>

          <g transform="translate(300, 300)">
              
              {/* --- BACKGROUND AMBIENCE --- */}
              <g opacity="0.4">
                 {/* Random Dust Particles */}
                 {Array.from({ length: 20 }).map((_, i) => (
                    <circle 
                        key={i}
                        cx={(Math.random() - 0.5) * 500}
                        cy={(Math.random() - 0.5) * 500}
                        r={Math.random() * 1.5}
                        fill={theme.glow}
                        style={{
                            animation: `float-dust ${3 + Math.random() * 4}s ease-in-out infinite`,
                            animationDelay: `-${Math.random() * 5}s`
                        }}
                    />
                 ))}
              </g>

              {/* --- HIGH ENERGY RAYS --- */}
              {displayPercentage > 60 && (
                  <g className="animate-[spin_30s_linear_infinite]" opacity={Math.min(1, (displayPercentage - 60) / 40)}>
                      {Array.from({ length: 16 }).map((_, i) => (
                          <line 
                             key={i}
                             x1="0" y1={-radius * 1.2} x2="0" y2={-280} 
                             stroke={theme.glow} 
                             strokeWidth={1 + (displayPercentage/100)} 
                             strokeOpacity="0.15"
                             strokeLinecap="round"
                             transform={`rotate(${i * 22.5})`}
                             style={{ filter: 'blur(1px)' }}
                          />
                      ))}
                  </g>
              )}

              {/* --- ORBITING SATELLITES --- */}
              {orbits.map((orbit) => {
                  const isActive = orbit.score > 0.05;
                  const intensity = orbit.score; // 0 to 1
                  const opacity = isActive ? 0.4 + (intensity * 0.6) : 0.05;
                  const orbitColor = isActive ? orbit.color : '#334155';
                  const baseSize = orbit.size || 4;
                  const particleSize = baseSize + (intensity * 3);
                  
                  // Animation calculation
                  const orbitDuration = Math.abs(1000 / orbit.speed);
                  const isReverse = orbit.speed < 0;
                  const animationName = `orbit ${orbitDuration}s linear infinite ${isReverse ? 'reverse' : 'normal'}`;

                  return (
                      <g key={orbit.id} className="pointer-events-none">
                          {/* Orbit Path Ring */}
                          <circle 
                            r={orbit.radius} 
                            fill="none" 
                            stroke={orbitColor} 
                            strokeWidth={isActive ? 0.5 + (intensity * 0.5) : 0.5} 
                            opacity={isActive ? 0.15 : 0.03} 
                            strokeDasharray={isActive ? "none" : "4 4"}
                          />
                          
                          {/* Rotating Group */}
                          <g style={{ animation: animationName }}>
                              <g transform={`translate(0, -${orbit.radius})`}>
                                  
                                  {/* Trails (Only for active high score) */}
                                  {intensity > 0.4 && (
                                    <>
                                        <circle r={particleSize * 0.8} fill={orbitColor} opacity={0.3} transform="translate(-2, 4)" filter="blur(2px)" />
                                        <circle r={particleSize * 0.6} fill={orbitColor} opacity={0.1} transform="translate(-5, 8)" filter="blur(3px)" />
                                    </>
                                  )}

                                  {/* Main Particle */}
                                  <circle 
                                    r={particleSize} 
                                    fill={orbitColor}
                                    stroke="white"
                                    strokeWidth={isActive ? 1 : 0}
                                    strokeOpacity={0.8}
                                    opacity={opacity}
                                    style={{
                                        filter: isActive ? `drop-shadow(0 0 ${particleSize + 2}px ${orbitColor})` : 'none',
                                        transition: 'all 0.5s ease'
                                    }}
                                  />
                              </g>
                          </g>
                      </g>
                  );
              })}

              {/* --- CENTER ORB ASSEMBLY --- */}
              <g 
                style={{ 
                    animation: isHighEnergy ? 'pulse-core 2s ease-in-out infinite' : 'none',
                    filter: isHighEnergy ? 'url(#intenseGlow)' : 'url(#softGlow)'
                }}
              >
                 {/* 1. Main Body */}
                 <circle 
                    r={radius} 
                    fill="url(#orbCore)"
                    className="transition-all duration-700 ease-out"
                 />

                 {/* 2. Plasma Turbulence Layers (Masked) */}
                 <g clipPath="url(#orbMask)" opacity={0.6}>
                     {/* Layer A: Slow Darker Swirls */}
                     <g className="animate-[spin_8s_linear_infinite]">
                         <circle 
                            cx="0" cy="0" r={radius * 1.2} 
                            fill="none" 
                            stroke={theme.mid} 
                            strokeWidth="20" 
                            strokeDasharray={`${radius} ${radius/2}`} 
                            opacity="0.3"
                         />
                     </g>
                     {/* Layer B: Fast Bright Energy */}
                     <g className="animate-[spin_4s_linear_infinite_reverse]">
                         <path
                            d={`M-${radius},0 Q0,-${radius} ${radius},0 Q0,${radius} -${radius},0`}
                            fill="none"
                            stroke={theme.plasma}
                            strokeWidth="15"
                            opacity="0.2"
                            style={{ filter: 'blur(10px)' }}
                         />
                     </g>
                     {/* Layer C: Core Instability (Low Energy) */}
                     {isLowEnergy && (
                        <circle r={radius * 0.6} fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="5 5">
                            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2s" repeatCount="indefinite" />
                        </circle>
                     )}
                 </g>
                 
                 {/* 3. Surface Gloss / Reflection */}
                 <ellipse cx={-radius * 0.3} cy={-radius * 0.35} rx={radius * 0.25} ry={radius * 0.15} fill="white" opacity="0.15" filter="blur(2px)" transform="rotate(-45)" />
                 <circle cx={-radius * 0.3} cy={-radius * 0.3} r={radius * 0.05} fill="white" opacity="0.4" filter="blur(1px)" />
              </g>

          </g>
        </svg>
    </div>
  );
};

export default SolarOrb;