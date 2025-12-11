import React, { useEffect, useRef, useMemo } from 'react';

interface TreeProps {
  percentage: number; // 0 to 100
}

// --- 3D MATH TYPES ---
interface Point3D { x: number; y: number; z: number; }
interface Branch3D { 
  start: Point3D; 
  end: Point3D; 
  thickness: number; 
  depth: number;
  id: string;
}
interface Particle3D {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; maxLife: number;
  size: number;
  color: string;
}

// --- CONSTANTS ---
const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 600;
const PERSPECTIVE = 800;

const TreeOfLife: React.FC<TreeProps> = ({ percentage }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const rotationRef = useRef<number>(0);
  const particlesRef = useRef<Particle3D[]>([]);
  
  // --- CONFIGURATION ---
  const isDead = percentage < 25;
  const isGolden = percentage >= 80;
  
  // Theme Extraction
  const theme = useMemo(() => {
    if (isDead) return { trunk: '#475569', tip: '#94a3b8', leaf: '#cbd5e1', bgGlow: '#0f172a' };
    if (isGolden) return { trunk: '#d97706', tip: '#fcd34d', leaf: '#ffffff', bgGlow: '#fbbf24' };
    // Healthy (Green)
    return { trunk: '#14532d', tip: '#4ade80', leaf: '#86efac', bgGlow: '#059669' };
  }, [isDead, isGolden]);

  // --- 3D FRACTAL GENERATOR ---
  const treeGeometry = useMemo(() => {
    const branches: Branch3D[] = [];
    
    // Growth parameters based on score
    // Dead: Depth 5, messy angles. Golden: Depth 9, perfect symmetry.
    const maxDepth = Math.floor(5 + (percentage / 100) * 4); // 5 to 9
    const baseLen = 100 + (percentage * 0.5);
    const spreadBase = isDead ? 0.8 : 0.5; // Dead trees look more chaotic/spready
    
    const generateBranch = (
      start: Point3D, 
      len: number, 
      pitch: number, // Vertical angle (0 is up)
      yaw: number,   // Horizontal rotation
      depth: number
    ) => {
      if (depth <= 0) return;

      // Calculate End Point using Spherical Coordinates
      // y is up (inverted for screen later), x/z are horizontal plane
      const projectedLen = len * Math.cos(pitch);
      const end: Point3D = {
        x: start.x + projectedLen * Math.sin(yaw),
        y: start.y - len * Math.sin(Math.abs(pitch - Math.PI/2)), // Simple pitch mapping
        z: start.z + projectedLen * Math.cos(yaw)
      };

      branches.push({
        start, end,
        thickness: depth * (isGolden ? 1.2 : 1),
        depth,
        id: `${depth}-${start.x.toFixed(2)}`
      });

      // Recursion
      const nextLen = len * 0.72;
      const branchCount = 2; 
      // More spread as we go up
      const yawSpread = spreadBase + (0.1 * (maxDepth - depth)); 
      const pitchSpread = 0.4;

      for (let i = 0; i < branchCount; i++) {
        // Distribute branches around the current vector
        const yawOffset = (i === 0 ? 1 : -1) * yawSpread;
        // Add some noise for realism
        const noise = (Math.sin(depth * 123.45 + i) * 0.1) * (isDead ? 2 : 0.5); 
        
        generateBranch(
          end, 
          nextLen, 
          pitch + pitchSpread + noise, 
          yaw + yawOffset + rotationRef.current + noise, // Add noise to yaw
          depth - 1
        );
      }
    };

    // Trunk Start
    generateBranch({ x: 0, y: 250, z: 0 }, baseLen, 0, 0, maxDepth);
    return branches;
  }, [percentage, isDead, isGolden]); // Re-generate only when score changes significantly to affect geometry

  // --- ANIMATION LOOP ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Helper: Rotate point around Y axis
    const rotateY = (p: Point3D, angle: number): Point3D => ({
      x: p.x * Math.cos(angle) - p.z * Math.sin(angle),
      y: p.y,
      z: p.x * Math.sin(angle) + p.z * Math.cos(angle)
    });

    // Helper: Project 3D to 2D
    const project = (p: Point3D): { x: number; y: number; scale: number; z: number } => {
      const scale = PERSPECTIVE / (PERSPECTIVE + p.z + 400); // Camera offset Z
      return {
        x: p.x * scale + CANVAS_WIDTH / 2,
        y: p.y * scale + CANVAS_HEIGHT / 2,
        scale,
        z: p.z
      };
    };

    const animate = (time: number) => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // 1. Update Rotation
      const rotSpeed = isDead ? 0.001 : 0.003 + (percentage / 10000);
      rotationRef.current += rotSpeed;
      
      // 2. Process Tree Segments
      // We map the static geometry to dynamic projected segments
      const renderList = treeGeometry.map(b => {
        // Apply rotation
        const rStart = rotateY(b.start, rotationRef.current);
        const rEnd = rotateY(b.end, rotationRef.current);
        
        // Project
        const pStart = project(rStart);
        const pEnd = project(rEnd);

        // Average Z for sorting
        const avgZ = (rStart.z + rEnd.z) / 2;

        return { ...b, pStart, pEnd, avgZ };
      });

      // 3. Sort by Depth (Painter's Algorithm: Draw back to front)
      renderList.sort((a, b) => b.avgZ - a.avgZ);

      // 4. Draw Segments
      renderList.forEach(seg => {
        const { pStart, pEnd, avgZ, depth, thickness } = seg;
        
        // Fade out distant branches
        const depthAlpha = Math.max(0.1, 1 - (avgZ + 200) / 800);
        const isTip = depth === 1;

        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pEnd.x, pEnd.y);
        
        // Styling
        ctx.lineCap = 'round';
        ctx.lineWidth = thickness * pStart.scale;
        
        // Gradient stroke based on depth
        const color = isTip ? theme.tip : theme.trunk;
        ctx.strokeStyle = color;
        ctx.globalAlpha = depthAlpha * (isGolden ? 0.8 : 1);
        
        // Shadow/Glow
        if (isGolden) {
             ctx.shadowBlur = 10;
             ctx.shadowColor = theme.bgGlow;
        } else {
             ctx.shadowBlur = 0;
        }

        ctx.stroke();

        // 5. Draw Leaves / Energy Points at tips
        if (isTip && !isDead) {
            const leafSize = (isGolden ? 4 : 2.5) * pEnd.scale;
            ctx.beginPath();
            ctx.arc(pEnd.x, pEnd.y, leafSize, 0, Math.PI * 2);
            ctx.fillStyle = theme.leaf;
            ctx.globalAlpha = depthAlpha;
            ctx.fill();
            
            // Randomly spawn particle from tips
            if (Math.random() < (percentage / 2000)) {
                particlesRef.current.push({
                    x: seg.end.x, y: seg.end.y, z: seg.end.z,
                    vx: (Math.random() - 0.5) * 1,
                    vy: isGolden ? -1 - Math.random() : -0.5, // Float up
                    vz: (Math.random() - 0.5) * 1,
                    life: 100, maxLife: 100,
                    size: Math.random() * 2,
                    color: theme.leaf
                });
            }
        }
      });
      
      // Reset Alpha
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // 6. Particle System (Ash or Spirit)
      // Dead state: spawn ash from random top positions
      if (isDead && Math.random() < 0.2) {
         particlesRef.current.push({
            x: (Math.random() - 0.5) * 300, y: -200, z: (Math.random() - 0.5) * 300,
            vx: (Math.random() - 0.5) * 0.5,
            vy: 1 + Math.random(), // Fall down
            vz: (Math.random() - 0.5) * 0.5,
            life: 150, maxLife: 150,
            size: 1 + Math.random(),
            color: '#64748b'
         });
      }

      // Update & Draw Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.life--;
          
          // Move in 3D
          p.x += p.vx;
          p.y += p.vy;
          p.z += p.vz;
          
          // Rotate particle position with the world
          const pRot = rotateY({x: p.x, y: p.y, z: p.z}, rotationRef.current);
          const proj = project(pRot);

          if (p.life <= 0 || proj.y > CANVAS_HEIGHT + 50 || proj.y < -50) {
              particlesRef.current.splice(i, 1);
              continue;
          }

          // Draw
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, p.size * proj.scale, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.life / p.maxLife;
          ctx.fill();
      }

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [treeGeometry, percentage, isDead, isGolden, theme]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      
      {/* Dynamic Background Glow */}
      <div 
        className="absolute inset-0 transition-opacity duration-1000 pointer-events-none"
        style={{
            background: `radial-gradient(circle at center, ${theme.bgGlow} 0%, transparent 70%)`,
            opacity: percentage / 200 // Max 0.5 opacity
        }}
      />
      
      {/* Ground Reflection Hint */}
      <div 
         className="absolute bottom-10 w-[200px] h-[20px] rounded-[100%] blur-xl transition-colors duration-500"
         style={{ backgroundColor: theme.bgGlow, opacity: 0.3 }}
      />

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="relative z-10 w-full h-full object-contain"
      />
      
      {/* Overlay Vignette for Cinematic feel */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(2,6,23,0.3)_100%)] pointer-events-none" />
    </div>
  );
};

export default TreeOfLife;