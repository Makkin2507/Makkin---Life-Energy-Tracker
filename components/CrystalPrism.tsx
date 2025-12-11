import React, { useEffect, useRef, useState, useMemo } from 'react';

interface CrystalProps {
  percentage: number; // 0 to 100
}

// --- 3D MATH HELPERS ---
interface Point3D { x: number; y: number; z: number; }
interface Point2D { x: number; y: number; depth: number; }

const rotateY = (point: Point3D, angle: number): Point3D => ({
  x: point.x * Math.cos(angle) - point.z * Math.sin(angle),
  y: point.y,
  z: point.x * Math.sin(angle) + point.z * Math.cos(angle),
});

const rotateX = (point: Point3D, angle: number): Point3D => ({
  x: point.x,
  y: point.y * Math.cos(angle) - point.z * Math.sin(angle),
  z: point.y * Math.sin(angle) + point.z * Math.cos(angle),
});

const rotateZ = (point: Point3D, angle: number): Point3D => ({
  x: point.x * Math.cos(angle) - point.y * Math.sin(angle),
  y: point.x * Math.sin(angle) + point.y * Math.cos(angle),
  z: point.z,
});

const project = (point: Point3D, scale: number, perspective: number): Point2D => {
  const dist = perspective / (perspective + point.z); 
  return {
    x: point.x * scale * dist,
    y: point.y * scale * dist,
    depth: point.z
  };
};

// Color Interpolation Helper
const lerp = (start: number, end: number, t: number) => start + (end - start) * t;
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
};

const interpolateColor = (color1: string, color2: string, factor: number) => {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  const r = Math.round(lerp(c1.r, c2.r, factor));
  const g = Math.round(lerp(c1.g, c2.g, factor));
  const b = Math.round(lerp(c1.b, c2.b, factor));
  return `rgb(${r}, ${g}, ${b})`;
};

