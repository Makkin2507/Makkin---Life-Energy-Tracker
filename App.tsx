import React, { useState, useEffect, useMemo } from 'react';
import SolarOrb from './components/SolarOrb';
import SectionCard from './components/SectionCard';
import { 
  AppState, 
  DEFAULT_STATE, 
  MealQuality, 
  DrinkQuality, 
  SleepTiming, 
  Intensity, 
  QualityLevel, 
  PlanQuality,
  LearningLevel
} from './types';
import { 
  calculateSleepScore,
  calculateFoodDrinkScore,
  calculateSportScore,
  calculateStressScore,
  calculateNatureScore,
  calculateLearningScore,
  calculateSocialScore,
  calculatePlanScore,
  calculateRealityScore,
  calculateTotalScore,
  getGradeName
} from './utils/scoring';

declare global {
  interface Window {
    jspdf: any;
    electronAPI?: {
      loadState: (filename: string) => Promise<any>;
      saveState: (filename: string, state: any) => Promise<boolean>;
    };
  }
}

// --- STORAGE UTILS ---
const STORAGE_PREFIX = 'lifeEnergy_';
const getStorageKey = (date: string) => `${STORAGE_PREFIX}${date}`;
const getFilename = (date: string) => `${date}.json`;

const loadStateForDate = async (date: string): Promise<AppState> => {
  try {
    if (window.electronAPI) {
      const saved = await window.electronAPI.loadState(getFilename(date));
      if (saved) return saved;
    } else {
      const saved = localStorage.getItem(getStorageKey(date));
      if (saved) return JSON.parse(saved);
    }
  } catch (e) { console.error(e); }
  return { ...DEFAULT_STATE, date: date };
};

const saveStateForDate = async (date: string, state: AppState) => {
  try {
    if (window.electronAPI) {
      await window.electronAPI.saveState(getFilename(date), state);
    } else {
      localStorage.setItem(getStorageKey(date), JSON.stringify(state));
    }
  } catch (e) { console.error(e); }
};

// --- REUSABLE UI COMPONENTS ---

const Label: React.FC<{ children: React.ReactNode }> = ({children}) => (
  <label className="text-slate-500 text-[10px] font-rajdhani font-bold uppercase tracking-widest mb-1.5 block pl-0.5">{children}</label>
);

