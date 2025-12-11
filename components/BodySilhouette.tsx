import React, { useEffect, useRef, useMemo } from 'react';

interface BodyProps {
  percentage: number; // 0 to 100
}

// --- 3D MATH TYPES ---
interface Point3D { x: number; y: number; z: number; type: 'skin' | 'core' | 'joint'; }
interface ProjectedPoint { x: number; y: number; scale: number; z: number; visible: boolean; }

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 600;
const PERSPECTIVE = 1000; 

// --- GEOMETRY GENERATOR ---
const generateHumanoid = (): Point3D[] => {
  const points: Point3D[] = [];
  
  // Helper: Add spherical/cylindrical distribution
  const addSegment = (
      yStart: number, yEnd: number, 
      rStart: number, rEnd: number, 
      steps: number, segments: number, 
      xOff = 0, zOff = 0,
      muscleDefinition = 0 // 0 = none, 1 = some
  ) => {
      for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const y = yStart + (yEnd - yStart) * t;
          const r = rStart + (rEnd - rStart) * t;
          
          // Muscle/Fat Shape Curve
          // If muscleDefinition is 0, we keep it straight/soft.
          const shape = 1 + Math.sin(t * Math.PI) * (muscleDefinition * 0.1);
          const finalR = r * shape;

          for (let j = 0; j < segments; j++) {
              const theta = (j / segments) * Math.PI * 2;
              const jitter = 0.6; // Organic noise
              points.push({
                  x: xOff + Math.cos(theta) * finalR + (Math.random()-0.5)*jitter,
                  y: y,
                  z: zOff + Math.sin(theta) * finalR + (Math.random()-0.5)*jitter,
                  type: 'skin'
              });
          }
      }
  };

  // Helper: Add Core Node
  const addNode = (x: number, y: number, z: number) => {
      points.push({ x, y, z, type: 'joint' });
  };

  // --- ANATOMY DEFINITION: "Weak & Little Fat" ---
  
  // 1. HEAD (Y: -175 to -145)
  // Slightly forward head posture (tech neck) -> zOff: 5
  addSegment(-175, -145, 9, 8, 6, 12, 0, 5, 0); 
  addNode(0, -160, 5); // Brain

  // 2. NECK
  addSegment(-145, -135, 7, 9, 3, 10, 0, 4, 0);
  addNode(0, -140, 4); // Throat

  // 3. TORSO (Y: -135 to 0)
  // Structure: Narrower shoulders, wider belly, slumped chest.
  
  // Upper Chest / Shoulders (Narrower than athletic build)
  // y: -135 to -110. Radius 20 -> 21
  addSegment(-135, -110, 18, 20, 6, 16, 0, 0, 0); 
  
  // Belly / Abdomen (The "Little Fat" part)
  // y: -110 to -70. Radius expands significantly.
  // We add z-offset to push belly forward.
  addSegment(-110, -70, 20, 24, 8, 18, 0, 6, 0.2); 

  // Hips / Lower Belly
  // y: -70 to 0. Radius tapers back down but stays wide.
  addSegment(-70, 0, 24, 20, 8, 16, 0, 2, 0);

  addNode(0, -120, 0); // Heart
  addNode(0, -90, 8);  // Solar Plexus (pushed out by belly)
  addNode(0, -30, 2);  // Sacral

  // 4. ARMS (Thinner, less muscle definition)
  // Left Arm
  // Shoulder (-135) to Elbow (-85). Thin radius (6 -> 5).
  addSegment(-130, -85, 6, 5, 8, 8, -24, 2, 0); 
  // Elbow (-85) to Wrist (-40). 
  addSegment(-85, -40, 5, 4, 8, 7, -26, 8, 0); 
  
  addNode(-24, -130, 2); // L Shoulder
  addNode(-25, -85, 4);  // L Elbow
  addNode(-26, -40, 8);  // L Wrist

  // Right Arm
  addSegment(-130, -85, 6, 5, 8, 8, 24, 2, 0);
  addSegment(-85, -40, 5, 4, 8, 7, 26, 8, 0);
  
  addNode(24, -130, 2); // R Shoulder
  addNode(25, -85, 4);  // R Elbow
  addNode(26, -40, 8);  // R Wrist

  // 5. LEGS (Softer, less defined quads/calves)
  // Left Leg (Hip 0, Knee 75, Ankle 155)
  // Thigh: 0 to 75. Radius 10 -> 8 (Not muscular).
  addSegment(0, 75, 10, 8, 10, 11, -11, 0, 0); 
  // Calf: 75 to 155. Radius 8 -> 5.
  addSegment(75, 155, 7.5, 5, 10, 9, -11, -2, 0.1); 
  
  addNode(-11, 0, 0);   // L Hip
  addNode(-11, 75, 1);  // L Knee
  addNode(-11, 155, 0); // L Ankle

  // Right Leg
  addSegment(0, 75, 10, 8, 10, 11, 11, 0, 0);
  addSegment(75, 155, 7.5, 5, 10, 9, 11, -2, 0.1);
  
  addNode(11, 0, 0);   // R Hip
  addNode(11, 75, 1);  // R Knee
  addNode(11, 155, 0); // R Ankle

  return points;
};

