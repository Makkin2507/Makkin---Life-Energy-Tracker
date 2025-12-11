import React, { useEffect, useRef, useMemo } from 'react';

interface EnergyCoreProps {
  percentage: number; // 0 to 100
}

// --- CONSTANTS ---
const CANVAS_SIZE = 600;

interface Particle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  color: string;
  z: number; // for pseudo-3D
}

const EnergyCore: React.FC<EnergyCoreProps> = ({ percentage }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  
  // Initialize particles once
  const particles = useRef<Particle[]>([]).current;
  const initialized = useRef(false);

  // --- THEME CALCULATION ---
  const theme = useMemo(() => {
    // 0-40: Deep Tech Blue (Dormant/Charging)
    if (percentage < 40) return { 
        core: '#60a5fa', // Blue 400
        innerGlow: '#2563eb', // Blue 600
        outerGlow: '#1e3a8a', // Blue 900
        particleBase: [100, 150, 255] 
    };
    // 40-80: Electric Cyan (Active)
    if (percentage < 80) return { 
        core: '#a5f3fc', // Cyan 200
        innerGlow: '#06b6d4', // Cyan 500
        outerGlow: '#164e63', // Cyan 900
        particleBase: [50, 220, 255] 
    };
    // 80-100: Divine Gold/White (Maximum)
    return { 
        core: '#ffffff', 
        innerGlow: '#f59e0b', // Amber 500
        outerGlow: '#78350f', // Amber 900
        particleBase: [255, 200, 100] 
    };
  }, [percentage]);

  // --- INITIALIZE PARTICLES ---
  useEffect(() => {
    if (!initialized.current) {
      const particleColors = ['#f472b6', '#34d399', '#facc15', '#60a5fa', '#a78bfa']; // Represents different life sections
      
      for (let i = 0; i < 150; i++) {
        particles.push({
          angle: Math.random() * Math.PI * 2,
          radius: 80 + Math.random() * 200, // Orbit distance
          speed: (Math.random() * 0.005 + 0.002) * (Math.random() > 0.5 ? 1 : -1),
          size: Math.random() * 2 + 0.5,
          color: particleColors[Math.floor(Math.random() * particleColors.length)],
          z: Math.random() * 2 - 1 // -1 to 1
        });
      }
      initialized.current = true;
    }
  }, []);

  // --- ANIMATION LOOP ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const centerX = CANVAS_SIZE / 2;
    const centerY = CANVAS_SIZE / 2;

    const animate = (timestamp: number) => {
      timeRef.current += 0.01 + (percentage / 5000); // Faster at higher energy
      const t = timeRef.current;
      
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      
      // Global Composite for glowing effect
      ctx.globalCompositeOperation = 'screen';

      // --- 1. CORE SPHERE ---
      const corePulse = Math.sin(t * 2) * 5;
      const coreRadius = 50 + (percentage / 100) * 40 + corePulse;
      
      // Deep Background Glow
      const bgGrad = ctx.createRadialGradient(centerX, centerY, coreRadius, centerX, centerY, 300);
      bgGrad.addColorStop(0, theme.outerGlow + '40'); // Hex + Alpha
      bgGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Inner Core Gradient
      const coreGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, coreRadius);
      coreGrad.addColorStop(0, theme.core); // Center bright
      coreGrad.addColorStop(0.4, theme.innerGlow); 
      coreGrad.addColorStop(0.8, theme.outerGlow); 
      coreGrad.addColorStop(1, 'transparent');

      ctx.beginPath();
      ctx.arc(centerX, centerY, coreRadius * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.fill();

      // --- 2. HOLOGRAPHIC RINGS (Gyroscope) ---
      ctx.lineWidth = 1 + (percentage / 100);
      const ringCount = 3;
      
      for (let i = 0; i < ringCount; i++) {
        ctx.beginPath();
        
        // Calculate dynamic rotation for rings
        const rotSpeed = t * (0.5 + i * 0.2);
        const radiusX = coreRadius * (1.5 + i * 0.3);
        const radiusY = coreRadius * (0.4 + Math.sin(t * 0.5) * 0.2); // Squeeze effect
        
        ctx.ellipse(
            centerX, 
            centerY, 
            radiusX, 
            radiusY, 
            rotSpeed + (i * Math.PI / 3), 
            0, 
            Math.PI * 2
        );
        
        ctx.strokeStyle = theme.innerGlow;
        ctx.globalAlpha = 0.3 + (Math.sin(t * 3 + i) * 0.1); // Pulse opacity
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // --- 3. ORBITING PARTICLES ---
      // Sort by Z for fake depth
      particles.forEach(p => {
        // Update
        p.angle += p.speed + (percentage * 0.0001 * Math.sign(p.speed));
        
        // Calculate Position (Ellipse Orbit)
        const orbitX = Math.cos(p.angle) * p.radius;
        const orbitY = Math.sin(p.angle) * (p.radius * 0.4); // Flattened view
        
        // Rotate the orbit plane slightly for 3D feel
        const tilt = Math.PI / 6; // 30 degrees
        const x = orbitX * Math.cos(tilt) - orbitY * Math.sin(tilt);
        const y = orbitX * Math.sin(tilt) + orbitY * Math.cos(tilt);
        
        // Render
        const distRatio = (200 + y) / 200; // Fake perspective scaling
        const size = p.size * distRatio;
        const alpha = Math.max(0.1, Math.min(1, (distRatio - 0.5) * 2));

        ctx.beginPath();
        ctx.arc(centerX + x, centerY + y, size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.fill();

        // Connector lines to core (only if close and high energy)
        if (percentage > 50 && Math.random() < 0.002) {
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(centerX + x, centerY + y);
            ctx.strokeStyle = theme.core;
            ctx.lineWidth = 0.5;
            ctx.globalAlpha = 0.1;
            ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;

      // --- 4. DATA STREAM RINGS (Outer tech UI) ---
      // Dashed subtle rings
      ctx.setLineDash([10, 20]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, 280, t * 0.1, t * 0.1 + Math.PI);
      ctx.strokeStyle = theme.outerGlow;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.1;
      ctx.stroke();
      ctx.setLineDash([]);


      // Loop
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [percentage, theme, particles]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        {/* CSS Overlay for Scanlines/Texture */}
        <div className="absolute inset-0 z-20 pointer-events-none opacity-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))]" style={{ backgroundSize: '100% 2px, 3px 100%' }}></div>
        
        <canvas 
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="z-10 w-full h-full object-contain filter drop-shadow-[0_0_20px_rgba(0,0,0,0.5)]"
        />
        
        {/* Vignette */}
        <div className="absolute inset-0 z-10 bg-[radial-gradient(circle_at_center,transparent_0%,#020617_80%)] pointer-events-none"></div>
    </div>
  );
};

export default EnergyCore;