const CrystalPrism: React.FC<CrystalProps> = ({ percentage }) => {
  const [rotation, setRotation] = useState(0);
  const [time, setTime] = useState(0);
  const requestRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);

  // --- SMOOTH THEME CALCULATION ---
  const theme = useMemo(() => {
    const t = percentage / 100;
    
    // Define Color Stops
    // Low (0%): Slate/Stone
    const low = { stroke: '#64748b', core: '#475569', glow: '#1e293b' };
    // Mid (50%): Violet/Amethyst
    const mid = { stroke: '#a78bfa', core: '#8b5cf6', glow: '#5b21b6' };
    // High (100%): Cyan/Diamond
    const high = { stroke: '#a5f3fc', core: '#22d3ee', glow: '#0891b2' };

    let stroke, core, glow;

    if (t < 0.5) {
      const localT = t * 2; // 0 to 1
      stroke = interpolateColor(low.stroke, mid.stroke, localT);
      core = interpolateColor(low.core, mid.core, localT);
      glow = interpolateColor(low.glow, mid.glow, localT);
    } else {
      const localT = (t - 0.5) * 2; // 0 to 1
      stroke = interpolateColor(mid.stroke, high.stroke, localT);
      core = interpolateColor(mid.core, high.core, localT);
      glow = interpolateColor(mid.glow, high.glow, localT);
    }

    return { stroke, core, glow };
  }, [percentage]);

  const isCritical = percentage < 20;

  // Animation Loop
  useEffect(() => {
    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = timestamp - startTimeRef.current;
      
      // Gentle, slow rotation logic
      // Even at 100%, we want it majestic, not spinning like a top.
      const baseSpeed = 0.002;
      const extraSpeed = (percentage / 100) * 0.003; 
      
      setRotation(prev => prev + baseSpeed + extraSpeed);
      setTime(elapsed);
      
      requestRef.current = requestAnimationFrame(animate);
    };
    
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [percentage]);

  // --- 3D GEOMETRY ---
  
  // Base Vertices
  const baseVertices: Point3D[] = [
    { x: 0, y: -1.4, z: 0 },  // Top
    { x: 1, y: 0, z: 0 },     // Right
    { x: 0, y: 0, z: 1 },     // Front
    { x: -1, y: 0, z: 0 },    // Left
    { x: 0, y: 0, z: -1 },    // Back
    { x: 0, y: 1.4, z: 0 },   // Bottom
  ];

  // Secondary Inner Crystal (Diamond shape inside)
  const innerVertices: Point3D[] = baseVertices.map(v => ({ x: v.x * 0.45, y: v.y * 0.45, z: v.z * 0.45 }));
  
  // Tertiary Core (Tiny dense energy point)
  const coreVertices: Point3D[] = baseVertices.map(v => ({ x: v.x * 0.15, y: v.y * 0.15, z: v.z * 0.15 }));

  // Dynamic Transformation
  const transformVertex = (v: Point3D, idx: number, layer: 'outer' | 'inner' | 'core'): Point3D => {
    // Breathing scale effect
    const breath = 1 + Math.sin(time * 0.0015) * 0.02; // Very subtle breath
    
    // Floating Y effect
    const floatY = Math.sin(time * 0.001 + idx) * 0.1;

    let p = { x: v.x * breath, y: v.y * breath + floatY, z: v.z * breath };

    // Jitter if critical
    if (isCritical) {
       const noise = (Math.sin(time * 0.05 + idx) * (20 - percentage)) * 0.003;
       p.x += noise; p.y += noise; p.z += noise;
    }

    // Rotation
    // Outer rotates normally
    // Inner rotates slightly faster/offset for "complex internal reflection" look
    let r = rotateY(p, rotation + (layer === 'inner' ? rotation * 0.2 : 0));
    r = rotateX(r, Math.sin(time * 0.0005) * 0.2); // Slow tilt
    r = rotateZ(r, Math.cos(time * 0.0008) * 0.1); // Slow wobble

    return r;
  };

  const projOuter = baseVertices.map((v, i) => project(transformVertex(v, i, 'outer'), 170, 500));
  const projInner = innerVertices.map((v, i) => project(transformVertex(v, i, 'inner'), 170, 500));
  const projCore = coreVertices.map((v, i) => project(transformVertex(v, i, 'core'), 170, 500));

  // Face Definitions
  const faceIndices = [
    [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], 
    [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1] 
  ];

  // Sort Faces (Painter's Algorithm)
  const facesWithDepth = faceIndices.map(indices => {
    const points = indices.map(i => projOuter[i]);
    const avgZ = (points[0].depth + points[1].depth + points[2].depth) / 3;
    return { indices, avgZ, points };
  });

  facesWithDepth.sort((a, b) => a.avgZ - b.avgZ);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      
      <svg
        viewBox="-300 -300 600 600"
        className="h-[100%] w-auto z-10"
        xmlns="http://www.w3.org/2000/svg"
        style={{ overflow: 'visible' }}
      >
        <defs>
            <radialGradient id="prismGlow" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor={theme.core} stopOpacity="0.4" />
                <stop offset="100%" stopColor={theme.glow} stopOpacity="0" />
            </radialGradient>
            
            <linearGradient id="glassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="white" stopOpacity="0.3" />
                <stop offset="40%" stopColor="white" stopOpacity="0.05" />
                <stop offset="60%" stopColor="white" stopOpacity="0" />
                <stop offset="100%" stopColor={theme.stroke} stopOpacity="0.1" />
            </linearGradient>

            <filter id="softBloom">
                <feGaussianBlur stdDeviation="6" result="coloredBlur"/>
                <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                </feMerge>
            </filter>
        </defs>

        {/* 1. Background Aura (Pulses with score) */}
        <circle 
            r={120 + percentage * 0.5} 
            fill={theme.glow} 
            opacity={0.1 + (percentage / 300)} 
            filter="blur(50px)"
        />

        {/* 2. RENDER CRYSTAL FACES */}
        <g filter="url(#softBloom)">
            {facesWithDepth.map((face, i) => {
                const { points } = face;
                const pathData = `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y} L ${points[2].x} ${points[2].y} Z`;
                
                // Transparency Logic
                // Higher score = More transparent (Clearer crystal)
                // Lower score = More opaque (Stone-like)
                const isBack = face.avgZ < 0;
                const baseOpacity = isCritical ? 0.95 : Math.max(0.1, 0.4 - (percentage / 300));
                const finalOpacity = isBack ? baseOpacity * 0.8 : baseOpacity;

                return (
                    <path
                        key={i}
                        d={pathData}
                        fill={isCritical ? '#334155' : 'url(#glassSheen)'}
                        fillOpacity={finalOpacity}
                        stroke={theme.stroke}
                        strokeWidth={isCritical ? 1.5 : 0.75}
                        strokeOpacity={isCritical ? 0.8 : 0.6}
                        strokeLinejoin="round"
                    />
                );
            })}
        </g>

        {/* 3. COMPLEX INTERNAL REFLECTIONS */}
        {/* Only visible if not critical (critical is opaque stone) */}
        {!isCritical && (
            <g>
                {/* Inner Crystal Wireframe */}
                {faceIndices.map((indices, i) => {
                    const p = indices.map(idx => projInner[idx]);
                    return (
                        <path 
                            key={`in-${i}`}
                            d={`M ${p[0].x} ${p[0].y} L ${p[1].x} ${p[1].y} L ${p[2].x} ${p[2].y} Z`}
                            fill="none"
                            stroke={theme.stroke}
                            strokeWidth="0.5"
                            strokeOpacity={0.1 + (percentage/200)} // More visible at high score
                        />
                    );
                })}

                {/* Connecting Light Beams (Outer to Inner) */}
                {baseVertices.map((_, i) => (
                    <line
                        key={`beam-${i}`}
                        x1={projOuter[i].x} y1={projOuter[i].y}
                        x2={projInner[i].x} y2={projInner[i].y}
                        stroke="white"
                        strokeWidth="0.5"
                        strokeOpacity={percentage / 400}
                    />
                ))}

                {/* Core Energy Point (The Soul) */}
                {faceIndices.map((indices, i) => {
                     const p = indices.map(idx => projCore[idx]);
                     return (
                         <path 
                            key={`core-${i}`}
                            d={`M ${p[0].x} ${p[0].y} L ${p[1].x} ${p[1].y} L ${p[2].x} ${p[2].y} Z`}
                            fill={theme.core}
                            fillOpacity={0.3}
                            stroke="none"
                         />
                     );
                })}
            </g>
        )}

        {/* 4. CRITICAL STATE CRACKS */}
        {isCritical && (
            <g stroke="#0f172a" strokeWidth="1.5" opacity="0.7">
                <path d={`M ${projOuter[0].x} ${projOuter[0].y} L ${projOuter[2].x * 0.8} ${projOuter[2].y * 0.8}`} />
                <path d={`M ${projOuter[5].x} ${projOuter[5].y} L ${projOuter[3].x * 0.7} ${projOuter[3].y * 0.7}`} />
            </g>
        )}

      </svg>
    </div>
  );
};

export default CrystalPrism;