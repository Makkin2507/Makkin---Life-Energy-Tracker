export type SleepTiming = 'IN_TIME' | 'LATE' | 'VERY_LATE';
export type MealQuality = 'HEALTHY' | 'NORMAL' | 'BAD';
export type DrinkQuality = 'GOOD' | 'NORMAL' | 'BAD';
export type Intensity = 'INTENSE' | 'MODERATE' | 'LIGHT';
export type QualityLevel = 'BAD' | 'GOOD' | 'VERY_GOOD';
export type PlanQuality = 'BAD' | 'NORMAL' | 'VERY_GOOD';
export type LearningLevel = 'NOTHING' | 'LITTLE' | 'TOO_MUCH';

export interface AppState {
  date: string; // ISO date string YYYY-MM-DD
  sleep: {
    hours: number;
    timing: SleepTiming;
  };
  food: {
    breakfast: MealQuality;
    lunch: MealQuality;
    dinner: MealQuality;
  };
  hydration: {
    cups: number;
    quality: DrinkQuality;
  };
  sport: {
    minutes: number;
    intensity: Intensity;
  };
  stress: {
    level: number; // 1-10
    meditation: boolean;
  };
  nature: {
    sunlightMinutes: number;
    natureMinutes: number;
  };
  learning: { // Section 6: Mindful Eating (Learning)
    level: LearningLevel;
  };
  social: {
    quality: QualityLevel;
  };
  plan: {
    dailyResult: PlanQuality;
    masterPlanBelief: boolean;
  };
  reality: {
    accepted: boolean;
  };
}

export const DEFAULT_STATE: AppState = {
  date: new Date().toISOString().split('T')[0],
  sleep: {
    hours: 7,
    timing: 'IN_TIME',
  },
  food: {
    breakfast: 'NORMAL',
    lunch: 'NORMAL',
    dinner: 'NORMAL',
  },
  hydration: {
    cups: 4,
    quality: 'NORMAL',
  },
  sport: {
    minutes: 0,
    intensity: 'MODERATE',
  },
  stress: {
    level: 5,
    meditation: false,
  },
  nature: {
    sunlightMinutes: 0,
    natureMinutes: 0,
  },
  learning: {
    level: 'NOTHING',
  },
  social: {
    quality: 'GOOD',
  },
  plan: {
    dailyResult: 'NORMAL',
    masterPlanBelief: true,
  },
  reality: {
    accepted: false,
  },
};