const BodySilhouette: React.FC<BodyProps> = ({ percentage }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const rotationRef = useRef<number>(0);
  const scanYRef = useRef<number>(200); // Start from bottom
  
  // Memoize geometry so we don't regenerate it every frame
  const geometry = useMemo(() => generateHumanoid(), []);

  // --- THEME ---
  const getTheme = (pct: number) => {
      if (pct < 30) return { r: 239, g: 68, b: 68 }; // Red
      if (pct < 70) return { r: 59, g: 130, b: 246 }; // Blue
      return { r: 245, g: 158, b: 11 }; // Gold
  };
  const themeRGB = getTheme(percentage);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // Animation Loop
    const animate = (time: number) => {
      // 1. Update State
      rotationRef.current += 0.003; // Slower rotation for heavier feel
      
      // Scanner movement (Bottom to Top)
      scanYRef.current -= 1.2; 
      if (scanYRef.current < -220) scanYRef.current = 200;

      // Fill Level
      const fillHeight = 160 - (percentage / 100) * 340;

      // 2. Clear & Config
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // Center
      const cx = CANVAS_WIDTH / 2;
      const cy = CANVAS_HEIGHT / 2 + 20;

      // 3. Project Points
      const projected: (ProjectedPoint & { original: Point3D })[] = [];
      const sinR = Math.sin(rotationRef.current);
      const cosR = Math.cos(rotationRef.current);

      geometry.forEach(p => {
        // Rotate Y
        const x = p.x * cosR - p.z * sinR;
        const z = p.x * sinR + p.z * cosR;
        const y = p.y;

        // Perspective
        const zOffset = z + 400; 
        const scale = PERSPECTIVE / (PERSPECTIVE + zOffset);

        projected.push({
            x: cx + x * scale * 1.8, 
            y: cy + y * scale * 1.8,
            z: z,
            scale: scale,
            visible: true,
            original: p
        });
      });

      // Sort by Z
      projected.sort((a, b) => b.z - a.z);

      // 4. Draw
      const drawPoint = (p: typeof projected[0]) => {
          // Status
          const isFilled = p.original.y >= fillHeight;
          const isScanning = Math.abs(p.original.y - scanYRef.current) < 15;
          const isNode = p.original.type === 'joint';

          // Color calculation
          let r = themeRGB.r, g = themeRGB.g, b = themeRGB.b;
          let alpha = 1;
          let size = 1.3 * p.scale;

          if (isScanning) {
              r = 255; g = 255; b = 255;
              alpha = 1;
              size *= 1.8; 
          } else if (isFilled) {
              // Filled State
              alpha = 0.6 + Math.sin(time * 0.005 + p.y * 0.1) * 0.2;
              if (isNode) {
                  r = 255; g = 255; b = 255;
                  size *= 2.0;
                  alpha = 0.9;
              }
          } else {
              // Empty State
              r = 71; g = 85; b = 105; // Slate 600
              alpha = 0.15;
              if (isNode) alpha = 0.3;
          }
          
          // Distance fade
          const distFade = Math.max(0.2, (p.scale - 0.5) * 2); 
          alpha *= distFade;

          if (isFilled && Math.random() > 0.85) {
             ctx.beginPath();
             ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
             ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
             ctx.fill();
             
             // Occasional Sparkle
             if (isScanning || (isNode && isFilled)) {
                 ctx.shadowBlur = isScanning ? 12 : 8;
                 ctx.shadowColor = isScanning ? 'white' : `rgb(${r},${g},${b})`;
                 ctx.fillStyle = isScanning ? 'white' : `rgba(${r},${g},${b},1)`;
                 ctx.fill();
                 ctx.shadowBlur = 0;
             }
          } else {
             ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
             
             if (isScanning) {
                 ctx.beginPath();
                 ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
                 ctx.fill();
                 ctx.shadowBlur = 8;
                 ctx.shadowColor = 'white';
                 ctx.fill();
                 ctx.shadowBlur = 0;
             } else {
                 ctx.fillRect(p.x, p.y, size, size);
             }
          }
      };

      // Pass 1: Neural Connections (Structure)
      ctx.lineWidth = 0.5;
      for (let i = 0; i < projected.length; i+=2) {
          const p1 = projected[i];
          if (p1.original.y < fillHeight) continue; // Don't connect empty top
          
          const neighborIdx = Math.floor(i + 1 + Math.random() * 4);
          if (neighborIdx < projected.length) {
              const p2 = projected[neighborIdx];
              const dx = p1.x - p2.x;
              const dy = p1.y - p2.y;
              const distSq = dx*dx + dy*dy;
              
              if (distSq < 800) { 
                  const isScanLine = Math.abs(p1.original.y - scanYRef.current) < 15;
                  const alpha = isScanLine ? 0.3 : 0.08;
                  const color = isScanLine ? '255,255,255' : `${themeRGB.r},${themeRGB.g},${themeRGB.b}`;
                  
                  ctx.beginPath();
                  ctx.strokeStyle = `rgba(${color},${alpha})`;
                  ctx.moveTo(p1.x, p1.y);
                  ctx.lineTo(p2.x, p2.y);
                  ctx.stroke();
              }
          }
      }

      // Pass 2: Points
      projected.forEach(drawPoint);

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [percentage, geometry, themeRGB]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <canvas 
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="z-10 w-full h-full object-contain"
        />
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(15,23,42,0.4)_0%,rgba(2,6,23,0)_70%)]"></div>
    </div>
  );
};

export default BodySilhouette;