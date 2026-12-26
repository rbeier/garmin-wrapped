import { ActivityService } from './activity.service';
import { Activity } from '../types/Activity';

describe('ActivityService', () => {
  let service: ActivityService;

  beforeEach(() => {
    service = new ActivityService();
  });

  it('analyzes German Garmin activities across sports, streaks, elevation, HR, and places', () => {
    const sample: Activity[] = [
      {
        Aktivitätstyp: 'Laufen',
        Datum: '2026-04-19 12:19:13',
        Titel: 'Leipzig - Leipziger Marathon (Halbmarathon)',
        Distanz: '21.37',
        Kalorien: '1,850',
        Zeit: '02:09:48',
        'Ø Herzfrequenz': '176',
        'Maximale Herzfrequenz': '201',
        'Aerober TE': '5.0',
        'Ø Geschwindigkeit': '6:04',
        'Anstieg gesamt': '95',
        Schritte: '20,100',
        'Body Battery Abnahme': "'-25",
        'Maximale Höhe': '140',
      },
      {
        Aktivitätstyp: 'Wandern',
        Datum: '2026-08-22 11:17:45',
        Titel: 'Quarten Wandern',
        Distanz: '16.27',
        Kalorien: '2,485',
        Zeit: '06:47:54',
        'Ø Herzfrequenz': '128',
        'Maximale Herzfrequenz': '162',
        'Aerober TE': '3.5',
        'Anstieg gesamt': '854',
        Schritte: '22,000',
        'Body Battery Abnahme': "'-30",
        'Maximale Höhe': '2,317',
      },
      {
        Aktivitätstyp: 'Skifahren (Piste)',
        Datum: '2026-01-23 11:21:37',
        Titel: 'Keilberg (Klinovec) Skifahren',
        Distanz: '25.40',
        Kalorien: '1,403',
        Zeit: '04:06:00',
        'Ø Herzfrequenz': '118',
        'Maximale Herzfrequenz': '155',
        'Anstieg gesamt': '3,125',
        'Maximale Höhe': '1,244',
      },
      {
        Aktivitätstyp: 'Krafttraining',
        Datum: '2026-08-23 18:30:00',
        Titel: 'Krafttrai\u200bning',
        Distanz: '0.00',
        Kalorien: '465',
        Zeit: '01:15:10',
        'Ø Herzfrequenz': '115',
        'Maximale Herzfrequenz': '149',
        'Wiederholungen insgesamt': '120',
        'Body Battery Abnahme': "'-8",
      },
    ];

    const summary = service.analyzeYear(sample, 2026);

    expect(summary.year).toBe(2026);
    expect(summary.unit).toBe('km');
    expect(summary.totalActivities).toBe(4);
    expect(summary.activeDays).toBe(4);
    expect(summary.streak.length).toBe(2);
    expect(summary.streak.startDate).toBe('2026-08-22');
    expect(summary.streak.endDate).toBe('2026-08-23');
    expect(summary.totalCalories).toBe(6203);
    expect(summary.totalBodyBatteryDrain).toBe(63);
    // Excludes ski lift elevation (3,125 m) from human-powered climb
    expect(summary.elevation.totalHumanElevation).toBe(949);
    expect(summary.elevation.totalAllElevation).toBe(4074);
    expect(summary.elevation.highestAltitude?.value).toBe(2317);
    expect(summary.elevation.biggestClimb?.value).toBe(854);
    expect(summary.heartRate.peakHr?.value).toBe(201);
    expect(summary.heartRate.maxAerobicTe?.value).toBe(5);
    expect(summary.running?.longestRun?.value).toBeCloseTo(21.37, 2);
    expect(summary.running?.fastestRun?.formattedValue).toBe('6:04 /km');
    expect(summary.strength?.totalReps).toBe(120);
    expect(summary.places.totalPlaces).toBe(3);
  });

  it('supports English imperial CSV exports and falls back to latest available year', () => {
    const sample: Activity[] = [
      {
        'Activity Type': 'Running',
        Date: '2025-10-05 08:15:00',
        Title: 'Berlin Running',
        Distance: '6.2',
        Calories: '620',
        Time: '00:50:00',
        'Avg HR': '152',
        'Max HR': '174',
        'Avg Pace': '8:04',
      },
    ];

    const summary = service.analyzeYear(sample, 2026);

    expect(summary.year).toBe(2025);
    expect(summary.unit).toBe('mi');
    expect(summary.totalActivities).toBe(1);
    expect(summary.running?.fastestRun?.formattedValue).toBe('8:04 /mi');
    expect(summary.dominantTimeOfDay?.persona).toBe('Early Bird');
  });
});
