import { Injectable } from '@angular/core';
import {
  Activity,
  ActivityHighlight,
  ElevationSummary,
  HeartRateSummary,
  MonthlyStat,
  PlaceCount,
  PlacesSummary,
  RunningSummary,
  SportStat,
  StreakInfo,
  StrengthSummary,
  TimeOfDayBucket,
  WeekdayStat,
  YearSummary,
} from '../types/Activity';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const SPORT_SUFFIX_PATTERN =
  /\s+(?:Laufen|Gehen|Wandern|Radfahren|Skifahren(?:\s*\([^)]+\))?|Schwimmen|Schwimmbad|Trailrunning|Laufbandtraining|Running|Walking|Hiking|Cycling|Skiing|Swimming|Trail Running|Treadmill Running)$/i;

const EVEREST_HEIGHT_M = 8849;

@Injectable({
  providedIn: 'root',
})
export class ActivityService {
  countActivitiesByYear(activities: Activity[], year: number): number {
    return this.filterByYear(activities, year).length;
  }

  getAvailableYears(activities: Activity[]): number[] {
    const years = new Set<number>();
    for (const activity of activities) {
      const parsed = this.parseDateParts(this.getDateStr(activity));
      if (parsed) {
        years.add(parsed.year);
      }
    }
    return Array.from(years).sort((a, b) => b - a);
  }

  filterByYear(activities: Activity[], year: number): Activity[] {
    return activities.filter((activity) => {
      const parsed = this.parseDateParts(this.getDateStr(activity));
      return parsed?.year === year;
    });
  }

  countActiveDays(activities: Activity[]): number {
    const uniqueDays = new Set<string>();
    for (const activity of activities) {
      const parsed = this.parseDateParts(this.getDateStr(activity));
      if (parsed) {
        uniqueDays.add(parsed.dayKey);
      }
    }
    return uniqueDays.size;
  }

  getStatsByActivityType(activities: Activity[]): {
    stats: Record<string, { count: number; totalDistance: number; totalDuration: number }>;
    unit: 'km' | 'mi';
  } {
    const stats: Record<string, { count: number; totalDistance: number; totalDuration: number }> = {};
    if (activities.length === 0) {
      return { stats, unit: 'km' };
    }

    const isEnglish = this.isEnglishExport(activities);
    const unit: 'km' | 'mi' = isEnglish ? 'mi' : 'km';

    for (const activity of activities) {
      const type = this.getActivityType(activity);
      if (!type) continue;

      const distance = this.getNormalizedDistance(activity, type, isEnglish);
      const duration = this.parseDuration(this.getDurationStr(activity));

      if (!stats[type]) {
        stats[type] = { count: 0, totalDistance: 0, totalDuration: 0 };
      }

      stats[type].count++;
      stats[type].totalDistance += distance;
      stats[type].totalDuration += duration;
    }

    return { stats, unit };
  }

