import { AppState } from '../types';

export const calculateSleepScore = (sleep: AppState['sleep']): number => {
  let hoursPoints = 0;
  const h = sleep.hours;
  if (h >= 8) hoursPoints = 6; // 8-9+
  else if (h >= 7) hoursPoints = 5;
  else if (h >= 6) hoursPoints = 4;
  else if (h >= 5) hoursPoints = 3;
  else if (h >= 4) hoursPoints = 2;
  else hoursPoints = 1;

  let timingPoints = 0;
  if (sleep.timing === 'IN_TIME') timingPoints = 4;
  else if (sleep.timing === 'LATE') timingPoints = 2;
  else timingPoints = 0;

  return Math.min(10, hoursPoints + timingPoints);
};

export const calculateFoodDrinkScore = (food: AppState['food'], hydration: AppState['hydration']): number => {
  // Food Calculation
  const getMealPoints = (q: string) => (q === 'HEALTHY' ? 2 : q === 'NORMAL' ? 1 : 0);
  const foodPointsRaw = getMealPoints(food.breakfast) + getMealPoints(food.lunch) + getMealPoints(food.dinner);
  const foodScore = (foodPointsRaw / 6) * 5;

  // Water Calculation
  let waterPoints = 0;
  if (hydration.cups >= 7) waterPoints = 3;
  else if (hydration.cups >= 5) waterPoints = 2;
  else if (hydration.cups >= 3) waterPoints = 1;
  else waterPoints = 0;

  let drinkQualityPoints = 0;
  if (hydration.quality === 'GOOD') drinkQualityPoints = 2;
  else if (hydration.quality === 'NORMAL') drinkQualityPoints = 1;
  else drinkQualityPoints = 0;

  const waterScore = Math.min(5, waterPoints + drinkQualityPoints);

  return Math.min(10, foodScore + waterScore);
};

export const calculateSportScore = (sport: AppState['sport']): number => {
  let minPoints = 0;
  if (sport.minutes >= 45) minPoints = 6;
  else if (sport.minutes >= 30) minPoints = 5;
  else if (sport.minutes >= 20) minPoints = 4;
  else if (sport.minutes >= 10) minPoints = 2;
  else minPoints = 1;

  let intensityPoints = 0;
  if (sport.intensity === 'INTENSE') intensityPoints = 4;
  else if (sport.intensity === 'MODERATE') intensityPoints = 2;
  else intensityPoints = 1;

  return Math.min(10, minPoints + intensityPoints);
};

export const calculateStressScore = (stress: AppState['stress']): number => {
  let levelPoints = 0;
  if (stress.level <= 3) levelPoints = 6;
  else if (stress.level <= 6) levelPoints = 4;
  else if (stress.level <= 8) levelPoints = 2;
  else levelPoints = 0;

  const meditationPoints = stress.meditation ? 4 : 0;

  return Math.min(10, levelPoints + meditationPoints);
};

export const calculateNatureScore = (nature: AppState['nature']): number => {
  let sunPoints = 0;
  if (nature.sunlightMinutes >= 20) sunPoints = 5;
  else if (nature.sunlightMinutes >= 10) sunPoints = 3;
  else sunPoints = 1;

  let naturePoints = 0;
  if (nature.natureMinutes >= 30) naturePoints = 5;
  else if (nature.natureMinutes >= 15) naturePoints = 3;
  else naturePoints = 1;

  return Math.min(10, sunPoints + naturePoints);
};

export const calculateLearningScore = (learning: AppState['learning']): number => {
  switch (learning.level) {
    case 'TOO_MUCH': return 10;
    case 'LITTLE': return 5;
    case 'NOTHING': default: return 0;
  }
};

export const calculateSocialScore = (social: AppState['social']): number => {
  if (social.quality === 'VERY_GOOD') return 10;
  if (social.quality === 'GOOD') return 6;
  return 2;
};

export const calculatePlanScore = (plan: AppState['plan']): number => {
  let dailyPoints = 0;
  if (plan.dailyResult === 'VERY_GOOD') dailyPoints = 10;
  else if (plan.dailyResult === 'NORMAL') dailyPoints = 6;
  else dailyPoints = 2;

  const bonus = plan.masterPlanBelief ? 2 : 0;
  return Math.min(10, dailyPoints + bonus);
};

export const calculateRealityScore = (reality: AppState['reality']): number => {
  return reality.accepted ? 20 : 0;
};

export const calculateTotalScore = (state: AppState): number => {
  return (
    calculateSleepScore(state.sleep) +
    calculateFoodDrinkScore(state.food, state.hydration) +
    calculateSportScore(state.sport) +
    calculateStressScore(state.stress) +
    calculateNatureScore(state.nature) +
    calculateLearningScore(state.learning) +
    calculateSocialScore(state.social) +
    calculatePlanScore(state.plan) +
    calculateRealityScore(state.reality)
  );
};

// --- New Grading System for Report ---
export const getGradeName = (score: number): string => {
  // Round to nearest whole number to ensure coverage
  const s = Math.round(score);
  
  if (s >= 90) return "MAXIMAL";   // 90-100
  if (s >= 80) return "OVERCHARGE"; // 80-89
  if (s >= 70) return "HIGH";       // 70-79
  if (s >= 60) return "SURGE";      // 60-69
  if (s >= 50) return "MODERATE";   // 50-59
  if (s >= 40) return "NOMINAL";    // 40-49
  if (s >= 30) return "UNSTABLE";   // 30-39
  if (s >= 20) return "LOW";        // 20-29
  if (s >= 10) return "CRITICAL";   // 10-19
  return "VOID";                    // 0-9
};