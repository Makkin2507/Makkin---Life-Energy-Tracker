import React, { useEffect, useRef, useMemo } from 'react';

interface LegoStructureProps {
  percentage: number; // 0 to 100
}

interface Block {
  x: number;
  y: number;
  z: number;
  id: number;
  color: string; // Hex color
  delay: number;
}

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 600;

// Standard Lego Palette
const LEGO_COLORS = [
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#f59e0b', // Yellow
  '#10b981', // Green
  '#f8fafc', // White
  '#1e293b', // Black/Dark Grey
];

const LegoZStructure: React.FC<LegoStructureProps> = ({ percentage }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  
  // --- GENERATE VOXEL "M" SHAPE ---
  const blocks = useMemo(() => {
    const b: Block[] = [];
    let idCounter = 0;

    // Helper to add a block
    const addBlock = (x: number, y: number, z: number) => {
      // Pick a random color, but maybe biased by position for style? 
      // Nah, random lego mix looks best.
      const color = LEGO_COLORS[Math.floor(Math.random() * LEGO_COLORS.length)];
      b.push({
        x, y, z,
        id: idCounter++,
        color,
        delay: Math.random() * 2
      });
    };

    // M Shape Geometry
    // Height: 0 to 13 (14 high)
    // Width: 0 to 12 (13 wide)
    // Depth: 0 to 1 (2 deep) for 3D chunkiness
    
    const depth = 2;

    for (let z = 0; z < depth; z++) {
        // Left Leg (x=0,1,2)
        for (let y = 0; y < 14; y++) {
            addBlock(0, y, z);
            addBlock(1, y, z);
            addBlock(2, y, z);
        }

        // Right Leg (x=10,11,12)
        for (let y = 0; y < 14; y++) {
            addBlock(10, y, z);
            addBlock(11, y, z);
            addBlock(12, y, z);
        }

        // V-Shape (Connecting legs)
        // Descending from y=12 down to y=4
        
        // Left Diagonal
        addBlock(3, 11, z); addBlock(3, 10, z);
        addBlock(4, 9, z);  addBlock(4, 8, z);
        addBlock(5, 7, z);  addBlock(5, 6, z);

        // Center Point
        addBlock(6, 5, z);  addBlock(6, 4, z);

        // Right Diagonal
        addBlock(7, 7, z);  addBlock(7, 6, z);
        addBlock(8, 9, z);  addBlock(8, 8, z);
        addBlock(9, 11, z); addBlock(9, 10, z);
    }

    // Sort for Painter's Algorithm (Isometric)
    b.sort((blockA, blockB) => {
        // Simple depth sort: X+Y+Z roughly
        // But for our specific projection, we want to draw back-to-front.
        // Back is smaller X, smaller Z, smaller Y.
        const scoreA = blockA.x + blockA.y + blockA.z;
        const scoreB = blockB.x + blockB.y + blockB.z;
        return scoreA - scoreB;
    });

    return b;
  }, []);

  // --- SORT BY HEIGHT FOR ANIMATION FILL ---
  const activationOrder = useMemo(() => {
      return [...blocks].sort((a, b) => {
          if (a.y !== b.y) return a.y - b.y; // Lower Y (0) first
          return a.id - b.id;
      });
  }, [blocks]);

  // --- ANIMATION LOOP ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = () => {
      timeRef.current += 0.03;
      const t = timeRef.current;
      
      // Canvas Setup
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // Isometric Projection Helper
      // We adjust the angle to be more "frontal" (less top-down)
      // Standard Iso is 30 deg. We'll use 22 deg.
      
      const scale = 24; // Slight scale up
      const isoAngle = Math.PI / 8; // 22.5 degrees (Flatter angle)
      const cosA = Math.cos(isoAngle);
      const sinA = Math.sin(isoAngle);
      
      const centerX = CANVAS_WIDTH / 2;
      const centerY = CANVAS_HEIGHT / 2 + 140; // Push down to center vertically (Y goes up in logic)
      
      // Center of the structure in voxel coords
      const centerGridX = 6;
      const centerGridZ = 0.5;

      const project = (bx: number, by: number, bz: number) => {
          // Center coordinates relative to the "M" mass
          const dx = bx - centerGridX;
          const dz = bz - centerGridZ;
          
          const x = (dx - dz) * scale * cosA + centerX;
          const y = (dx + dz) * scale * sinA - (by * scale) + centerY;
          return { x, y };
      };

      // Determine active blocks count
      const totalBlocks = blocks.length;
      const activeCount = Math.floor(totalBlocks * (percentage / 100));
      const activeSet = new Set(activationOrder.slice(0, activeCount).map(b => b.id));

      // Draw Blocks
      blocks.forEach((block) => {
          const isActive = activeSet.has(block.id);
          
          // Animate position (bounce) if active
          let hoverY = 0;
          if (isActive) {
              hoverY = Math.sin(t + block.x * 0.5 + block.y * 0.5) * 0.1;
          }

          const { x, y } = project(block.x, block.y + hoverY, block.z);
          
          // Block Dimensions in Screen Space
          // Adjust stud perspective based on angle
          
          // Isometric Offsets
          const dx = scale * cosA;
          const dy = scale * sinA;
          
          // Refined Drawing Logic for cleaner Iso blocks
          const drawCube = (px: number, py: number, color: string, active: boolean) => {
              const hexToRgb = (hex: string) => {
                 const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
                 return result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : [255, 255, 255];
              };
              
              // Colors
              let topColor, sideColorL, sideColorR, studColor;

              if (active) {
                 topColor = color; 
                 const rgb = hexToRgb(color);
                 sideColorL = `rgb(${rgb[0]*0.85}, ${rgb[1]*0.85}, ${rgb[2]*0.85})`;
                 sideColorR = `rgb(${rgb[0]*0.65}, ${rgb[1]*0.65}, ${rgb[2]*0.65})`;
                 studColor = sideColorL;
              } else {
                 topColor = `rgba(51, 65, 85, 0.4)`;
                 sideColorL = `rgba(30, 41, 59, 0.4)`;
                 sideColorR = `rgba(15, 23, 42, 0.4)`;
                 studColor = `rgba(71, 85, 105, 0.4)`;
              }
              
              const ctxColor = (c: string) => { ctx.fillStyle = c; ctx.strokeStyle = c; };

              // 1. TOP FACE
              // The "top" in iso is a diamond. 
              // Center of top face is (px, py - scale)
              // Points: Top, Right, Bottom, Left
              const topCenterY = py - scale;
              
              ctx.beginPath();
              ctx.moveTo(px, topCenterY); // Bottom point of top face
              ctx.lineTo(px + dx, topCenterY - dy); // Right
              ctx.lineTo(px, topCenterY - 2 * dy); // Top
              ctx.lineTo(px - dx, topCenterY - dy); // Left
              ctx.closePath();
              ctxColor(topColor);
              ctx.fill();
              if (!active) ctx.stroke(); 

              // 2. RIGHT FACE
              ctx.beginPath();
              ctx.moveTo(px, topCenterY);
              ctx.lineTo(px + dx, topCenterY - dy);
              ctx.lineTo(px + dx, topCenterY - dy + scale);
              ctx.lineTo(px, topCenterY + scale);
              ctx.closePath();
              ctxColor(sideColorR);
              ctx.fill();
              if (!active) ctx.stroke();

              // 3. LEFT FACE
              ctx.beginPath();
              ctx.moveTo(px, topCenterY);
              ctx.lineTo(px - dx, topCenterY - dy);
              ctx.lineTo(px - dx, topCenterY - dy + scale);
              ctx.lineTo(px, topCenterY + scale);
              ctx.closePath();
              ctxColor(sideColorL);
              ctx.fill();
              if (!active) ctx.stroke();

              // 4. STUDS
              // Center of top face is (px, topCenterY - dy)
              const studX = px;
              const studY = topCenterY - dy;
              
              // Stud dimensions need to match perspective
              const studW = dx * 0.65;
              const studH = dy * 0.65;
              const studHeight = scale * 0.15; // Stud pop-up height

              ctx.beginPath();
              // Side of stud (Rectangle + Arc)
              ctx.ellipse(studX, studY, studW, studH, 0, 0, Math.PI, false); // Bottom arc
              ctx.lineTo(studX + studW, studY - studHeight); // Up right
              ctx.ellipse(studX, studY - studHeight, studW, studH, 0, 0, Math.PI, true); // Top arc
              ctx.lineTo(studX - studW, studY); // Down left
              ctxColor(active ? sideColorL : studColor);
              ctx.fill();

              // Top of stud
              ctx.beginPath();
              ctx.ellipse(studX, studY - studHeight, studW, studH, 0, 0, Math.PI * 2);
              ctxColor(active ? topColor : studColor);
              ctx.fill();
              
              // Gloss
              if (active) {
                ctx.beginPath();
                ctx.ellipse(studX - 2, studY - studHeight - 2, studW * 0.3, studH * 0.3, 0, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255,255,255,0.4)';
                ctx.fill();
              }
          };

          drawCube(x, y, block.color, isActive);
      });

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [percentage, blocks, activationOrder]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        {/* Background Atmosphere */}
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(30,41,59,0.3)_0%,rgba(2,6,23,0.8)_100%)]"></div>
        
        {/* Floating Particles Overlay */}
        <div className="absolute inset-0 z-10 pointer-events-none mix-blend-screen opacity-50">
             <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
             <div className="absolute top-3/4 left-3/4 w-1 h-1 bg-red-400 rounded-full animate-pulse delay-75"></div>
             <div className="absolute top-1/2 left-1/3 w-3 h-3 bg-yellow-400 rounded-full animate-pulse delay-150 blur-sm"></div>
        </div>

        <canvas 
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="z-20 w-full h-full object-contain filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]"
        />
        
        {/* Scanlines Overlay */}
        <div className="absolute inset-0 z-30 pointer-events-none opacity-20 bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,0,0,0.4)_50%)] bg-[length:100%_4px]"></div>
    </div>
  );
};

export default LegoZStructure;