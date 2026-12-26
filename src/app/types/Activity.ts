export interface Activity {
  [key: string]: string;
}

export interface SportStat {
  type: string;
  count: number;
  totalDistance: number;
  totalDuration: number; // seconds
  totalCalories: number;
  totalElevation: number; // meters
}

export interface MonthlyStat {
  monthIndex: number; // 0..11
  label: string;
  fullName: string;
  count: number;
  totalDuration: number; // seconds
  totalDistance: number;
  totalCalories: number;
}

export interface WeekdayStat {
  dayIndex: number; // 0=Mon .. 6=Sun
  label: string;
  fullName: string;
  count: number;
}

export interface TimeOfDayBucket {
  id: 'morning' | 'afternoon' | 'evening' | 'night';
  label: string;
  range: string;
  persona: string;
  count: number;
  percent: number;
}

export interface ActivityHighlight {
  title: string;
  type: string;
  date: string; // YYYY-MM-DD
  value: number;
  formattedValue: string;
  secondary?: string;
}

export interface StreakInfo {
  length: number;
  startDate: string;
  endDate: string;
}

export interface RunningSummary {
  count: number;
  outdoorCount: number;
  treadmillCount: number;
  totalDistance: number;
  totalDuration: number;
  avgDistance: number;
  longestRun: ActivityHighlight | null;
  fastestRun: ActivityHighlight | null;
}

export interface ElevationSummary {
  totalHumanElevation: number;
  totalAllElevation: number;
  everestMultiple: number;
  highestAltitude: ActivityHighlight | null;
  biggestClimb: ActivityHighlight | null;
}

export interface HeartRateSummary {
  peakHr: ActivityHighlight | null;
  avgHr: number;
  maxAerobicTe: ActivityHighlight | null;
}

export interface PlaceCount {
  name: string;
  count: number;
}

export interface PlacesSummary {
  homeBase: PlaceCount | null;
  totalPlaces: number;
  destinations: PlaceCount[];
}

export interface StrengthSummary {
  count: number;
  totalDuration: number;
  totalReps: number;
  totalCalories: number;
}

export interface YearSummary {
  year: number;
  unit: 'km' | 'mi';
  totalActivities: number;
  activeDays: number;
  activeDaysPercent: number;
  totalDuration: number; // seconds
  totalDistance: number;
  totalCalories: number;
  totalSteps: number;
  totalBodyBatteryDrain: number;
  streak: StreakInfo;
  sports: SportStat[];
  monthly: MonthlyStat[];
  peakMonth: MonthlyStat | null;
  weekdays: WeekdayStat[];
  favoriteWeekday: WeekdayStat | null;
  timeOfDay: TimeOfDayBucket[];
  dominantTimeOfDay: TimeOfDayBucket | null;
  peakHour: number | null;
  elevation: ElevationSummary;
  running: RunningSummary | null;
  heartRate: HeartRateSummary;
  strength: StrengthSummary | null;
  longestSession: ActivityHighlight | null;
  furthestActivity: ActivityHighlight | null;
  biggestCalorieBurn: ActivityHighlight | null;
  places: PlacesSummary;
}