const ButtonGroup = <T extends string | number>({ 
  options, 
  value, 
  onChange, 
  labels,
  disabled = false
}: { 
  options: T[], 
  value: T, 
  onChange: (val: T) => void,
  labels?: Record<string, string>,
  disabled?: boolean
}) => (
  <div className={`flex bg-slate-950/40 p-1 rounded-lg border border-white/5 ${disabled ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
    {options.map((opt) => {
        const isActive = value === opt;
        const strOpt = String(opt);
        
        // Base Style
        let colorClass = isActive 
            ? 'bg-slate-700 text-white shadow-sm border-white/10' 
            : 'text-slate-500 hover:text-slate-300 hover:bg-white/5 border-transparent';

        // Semantic Colors for Active State
        if (isActive) {
            if (['BAD', 'NOTHING'].includes(strOpt)) colorClass = 'bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(248,113,113,0.1)]';
            else if (['GOOD', 'VERY_GOOD', 'HEALTHY', 'INTENSE', 'TOO_MUCH'].includes(strOpt)) colorClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(52,211,153,0.1)]';
            else if (['NORMAL', 'MODERATE', 'LITTLE', 'IN_TIME'].includes(strOpt)) colorClass = 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-[0_0_10px_rgba(96,165,250,0.1)]';
            else if (['LATE'].includes(strOpt)) colorClass = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
        }

        return (
          <button
            key={String(opt)}
            onClick={() => !disabled && onChange(opt)}
            disabled={disabled}
            className={`
                flex-1 text-[11px] py-2.5 rounded-md transition-all duration-200 font-semibold tracking-wide border
                ${colorClass}
            `}
          >
            {labels ? labels[String(opt)] : String(opt)}
          </button>
        );
    })}
  </div>
);

const RangeInput = ({ 
    value, min, max, step, onChange, 
    colorClass = "text-blue-500", 
    disabled = false 
}: { 
    value: number, min: number, max: number, step: number, onChange: (val: number) => void, 
    colorClass?: string, disabled?: boolean 
}) => {
    const percentage = ((value - min) / (max - min)) * 100;
    
    // Convert Tailwind text color to CSS color for gradient
    let colorHex = '#3b82f6'; // blue-500
    if (colorClass.includes('emerald')) colorHex = '#10b981';
    if (colorClass.includes('rose')) colorHex = '#f43f5e';
    if (colorClass.includes('amber')) colorHex = '#f59e0b';
    if (colorClass.includes('green')) colorHex = '#22c55e';

    return (
        <div className={`relative h-6 flex items-center group select-none mt-2 mb-1 ${disabled ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
            <input 
                type="range" min={min} max={max} step={step}
                value={value} 
                onChange={(e) => !disabled && onChange(parseFloat(e.target.value))}
                disabled={disabled}
                className="w-full z-20 opacity-0 cursor-pointer absolute inset-0" 
            />
            {/* Track Background */}
            <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden relative">
                {/* Active Track */}
                <div 
                    className="absolute top-0 left-0 h-full transition-all duration-150 ease-out" 
                    style={{ width: `${percentage}%`, background: colorHex, boxShadow: `0 0 10px ${colorHex}` }}
                ></div>
            </div>
            {/* Thumb */}
            <div 
                className={`absolute w-3 h-3 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)] pointer-events-none transition-all duration-150 z-10`}
                style={{ left: `calc(${percentage}% - 6px)` }}
            >
                <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full border border-white/20 opacity-0 group-hover:opacity-100 transition-opacity`}></div>
            </div>
            
            {/* Floating Value Indicator */}
            <div className={`absolute right-0 -top-6 text-[11px] font-rajdhani font-bold ${colorClass.replace('text-', 'text-opacity-90 text-')}`}>
                {value}
            </div>
        </div>
    );
};

const Toggle = ({ checked, onChange, label, disabled = false }: { checked: boolean, onChange: (c: boolean) => void, label: string, disabled?: boolean }) => (
    <div 
        onClick={() => !disabled && onChange(!checked)}
        className={`
            cursor-pointer flex items-center justify-between p-3 rounded-lg border transition-all duration-300
            ${checked 
                ? 'bg-blue-500/5 border-blue-500/30' 
                : 'bg-slate-900/20 border-white/5 hover:border-white/10'
            }
            ${disabled ? 'opacity-50 pointer-events-none grayscale' : ''}
        `}
    >
        <span className={`text-[11px] font-medium tracking-wide transition-colors ${checked ? 'text-blue-200' : 'text-slate-500'}`}>{label}</span>
        
        {/* Switch Graphic */}
        <div className={`w-8 h-4 rounded-full relative transition-colors duration-300 ${checked ? 'bg-blue-600' : 'bg-slate-700'}`}>
            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow-sm transition-all duration-300 ${checked ? 'left-4.5 translate-x-0' : 'left-0.5'}`}></div>
        </div>
    </div>
);

// --- MAIN APP ---

const App: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date().toISOString().split('T')[0]);
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  
  // Report State
  const [reportStartDate, setReportStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Effects
  useEffect(() => {
    const load = async () => {
      const loadedState = await loadStateForDate(currentDate);
      setState(loadedState);
    };
    load();
  }, [currentDate]);

  useEffect(() => {
    saveStateForDate(currentDate, state);
  }, [state, currentDate]);

  // Calculations
  const sleepScore = useMemo(() => calculateSleepScore(state.sleep), [state.sleep]);
  const foodScore = useMemo(() => calculateFoodDrinkScore(state.food, state.hydration), [state.food, state.hydration]);
  const sportScore = useMemo(() => calculateSportScore(state.sport), [state.sport]);
  const stressScore = useMemo(() => calculateStressScore(state.stress), [state.stress]);
  const natureScore = useMemo(() => calculateNatureScore(state.nature), [state.nature]);
  const learningScore = useMemo(() => calculateLearningScore(state.learning), [state.learning]);
  const socialScore = useMemo(() => calculateSocialScore(state.social), [state.social]);
  const planScore = useMemo(() => calculatePlanScore(state.plan), [state.plan]);
  const realityScore = useMemo(() => calculateRealityScore(state.reality), [state.reality]);
  const totalScore = useMemo(() => calculateTotalScore(state), [state]);

  const sectionScores = {
    sleep: sleepScore / 10,
    food: foodScore / 10,
    sport: sportScore / 10,
    stress: stressScore / 10,
    nature: natureScore / 10,
    learning: learningScore / 10,
    social: socialScore / 10,
    plan: planScore / 10,
    reality: realityScore / 20 
  };

  // Updaters
  const update = (section: keyof AppState, field: string | null, value: any) => {
    setState(prev => {
        if (field) return { ...prev, [section]: { ...prev[section] as any, [field]: value } };
        return { ...prev, [section]: value };
    });
  };
  const upSleep = (f: string, v: any) => update('sleep', f, v);
  const upFood = (f: string, v: any) => update('food', f, v);
  const upHydration = (f: string, v: any) => update('hydration', f, v);
  const upSport = (f: string, v: any) => update('sport', f, v);
  const upStress = (f: string, v: any) => update('stress', f, v);
  const upNature = (f: string, v: any) => update('nature', f, v);
  const upLearning = (v: any) => setState(p => ({ ...p, learning: { level: v } }));
  const upSocial = (v: any) => setState(p => ({ ...p, social: { quality: v } }));
  const upPlan = (f: string, v: any) => update('plan', f, v);
  const upReality = (v: boolean) => setState(p => ({ ...p, reality: { accepted: v } }));

  // PDF Generation
  const generatePDF = async () => {
    setIsGeneratingReport(true);
    await new Promise(r => setTimeout(r, 1000)); 
    
    // Gather Data
    const allData: any[] = [];
    const start = new Date(reportStartDate).getTime();
    const end = new Date(reportEndDate).getTime();

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
            const dateStr = key.replace(STORAGE_PREFIX, '');
            const itemTime = new Date(dateStr).getTime();
            if (itemTime >= start && itemTime <= end) {
                try {
                    const item = JSON.parse(localStorage.getItem(key) || '{}');
                    const score = calculateTotalScore(item);
                    allData.push({ date: dateStr, score, grade: getGradeName(score) });
                } catch (e) {}
            }
        }
    }
    allData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    // Generate
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFont("helvetica");
    doc.setFontSize(20);
    doc.text("MAKKIN REPORT", 105, 20, { align: "center" });
    doc.setFontSize(10);
    doc.text(`${reportStartDate} to ${reportEndDate}`, 105, 30, { align: "center" });
    
    // @ts-ignore
    doc.autoTable({
        head: [['DATE', 'STATUS', 'ENERGY']],
        body: allData.map(d => [d.date, d.grade, d.score.toFixed(0)]),
        startY: 40,
        theme: 'grid',
    });
    doc.save('makkin_report.pdf');
    setIsGeneratingReport(false);
  };

  return (
    <div className="h-screen w-full flex flex-col md:flex-row text-slate-300 font-light overflow-hidden bg-slate-950/20">

      {/* MODAL MENU */}
      {isMenuOpen && (
          <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-white/10 p-6 rounded-2xl w-full max-w-sm shadow-2xl relative animate-[float_0.3s_ease-out]">
                  <button onClick={() => setIsMenuOpen(false)} className="absolute top-4 right-4 text-slate-500 hover:text-white">✕</button>
                  <h2 className="text-xl font-rajdhani font-bold mb-6 text-center text-white tracking-[0.2em]">SYSTEM CONFIG</h2>
                  <div className="space-y-5">
                      
                      {/* LOCK TOGGLE */}
                      <div className="flex items-center justify-between p-3 bg-slate-950/50 rounded-lg border border-white/5">
                          <Label>Edit Protection</Label>
                          <button 
                              onClick={() => setIsLocked(!isLocked)}
                              className={`
                                  px-4 py-1.5 rounded text-xs font-bold tracking-widest border transition-all duration-300
                                  ${isLocked 
                                      ? 'bg-red-500/20 border-red-500 text-red-400 shadow-[0_0_10px_rgba(239,68,68,0.2)]' 
                                      : 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                                  }
                              `}
                          >
                              {isLocked ? 'LOCKED' : 'UNLOCKED'}
                          </button>
                      </div>

                      <div className="border-t border-white/5"></div>

                      <div>
                          <Label>Active Date</Label>
                          <input type="date" value={currentDate} onChange={(e) => setCurrentDate(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-white font-mono text-center focus:border-blue-500 outline-none" />
                      </div>
                      
                      <div className="border-t border-white/5"></div>
                      
                      <div>
                          <Label>Report Range</Label>
                          <div className="flex gap-2 mb-3">
                              <input type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} className="flex-1 bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-center text-slate-300" />
                              <input type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} className="flex-1 bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-center text-slate-300" />
                          </div>
                          <button onClick={generatePDF} disabled={isGeneratingReport} className="w-full py-2 bg-blue-600/20 border border-blue-500/50 hover:bg-blue-600/40 text-blue-200 text-xs font-bold rounded tracking-widest transition-all">
                             {isGeneratingReport ? 'PROCESSING...' : 'DOWNLOAD PDF REPORT'}
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* --- LEFT SIDEBAR (Fixed Header + Scrollable Content) --- */}
      <div className="w-full md:w-[320px] lg:w-[380px] h-full border-r border-white/5 bg-slate-950/30 backdrop-blur-sm z-10 flex flex-col">
        {/* Fixed Left Header */}
        <div className="p-4 md:p-6 pb-2 shrink-0">
             <h1 className="text-2xl font-rajdhani font-bold text-white tracking-[0.2em] opacity-90 pl-1 uppercase">
                 MAKKIN
             </h1>
             <div className="text-[10px] text-slate-500 font-rajdhani tracking-widest pl-1 mt-1 opacity-60">LIVE ENERGY TRACKER</div>
        </div>

        {/* Scrollable Left Content */}
        <div className="flex-1 overflow-y-auto scrollbar-hide p-4 md:p-6 pt-2 space-y-4">
            
            {/* 1. SLEEP */}
            <SectionCard number={1} title="Sleep Cycle" score={sleepScore} maxScore={10}>
            <div>
                <Label>Duration (Hours)</Label>
                <RangeInput min={0} max={12} step={0.5} value={state.sleep.hours} onChange={(v) => upSleep('hours', v)} colorClass="text-blue-500" disabled={isLocked} />
            </div>
            <div>
                <Label>Bedtime</Label>
                <ButtonGroup 
                    options={['IN_TIME', 'LATE', 'VERY_LATE'] as SleepTiming[]} 
                    value={state.sleep.timing} 
                    onChange={(v) => upSleep('timing', v)}
                    labels={{'IN_TIME': '22:30', 'LATE': '00:30', 'VERY_LATE': '02:30+'}}
                    disabled={isLocked}
                />
            </div>
            </SectionCard>

            {/* 2. FUEL */}
            <SectionCard number={2} title="Fuel & Hydration" score={foodScore} maxScore={10}>
            <div className="grid grid-cols-1 gap-3">
                {(['breakfast', 'lunch', 'dinner'] as const).map(meal => (
                    <div key={meal} className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase w-16 text-right">{meal}</span>
                        <div className="flex-1">
                            <ButtonGroup 
                                options={['HEALTHY', 'NORMAL', 'BAD'] as MealQuality[]} 
                                value={state.food[meal]} 
                                onChange={(e) => upFood(meal, e)}
                                labels={{'HEALTHY': 'Good', 'NORMAL': 'Ok', 'BAD': 'Bad'}}
                                disabled={isLocked}
                            />
                        </div>
                    </div>
                ))}
            </div>
            <div className="pt-3 border-t border-white/5 grid grid-cols-2 gap-4">
                <div>
                    <Label>Water (Cups)</Label>
                    <div className={`flex items-center gap-2 bg-slate-950/40 rounded border border-white/5 p-1 ${isLocked ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                        <button onClick={() => upHydration('cups', Math.max(0, state.hydration.cups - 1))} className="w-6 h-6 bg-slate-800 text-white rounded hover:bg-slate-700">-</button>
                        <span className="flex-1 text-center font-rajdhani font-bold text-cyan-400 text-lg">{state.hydration.cups}</span>
                        <button onClick={() => upHydration('cups', state.hydration.cups + 1)} className="w-6 h-6 bg-slate-800 text-white rounded hover:bg-slate-700">+</button>
                    </div>
                </div>
                <div>
                    <Label>Drink Quality</Label>
                    <ButtonGroup options={['GOOD', 'NORMAL', 'BAD'] as DrinkQuality[]} value={state.hydration.quality} onChange={(e) => upHydration('quality', e)} labels={{'GOOD':'Good','NORMAL':'Ok','BAD':'Bad'}} disabled={isLocked} />
                </div>
            </div>
            </SectionCard>

            {/* 3. SPORT */}
            <SectionCard number={3} title="Kinetics" score={sportScore} maxScore={10}>
                <div>
                    <Label>Active Time (Min)</Label>
                    <RangeInput min={0} max={120} step={5} value={state.sport.minutes} onChange={(v) => upSport('minutes', v)} colorClass="text-emerald-500" disabled={isLocked} />
                </div>
                <div className="mt-2">
                    <Label>Intensity</Label>
                    <ButtonGroup 
                        options={['LIGHT', 'MODERATE', 'INTENSE'] as Intensity[]} 
                        value={state.sport.intensity} 
                        onChange={(v) => upSport('intensity', v)}
                        labels={{'LIGHT': 'Low', 'MODERATE': 'Med', 'INTENSE': 'High'}}
                        disabled={isLocked}
                    />
                </div>
            </SectionCard>

            {/* 4. STRESS */}
            <SectionCard number={4} title="Mental Load" score={stressScore} maxScore={10}>
                <div>
                    <Label>Stress Level</Label>
                    <RangeInput min={1} max={10} step={1} value={state.stress.level} onChange={(v) => upStress('level', v)} colorClass="text-rose-500" disabled={isLocked} />
                </div>
                <div className="mt-3">
                    <Toggle label="Meditation / Breathwork Practice" checked={state.stress.meditation} onChange={(c) => upStress('meditation', c)} disabled={isLocked} />
                </div>
            </SectionCard>
        </div>
      </div>

      {/* --- CENTER: SOLAR ORB --- */}
      <div className="flex-1 relative flex flex-col items-center justify-center p-4 min-h-[400px] z-0">
          
          {/* Background Elements */}
          <div className="absolute inset-0 bg-gradient-to-b from-blue-900/5 via-transparent to-transparent pointer-events-none"></div>
          
          <div className="w-full h-full max-h-[80vh] aspect-square relative flex items-center justify-center">
               <SolarOrb percentage={totalScore} sectionScores={sectionScores} />

               {/* Central HUD Info - Reordered & Moved Down */}
               <div className="absolute bottom-0 translate-y-16 flex flex-col items-center gap-2 pointer-events-none z-20">
                    {/* 1. Number (Score) - TOP */}
                    <div className="text-6xl font-rajdhani font-bold text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.3)] leading-none">
                        {totalScore.toFixed(0)}
                    </div>

                    {/* 2. Grade Text - MIDDLE */}
                    <div className={`px-4 py-1 rounded-full border bg-opacity-10 backdrop-blur-md text-sm font-bold tracking-widest uppercase
                        ${totalScore > 80 ? 'bg-amber-500 border-amber-500/30 text-amber-200' : 
                          totalScore > 40 ? 'bg-blue-500 border-blue-500/30 text-blue-200' : 
                          'bg-red-500 border-red-500/30 text-red-200'}
                    `}>
                        {getGradeName(totalScore)}
                    </div>

                    {/* 3. Label - BOTTOM */}
                    <div className="text-[9px] tracking-[0.4em] text-slate-500 font-rajdhani uppercase opacity-60 mt-1">
                        Current Energy Level
                    </div>
               </div>
               
               {/* Date Display - Pushed Up */}
               <div className="absolute top-0 -translate-y-8 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.3em] font-mono text-slate-600 uppercase border border-white/5 px-4 py-1 rounded-full bg-slate-950/30 backdrop-blur">
                   {currentDate}
               </div>

               {/* Lock Indicator in Center View */}
               {isLocked && (
                   <div className="absolute top-8 right-8 text-[10px] font-rajdhani font-bold text-red-500/50 uppercase tracking-widest border border-red-500/20 px-2 py-1 rounded">
                       LOCKED
                   </div>
               )}
          </div>
      </div>

      {/* --- RIGHT SIDEBAR (Fixed Header + Scrollable Content) --- */}
      <div className="w-full md:w-[320px] lg:w-[380px] h-full border-l border-white/5 bg-slate-950/30 backdrop-blur-sm z-10 flex flex-col">
        
        {/* Fixed Right Header (System Button) */}
        <div className="p-4 md:p-6 pb-2 shrink-0 flex justify-end">
            <button 
                onClick={() => setIsMenuOpen(true)}
                className="group px-4 py-2 bg-slate-900/80 backdrop-blur border border-white/10 rounded-lg hover:border-blue-500/50 hover:bg-slate-800 transition-all flex items-center gap-2 shadow-lg w-full justify-between"
            >
                <span className="text-[10px] font-rajdhani font-bold tracking-widest text-slate-300 group-hover:text-white uppercase">System Config</span>
                <div className="flex flex-col gap-[3px] items-end">
                    <span className="w-4 h-[1.5px] bg-slate-400 group-hover:bg-blue-400 transition-colors"></span>
                    <span className="w-3 h-[1.5px] bg-slate-400 group-hover:bg-blue-400 transition-colors"></span>
                    <span className="w-2 h-[1.5px] bg-slate-400 group-hover:bg-blue-400 transition-colors"></span>
                </div>
            </button>
        </div>

        {/* Scrollable Right Content */}
        <div className="flex-1 overflow-y-auto scrollbar-hide p-4 md:p-6 pt-2 space-y-4">

            {/* 5. NATURE */}
            <SectionCard number={5} title="Environment" score={natureScore} maxScore={10}>
                <div>
                    <Label>Sunlight (Min)</Label>
                    <RangeInput min={0} max={60} step={5} value={state.nature.sunlightMinutes} onChange={(v) => upNature('sunlightMinutes', v)} colorClass="text-amber-400" disabled={isLocked} />
                </div>
                <div>
                    <Label>Nature Exposure (Min)</Label>
                    <RangeInput min={0} max={60} step={5} value={state.nature.natureMinutes} onChange={(v) => upNature('natureMinutes', v)} colorClass="text-green-500" disabled={isLocked} />
                </div>
            </SectionCard>

            {/* 6. LEARNING */}
            <SectionCard number={6} title="Growth" score={learningScore} maxScore={10}>
                <div>
                    <Label>Intellectual Stimulus</Label>
                    <div className="mt-2">
                        <ButtonGroup 
                            options={['NOTHING', 'LITTLE', 'TOO_MUCH'] as LearningLevel[]} 
                            value={state.learning.level} 
                            onChange={upLearning}
                            labels={{'NOTHING': 'None', 'LITTLE': 'Some', 'TOO_MUCH': 'Deep Insight'}}
                            disabled={isLocked}
                        />
                    </div>
                </div>
            </SectionCard>

            {/* 7. SOCIAL */}
            <SectionCard number={7} title="Connection" score={socialScore} maxScore={10}>
                <div>
                    <Label>Social Quality</Label>
                    <div className="mt-2">
                        <ButtonGroup 
                            options={['BAD', 'GOOD', 'VERY_GOOD'] as QualityLevel[]} 
                            value={state.social.quality} 
                            onChange={upSocial}
                            labels={{'BAD': 'Negative', 'GOOD': 'Positive', 'VERY_GOOD': 'Deep'}}
                            disabled={isLocked}
                        />
                    </div>
                </div>
            </SectionCard>

            {/* 8. PLAN */}
            <SectionCard number={8} title="Purpose" score={planScore} maxScore={10}>
                <div>
                    <Label>Daily Execution</Label>
                    <div className="mt-2 mb-4">
                        <ButtonGroup 
                            options={['BAD', 'NORMAL', 'VERY_GOOD'] as PlanQuality[]} 
                            value={state.plan.dailyResult} 
                            onChange={(v) => upPlan('dailyResult', v)}
                            labels={{'BAD': 'Missed', 'NORMAL': 'Done', 'VERY_GOOD': 'Crushed'}}
                            disabled={isLocked}
                        />
                    </div>
                </div>
                <Toggle label="Belief in The Master Plan" checked={state.plan.masterPlanBelief} onChange={(c) => upPlan('masterPlanBelief', c)} disabled={isLocked} />
            </SectionCard>

            {/* 9. REALITY */}
            <div className={`
                relative rounded-xl p-6 transition-all duration-500 border
                ${state.reality.accepted 
                    ? 'bg-amber-900/10 border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.15)]' 
                    : 'bg-slate-900/40 border-white/5 hover:border-amber-500/20'
                }
                ${isLocked ? 'opacity-50 grayscale pointer-events-none' : ''}
            `}>
                <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4">
                    <div className="flex items-center gap-3">
                    <div className="w-5 h-5 flex items-center justify-center bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded">09</div>
                    <h3 className="text-sm font-rajdhani font-bold text-slate-200 uppercase tracking-widest">Reality</h3>
                    </div>
                    <span className={`text-xl font-rajdhani font-bold ${state.reality.accepted ? 'text-amber-400' : 'text-slate-600'}`}>
                    {calculateRealityScore(state.reality)}/20
                    </span>
                </div>
                
                <Label>Accept The Reality of Everything?</Label>
                <div className="flex gap-3 mt-3">
                    <button 
                        onClick={() => !isLocked && upReality(true)}
                        disabled={isLocked}
                        className={`
                            flex-1 py-3 rounded-lg font-rajdhani font-bold tracking-widest transition-all duration-300 relative overflow-hidden
                            ${state.reality.accepted 
                                ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.5)] scale-[1.02]' 
                                : 'bg-slate-800 text-slate-500 hover:bg-slate-700 hover:text-white'
                            }
                        `}
                    >
                        YES
                    </button>
                    <button 
                        onClick={() => !isLocked && upReality(false)}
                        disabled={isLocked}
                        className={`
                            flex-1 py-3 rounded-lg font-rajdhani font-bold tracking-widest transition-all
                            ${!state.reality.accepted 
                                ? 'bg-slate-700 text-white' 
                                : 'bg-slate-900/50 text-slate-600 hover:bg-slate-800'
                            }
                        `}
                    >
                        NO
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default App;