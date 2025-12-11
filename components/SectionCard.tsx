import React, { ReactNode } from 'react';

interface SectionCardProps {
  title: string;
  score: number;
  maxScore: number;
  number: number;
  children: ReactNode;
}

const SectionCard: React.FC<SectionCardProps> = ({ title, score, maxScore, number, children }) => {
  const isComplete = score === maxScore;
  const isZero = score === 0;
  
  return (
    <div 
        className={`
            relative rounded-xl p-5 flex flex-col gap-4 transition-all duration-300 group
            ${isComplete 
                ? 'glass-panel-active' 
                : 'glass-panel hover:bg-slate-800/40 hover:border-white/10'
            }
        `}
    >
      {/* Header */}
      <div className="flex justify-between items-center pb-3 border-b border-white/5">
        <div className="flex items-center gap-3">
           <div className={`
               flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold font-rajdhani transition-colors
               ${isComplete 
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                  : 'bg-slate-800 text-slate-500 border border-white/5'
               }
           `}>
               {number.toString().padStart(2, '0')}
           </div>
           <h3 className="text-sm font-semibold text-slate-200 tracking-wider font-rajdhani uppercase group-hover:text-white transition-colors">
               {title}
           </h3>
        </div>
        
        {/* Score Display */}
        <div className="flex items-baseline gap-1">
            <span className={`text-xl font-bold font-rajdhani transition-all duration-300 ${isComplete ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]' : isZero ? 'text-slate-600' : 'text-blue-400'}`}>
              {score % 1 === 0 ? score : score.toFixed(1)}
            </span>
            <span className="text-slate-600 text-xs font-rajdhani font-medium">/{maxScore}</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-5 relative z-10 pt-1">
        {children}
      </div>

      {/* Completion Glow Accent */}
      {isComplete && (
          <div className="absolute inset-0 rounded-xl bg-gradient-to-tr from-emerald-500/5 to-transparent pointer-events-none"></div>
      )}
    </div>
  );
};

export default SectionCard;