  analyzeYear(allActivities: Activity[], targetYear: number): YearSummary {
    let year = targetYear;
    let activities = this.filterByYear(allActivities, year);

    // Fallback to most recent available year if targetYear has no data
    if (activities.length === 0) {
      const availableYears = this.getAvailableYears(allActivities);
      if (availableYears.length > 0) {
        year = availableYears[0];
        activities = this.filterByYear(allActivities, year);
      }
    }

    const isEnglish = this.isEnglishExport(activities);
    const unit: 'km' | 'mi' = isEnglish ? 'mi' : 'km';

    const sportMap = new Map<string, SportStat>();
    const monthly: MonthlyStat[] = MONTH_SHORT.map((label, monthIndex) => ({
      monthIndex,
      label,
      fullName: MONTH_FULL[monthIndex],
      count: 0,
      totalDuration: 0,
      totalDistance: 0,
      totalCalories: 0,
    }));
    const weekdays: WeekdayStat[] = WEEKDAY_SHORT.map((label, dayIndex) => ({
      dayIndex,
      label,
      fullName: WEEKDAY_FULL[dayIndex],
      count: 0,
    }));

    const uniqueDays = new Set<string>();
    const hourCounts = new Map<number, number>();
    const todCounts: Record<TimeOfDayBucket['id'], number> = {
      morning: 0,
      afternoon: 0,
      evening: 0,
      night: 0,
    };

    let totalDuration = 0;
    let totalDistance = 0;
    let totalCalories = 0;
    let totalSteps = 0;
    let totalBodyBatteryDrain = 0;
    let totalHumanElevation = 0;
    let totalAllElevation = 0;

    let hrSum = 0;
    let hrCount = 0;
    let peakHr: ActivityHighlight | null = null;
    let maxAerobicTe: ActivityHighlight | null = null;
    let highestAltitude: ActivityHighlight | null = null;
    let biggestClimb: ActivityHighlight | null = null;
    let longestSession: ActivityHighlight | null = null;
    let furthestActivity: ActivityHighlight | null = null;
    let biggestCalorieBurn: ActivityHighlight | null = null;

    // Running accumulators
    let runOutdoorCount = 0;
    let runTreadmillCount = 0;
    let runTotalDistance = 0;
    let runTotalDuration = 0;
    let longestRun: ActivityHighlight | null = null;
    let fastestRun: ActivityHighlight | null = null;
    let fastestRunPaceSec = Number.POSITIVE_INFINITY;

    // Strength accumulators
    let strengthCount = 0;
    let strengthDuration = 0;
    let strengthReps = 0;
    let strengthCalories = 0;

    // Place extraction accumulator
    const placeCounts = new Map<string, number>();

    for (const activity of activities) {
      const type = this.getActivityType(activity);
      const title = this.cleanText(activity['Titel'] || activity['Title'] || type);
      const dateParts = this.parseDateParts(this.getDateStr(activity));
      const dayKey = dateParts?.dayKey ?? '';

      const distance = this.getNormalizedDistance(activity, type, isEnglish);
      const duration = this.parseDuration(this.getDurationStr(activity));
      const calories = this.parseNumber(activity['Kalorien'] || activity['Calories']) ?? 0;
      const steps = this.parseNumber(activity['Schritte'] || activity['Steps']) ?? 0;
      const elevation = this.parseNumber(activity['Anstieg gesamt'] || activity['Total Ascent']) ?? 0;
      const maxAlt = this.parseNumber(activity['Maximale Höhe'] || activity['Max Elevation']);
      const avgHrVal = this.parseNumber(activity['Ø Herzfrequenz'] || activity['Avg HR']);
      const maxHrVal = this.parseNumber(activity['Maximale Herzfrequenz'] || activity['Max HR']);
      const aerobicTe = this.parseNumber(activity['Aerober TE'] || activity['Aerobic TE']);
      const bodyBattery = this.parseNumber(activity['Body Battery Abnahme'] || activity['Body Battery Drain']);
      const reps = this.parseNumber(activity['Wiederholungen insgesamt'] || activity['Total Reps']) ?? 0;

      totalDuration += duration;
      totalDistance += distance;
      totalCalories += calories;
      totalSteps += steps;
      if (bodyBattery !== null) {
        totalBodyBatteryDrain += Math.abs(bodyBattery);
      }

      const isSkiing = this.isSkiType(type);
      totalAllElevation += elevation;
      if (!isSkiing) {
        totalHumanElevation += elevation;
      }

      // Sport totals
      if (type) {
        const existing = sportMap.get(type) ?? {
          type,
          count: 0,
          totalDistance: 0,
          totalDuration: 0,
          totalCalories: 0,
          totalElevation: 0,
        };
        existing.count++;
        existing.totalDistance += distance;
        existing.totalDuration += duration;
        existing.totalCalories += calories;
        existing.totalElevation += elevation;
        sportMap.set(type, existing);
      }

      // Date / time distributions
      if (dateParts) {
        uniqueDays.add(dateParts.dayKey);

        const monthBucket = monthly[dateParts.month - 1];
        if (monthBucket) {
          monthBucket.count++;
          monthBucket.totalDuration += duration;
          monthBucket.totalDistance += distance;
          monthBucket.totalCalories += calories;
        }

        const jsDate = new Date(dateParts.year, dateParts.month - 1, dateParts.day);
        const mondayFirstIndex = (jsDate.getDay() + 6) % 7;
        weekdays[mondayFirstIndex].count++;

        hourCounts.set(dateParts.hour, (hourCounts.get(dateParts.hour) ?? 0) + 1);
        if (dateParts.hour >= 5 && dateParts.hour < 12) {
          todCounts.morning++;
        } else if (dateParts.hour >= 12 && dateParts.hour < 17) {
          todCounts.afternoon++;
        } else if (dateParts.hour >= 17 && dateParts.hour < 21) {
          todCounts.evening++;
        } else {
          todCounts.night++;
        }
      }

      // Heart rate & aerobic TE
      if (avgHrVal !== null && avgHrVal > 0) {
        hrSum += avgHrVal;
        hrCount++;
      }
      if (maxHrVal !== null && (!peakHr || maxHrVal > peakHr.value)) {
        peakHr = {
          title,
          type,
          date: dayKey,
          value: maxHrVal,
          formattedValue: `${Math.round(maxHrVal)} bpm`,
          secondary: avgHrVal ? `Avg ${Math.round(avgHrVal)} bpm` : undefined,
        };
      }
      if (aerobicTe !== null && (!maxAerobicTe || aerobicTe > maxAerobicTe.value)) {
        maxAerobicTe = {
          title,
          type,
          date: dayKey,
          value: aerobicTe,
          formattedValue: aerobicTe.toFixed(1),
          secondary: this.describeAerobicTe(aerobicTe),
        };
      }

      // Elevation highlights (human-powered climb for biggest climb; any outdoor max altitude)
      if (maxAlt !== null && (!highestAltitude || maxAlt > highestAltitude.value)) {
        highestAltitude = {
          title,
          type,
          date: dayKey,
          value: maxAlt,
          formattedValue: `${Math.round(maxAlt).toLocaleString('en-US')} m`,
        };
      }
      if (!isSkiing && elevation > 0 && (!biggestClimb || elevation > biggestClimb.value)) {
        biggestClimb = {
          title,
          type,
          date: dayKey,
          value: elevation,
          formattedValue: `+${Math.round(elevation).toLocaleString('en-US')} m`,
          secondary: distance > 0 ? `${distance.toFixed(1)} ${unit}` : undefined,
        };
      }

      // Session records
      if (duration > 0 && (!longestSession || duration > longestSession.value)) {
        longestSession = {
          title,
          type,
          date: dayKey,
          value: duration,
          formattedValue: this.formatDurationShort(duration),
          secondary: distance > 0 ? `${distance.toFixed(1)} ${unit}` : undefined,
        };
      }
      if (distance > 0 && (!furthestActivity || distance > furthestActivity.value)) {
        furthestActivity = {
          title,
          type,
          date: dayKey,
          value: distance,
          formattedValue: `${distance.toFixed(1)} ${unit}`,
          secondary: this.formatDurationShort(duration),
        };
      }
      if (calories > 0 && (!biggestCalorieBurn || calories > biggestCalorieBurn.value)) {
        biggestCalorieBurn = {
          title,
          type,
          date: dayKey,
          value: calories,
          formattedValue: `${Math.round(calories).toLocaleString('en-US')} kcal`,
          secondary: this.formatDurationShort(duration),
        };
      }

      // Running spotlight
      const runKind = this.classifyRunType(type);
      if (runKind) {
        if (runKind === 'outdoor') runOutdoorCount++;
        else runTreadmillCount++;

        runTotalDistance += distance;
        runTotalDuration += duration;

        if (distance > 0 && (!longestRun || distance > longestRun.value)) {
          longestRun = {
            title,
            type,
            date: dayKey,
            value: distance,
            formattedValue: `${distance.toFixed(2)} ${unit}`,
            secondary: this.formatDurationShort(duration),
          };
        }

        // Fastest outdoor run >= 3 km (or >= 2 mi)
        const minDistForPace = unit === 'km' ? 3 : 2;
        if (runKind === 'outdoor' && distance >= minDistForPace) {
          const paceStr = activity['Ø Geschwindigkeit'] || activity['Avg Pace'] || '';
          const paceSec = this.parsePaceSeconds(paceStr);
          if (paceSec !== null && paceSec < fastestRunPaceSec) {
            fastestRunPaceSec = paceSec;
            fastestRun = {
              title,
              type,
              date: dayKey,
              value: paceSec,
              formattedValue: `${paceStr.trim()} /${unit}`,
              secondary: `${distance.toFixed(1)} ${unit}`,
            };
          }
        }
      }

      // Strength summary
      if (this.isStrengthType(type)) {
        strengthCount++;
        strengthDuration += duration;
        strengthReps += reps;
        strengthCalories += calories;
      }

      // Places
      const place = this.extractPlace(title, type);
      if (place) {
        placeCounts.set(place, (placeCounts.get(place) ?? 0) + 1);
      }
    }

    const sports = Array.from(sportMap.values()).sort((a, b) => b.totalDuration - a.totalDuration);
    const activeDays = uniqueDays.size;
    const daysInYear = this.isLeapYear(year) ? 366 : 365;
    const streak = this.computeLongestStreak(uniqueDays);

    const peakMonth =
      monthly.reduce<MonthlyStat | null>((best, curr) => {
        if (curr.count === 0) return best;
        if (!best || curr.totalDuration > best.totalDuration) return curr;
        return best;
      }, null);

    const favoriteWeekday =
      weekdays.reduce<WeekdayStat | null>((best, curr) => {
        if (curr.count === 0) return best;
        if (!best || curr.count > best.count) return curr;
        return best;
      }, null);

    const totalForTod = activities.length || 1;
    const timeOfDay: TimeOfDayBucket[] = [
      {
        id: 'morning',
        label: 'Morning',
        range: '05:00 – 12:00',
        persona: 'Early Bird',
        count: todCounts.morning,
        percent: Math.round((todCounts.morning / totalForTod) * 100),
      },
      {
        id: 'afternoon',
        label: 'Afternoon',
        range: '12:00 – 17:00',
        persona: 'Midday Mover',
        count: todCounts.afternoon,
        percent: Math.round((todCounts.afternoon / totalForTod) * 100),
      },
      {
        id: 'evening',
        label: 'Evening',
        range: '17:00 – 21:00',
        persona: 'Evening Athlete',
        count: todCounts.evening,
        percent: Math.round((todCounts.evening / totalForTod) * 100),
      },
      {
        id: 'night',
        label: 'Night',
        range: '21:00 – 05:00',
        persona: 'Night Owl',
        count: todCounts.night,
        percent: Math.round((todCounts.night / totalForTod) * 100),
      },
    ];

    const dominantTimeOfDay =
      timeOfDay.reduce<TimeOfDayBucket | null>((best, curr) => {
        if (curr.count === 0) return best;
        if (!best || curr.count > best.count) return curr;
        return best;
      }, null);

    let peakHour: number | null = null;
    let peakHourCount = 0;
    for (const [hour, count] of hourCounts.entries()) {
      if (count > peakHourCount) {
        peakHourCount = count;
        peakHour = hour;
      }
    }

    const elevationSummary: ElevationSummary = {
      totalHumanElevation,
      totalAllElevation,
      everestMultiple: Number((totalHumanElevation / EVEREST_HEIGHT_M).toFixed(1)),
      highestAltitude,
      biggestClimb,
    };

    const runTotalCount = runOutdoorCount + runTreadmillCount;
    const running: RunningSummary | null =
      runTotalCount > 0
        ? {
            count: runTotalCount,
            outdoorCount: runOutdoorCount,
            treadmillCount: runTreadmillCount,
            totalDistance: runTotalDistance,
            totalDuration: runTotalDuration,
            avgDistance: runTotalDistance / runTotalCount,
            longestRun,
            fastestRun,
          }
        : null;

    const heartRate: HeartRateSummary = {
      peakHr,
      avgHr: hrCount > 0 ? Math.round(hrSum / hrCount) : 0,
      maxAerobicTe,
    };

    const strength: StrengthSummary | null =
      strengthCount > 0
        ? {
            count: strengthCount,
            totalDuration: strengthDuration,
            totalReps: strengthReps,
            totalCalories: strengthCalories,
          }
        : null;

    const sortedPlaces: PlaceCount[] = Array.from(placeCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    const homeBase = sortedPlaces.length > 0 ? sortedPlaces[0] : null;
    const destinations = sortedPlaces.slice(1);
    const places: PlacesSummary = {
      homeBase,
      totalPlaces: sortedPlaces.length,
      destinations,
    };

    return {
      year,
      unit,
      totalActivities: activities.length,
      activeDays,
      activeDaysPercent: Math.round((activeDays / daysInYear) * 100),
      totalDuration,
      totalDistance,
      totalCalories,
      totalSteps,
      totalBodyBatteryDrain,
      streak,
      sports,
      monthly,
      peakMonth,
      weekdays,
      favoriteWeekday,
      timeOfDay,
      dominantTimeOfDay,
      peakHour,
      elevation: elevationSummary,
      running,
      heartRate,
      strength,
      longestSession,
      furthestActivity,
      biggestCalorieBurn,
      places,
    };
  }

  formatDurationShort(seconds: number): string {
    const totalMinutes = Math.round(seconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
  }

  formatShortDate(dayKey: string): string {
    if (!dayKey) return '';
    const parts = dayKey.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return dayKey;
    const month = MONTH_SHORT[parts[1] - 1] ?? '';
    return `${month} ${parts[2]}`;
  }

  private isEnglishExport(activities: Activity[]): boolean {
    if (activities.length === 0) return false;
    return Boolean(activities[0]['Activity Type']);
  }

  private getDateStr(activity: Activity): string {
    return activity['Datum'] || activity['Date'] || '';
  }

  private getActivityType(activity: Activity): string {
    return this.cleanText(activity['Aktivitätstyp'] || activity['Activity Type'] || '');
  }

  private getDurationStr(activity: Activity): string {
    return activity['Zeit'] || activity['Time'] || '';
  }

  private getNormalizedDistance(activity: Activity, type: string, isEnglish: boolean): number {
    const distStr = activity['Distanz'] || activity['Distance'] || '';
    let distance = this.parseNumber(distStr) ?? 0;
    const lowerType = type.toLowerCase();

    if (isEnglish) {
      if (lowerType.includes('swim')) {
        distance *= 0.000568182;
      }
    } else if (lowerType.includes('schwimmen') || lowerType.includes('schwimmbad')) {
      distance /= 1000;
    }

    return distance;
  }

  private parseDateParts(
    dateStr: string
  ): { year: number; month: number; day: number; hour: number; dayKey: string } | null {
    if (!dateStr) return null;
    const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = match[4] ? Number(match[4]) : 12;
    return {
      year,
      month,
      day,
      hour,
      dayKey: `${match[1]}-${match[2]}-${match[3]}`,
    };
  }

  private parseNumber(raw: string | undefined): number | null {
    if (!raw) return null;
    const cleaned = raw.trim().replace(/^'+/, '').replace(/,/g, '');
    if (!cleaned || cleaned === '--') return null;
    const val = Number.parseFloat(cleaned);
    return Number.isNaN(val) ? null : val;
  }

  private parseDuration(durationStr: string): number {
    if (!durationStr || durationStr === '--') return 0;
    const parts = durationStr.trim().split(':').map(Number);
    if (parts.some(Number.isNaN)) return 0;
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    }
    return 0;
  }

  private parsePaceSeconds(paceStr: string): number | null {
    if (!paceStr || !paceStr.includes(':')) return null;
    const parts = paceStr.trim().split(':').map(Number);
    if (parts.length !== 2 || parts.some(Number.isNaN)) return null;
    const total = parts[0] * 60 + parts[1];
    // Sanity bounds for running pace (2:30 to 15:00 per km/mi)
    return total >= 150 && total <= 900 ? total : null;
  }

  private computeLongestStreak(uniqueDays: Set<string>): StreakInfo {
    if (uniqueDays.size === 0) {
      return { length: 0, startDate: '', endDate: '' };
    }

    const sorted = Array.from(uniqueDays).sort();
    let bestLen = 1;
    let bestStart = sorted[0];
    let bestEnd = sorted[0];

    let curLen = 1;
    let curStart = sorted[0];
    let prevMs = Date.parse(`${sorted[0]}T00:00:00Z`);

    const ONE_DAY_MS = 86_400_000;

    for (let i = 1; i < sorted.length; i++) {
      const currMs = Date.parse(`${sorted[i]}T00:00:00Z`);
      if (Math.round((currMs - prevMs) / ONE_DAY_MS) === 1) {
        curLen++;
      } else {
        curLen = 1;
        curStart = sorted[i];
      }

      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
        bestEnd = sorted[i];
      }
      prevMs = currMs;
    }

    return { length: bestLen, startDate: bestStart, endDate: bestEnd };
  }

  private isSkiType(type: string): boolean {
    const lower = type.toLowerCase();
    return lower.includes('ski') || lower.includes('snowboard');
  }

  private classifyRunType(type: string): 'outdoor' | 'treadmill' | null {
    const lower = type.toLowerCase();
    if (lower.includes('laufband') || lower.includes('treadmill')) return 'treadmill';
    if (lower === 'laufen' || lower === 'running' || lower.includes('trail')) return 'outdoor';
    return null;
  }

  private isStrengthType(type: string): boolean {
    const lower = type.toLowerCase();
    return lower.includes('kraft') || lower.includes('strength');
  }

  private describeAerobicTe(te: number): string {
    if (te >= 5.0) return 'Overreaching effort';
    if (te >= 4.0) return 'Highly improving';
    if (te >= 3.0) return 'Improving fitness';
    if (te >= 2.0) return 'Maintaining base';
    return 'Recovery effort';
  }

  private cleanText(value: string): string {
    return value.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  }

  private extractPlace(title: string, type: string): string | null {
    const cleaned = this.cleanText(title);
    if (!cleaned || cleaned.toLowerCase() === type.toLowerCase()) {
      return null;
    }

    let candidate: string | null = null;

    if (SPORT_SUFFIX_PATTERN.test(cleaned)) {
      candidate = cleaned.replace(SPORT_SUFFIX_PATTERN, '').trim();
    } else if (cleaned.includes(' - ')) {
      candidate = cleaned.split(' - ')[0].trim();
    }

    if (!candidate) return null;

    // Strip noisy administrative parentheses like "(Gemfr. Gebiet)"
    candidate = candidate.replace(/\s*\(Gemfr\.[^)]*\)/gi, '').trim();

    // Ignore non-place words
    if (candidate.length < 2 || /^(home|recovery|after work|morning|evening)/i.test(candidate)) {
      return null;
    }

    return candidate;
  }

  private isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }
}
