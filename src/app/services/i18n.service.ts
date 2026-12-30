import { Injectable, computed, signal } from '@angular/core';

export type AppLanguage = 'de' | 'en';

export interface Translations {
  // Upload page
  edition: string;
  eyebrowRecap: string;
  headlinePrefix: string;
  headlineSuffix: string;
  leadCopy: string;
  privacyNote: string;
  inputLabel: string;
  dropRelease: string;
  dropPrompt: string;
  dropHint: string;
  chooseFile: string;
  csvOnly: string;
  chooseFileAria: string;
  errNotCsv: string;
  errNoActivities: string;
  errParseFailed: string;
  howToExport: string;
  step1Prefix: string;
  step1Link: string;
  step1Suffix: string;
  step1ImportantLabel: string;
  step1ImportantText: string;
  step2: string;
  step3Prefix: string;
  step3Strong: string;
  step3Suffix: string;
  step4: string;
  footerDisclaimer: string;
  languageSwitchAria: string;

  // Wrapped controls & chrome
  slidesNavAria: string;
  goToSlideAria: (index: number, total: number, title: string) => string;
  replay: string;
  replayAria: string;
  downloadAll: string;
  downloadAllAria: string;
  exportingProgress: (current: number, total: number) => string;
  saveStory: string;
  saving: string;
  saveStoryAria: string;
  shareStory: string;
  shareStoryAria: string;
  downloadStory: string;
  sharing: string;
  shareTitle: (year: number) => string;
  shareText: (year: number) => string;
  sharedStatus: string;
  shareFailed: string;
  uploadAnotherAria: string;
  prevSlideAria: string;
  nextSlideAria: string;
  footerHint: string;
  savedSingleStatus: (filename: string) => string;
  savedAllStatus: (count: number, filename: string) => string;
  exportSingleFailed: string;
  exportAllFailed: string;
  slideAnnouncement: (index: number, total: number, title: string, statText: string) => string;

  // Slide common & chart labels
  hoursUnitShort: string;
  hoursLabel: string;
  sessionSingular: string;
  sessionPlural: string;
  hoursActivePerMonth: string;
  alsoPlayed: string;
  activitiesByWeekday: string;
  timeOfDayBreakdown: string;
  homeBase: string;
  destinationsExplored: string;
  topSports: string;
  recapSuffix: string;
  recapHint: string;
  storyFooterLeft: string;
  tableMonthCaption: string;
  tableColMonth: string;
  tableColHours: string;
  tableColActivities: string;

  // Months & Weekdays
  monthShort: readonly string[];
  monthFull: readonly string[];
  weekdayShort: readonly string[];
  weekdayFull: readonly string[];

  // Time of day & Personas
  todLabels: Record<'morning' | 'afternoon' | 'evening' | 'night', string>;
  personas: Record<'morning' | 'afternoon' | 'evening' | 'night', string>;
  aerobicTe: {
    overreaching: string;
    highlyImproving: string;
    improving: string;
    maintaining: string;
    recovery: string;
  };

  // Slide-specific copy
  introTitle: string;
  activitySingular: string;
  activityPlural: string;
  introSubtext: (hours: string, days: string, sportCount: number) => string;
  pillTotalTime: string;
  pillDistance: string;
  pillBurned: string;

  consistencyEyebrow: string;
  consistencyTitle: string;
  activeDaysUnit: string;
  consistencySubtext: (percent: number, year: number) => string;
  longestStreakLabel: string;
  daysInARow: (days: number) => string;

  monthlyEyebrow: string;
  peakMonthTitle: (monthName: string) => string;
  monthlySubtext: (count: number, hours: string, distance: string, unit: string) => string;

  topSportsEyebrow: string;
  topSportsTitle: string;
  topSportsSubtext: (sport: string, hours: string, count: number) => string;

  distanceEyebrow: string;
  distanceTitle: string;
  kilometersUnit: string;
  milesUnit: string;
  distanceSubtext: (marathons: string, year: number) => string;
  furthestDisciplineLabel: string;
  disciplineDetail: (distance: string, unit: string, count: number) => string;

  elevationEyebrow: string;
  elevationTitle: string;
  metersClimbedUnit: string;
  elevationSubtext: (everestMultiple: string, skiNote: string) => string;
  elevationSkiNote: (meters: string) => string;
  highestAltitudeLabel: string;
  biggestClimbLabel: string;

  energyEyebrow: string;
  energyTitle: string;
  energySubtext: (pizzas: string) => string;
  activityStepsLabel: string;
  activityStepsDetail: string;
  bodyBatteryLabel: string;
  bodyBatteryDetail: (charges: string) => string;
  biggestBurnLabel: string;

  runningEyebrow: string;
  runningTitle: string;
  runUnit: (unit: string) => string;
  runningSubtext: (count: number, outdoor: number, treadmill: number, hours: string) => string;
  longestRunLabel: string;
  fastestPaceLabel: string;
  avgRunLabel: string;
  avgDurationDetail: (dur: string) => string;
  hoursTotalSubdetail: (hours: string) => string;

  hrEyebrow: string;
  hrTitle: string;
  peakBpmUnit: string;
  hrSubtext: (title: string, date: string) => string;
  yearAvgHrLabel: string;
  yearAvgHrDetail: string;
  peakAerobicTeLabel: string;

  hallOfFameEyebrow: string;
  hallOfFameTitle: string;
  hallOfFameSubtext: string;
  longestSessionLabel: string;
  furthestSingleLabel: string;
  highestCalorieBurnLabel: string;
  ironSessionsLabel: string;
  workoutsValue: (count: number) => string;
  strengthHoursDetail: (hours: string) => string;
  repsTracked: (reps: string) => string;
  kcalBurned: (kcal: string) => string;

  routineEyebrow: string;
  routineSubtext: (percent: number, range: string, peakHour: number | null, favDay: string, favCount: number) => string;

  placesEyebrow: string;
  placesTitle: (count: number) => string;
  placesSubtext: (home: string, destCount: number) => string;

  seeYouEyebrow: (nextYear: number) => string;
  kpiActivities: string;
  kpiActiveTime: string;
  kpiDistance: string;
  kpiActiveDays: string;
  kpiCalories: string;
  kpiElevation: string;
  badgeStreak: (days: number) => string;
  badgePeakHr: (bpm: number) => string;
  badgePlaces: (count: number) => string;
  recapHeadline: string;
  recapHeroUnit: string;
  recapActiveDaysPrefix: string;
  recapActiveDaysSuffix: (daysInYear: number) => string;
  recapPercent: (percent: number) => string;
  recapHighlightsLabel: string;
  recapLongestActivityLabel: string;
  recapDays: (days: number) => string;
  recapCardAria: (year: number) => string;
}

const DE: Translations = {
  edition: 'Ausgabe',
  eyebrowRecap: '01 · Jahresrückblick',
  headlinePrefix: 'Dein',
  headlineSuffix: 'in Bewegung.',
  leadCopy:
    'Erstelle einen persönlichen Rückblick auf dein Garmin-Jahr mit wertvollen Insights zu deinen Aktivitäten.',
  privacyNote:
    'Die Datei mit deinen Aktivitäten wird nirgendwo hochgeladen. Die Auswertung findet ausschließlich auf deinem Gerät statt.',
  inputLabel: 'Eingabe // Activities.csv',
  dropRelease: 'Zum Analysieren loslassen',
  dropPrompt: 'Garmin-CSV hier ablegen',
  dropHint: 'Datei direkt in diesen Rahmen ziehen oder vom Gerät auswählen.',
  chooseFile: 'CSV-Datei auswählen',
  csvOnly: 'Nur .csv',
  chooseFileAria: 'Garmin Activities CSV-Datei auswählen',
  errNotCsv: 'Bitte wähle eine .csv-Datei aus Garmin Connect.',
  errNoActivities: 'In dieser CSV-Datei wurden keine Aktivitäten gefunden.',
  errParseFailed: 'Datei konnte nicht gelesen werden.',
  howToExport: 'So exportierst du deine Daten aus Garmin Connect',
  step1Prefix: 'Öffne die Seite',
  step1Link: 'Garmin Connect Aktivitäten',
  step1Suffix: 'in einem Desktop-Browser.',
  step1ImportantLabel: 'Wichtig:',
  step1ImportantText:
    'Wenn du ein Smartphone nutzt, dann fordere die Desktop-Ansicht der Seite an, da du sonst die Export-Funktion nicht nutzen kannst.',
  step2: 'Scrolle bis zum 1. Januar herunter, damit das gesamte Jahr geladen wird.',
  step3Prefix: 'Klicke oben rechts auf',
  step3Strong: 'CSV exportieren',
  step3Suffix: '.',
  step4: 'Ziehe die heruntergeladene Datei in den Rahmen oben oder nutze den Button oben, um die Datei auszuwählen.',
  footerDisclaimer: 'Inoffizielles Community-Projekt · Nicht mit Garmin Ltd. verbunden.',
  languageSwitchAria: 'Sprache wählen',

  slidesNavAria: 'Wrapped-Folien',
  goToSlideAria: (i, total, title) => `Zu Folie ${i} von ${total} wechseln: ${title}`,
  replay: 'Nochmal',
  replayAria: 'Von Folie 1 neu starten',
  downloadAll: 'Alle herunterladen',
  downloadAllAria: 'Alle Folien als 9:16-Smartphone-Story-PNGs im ZIP-Archiv herunterladen',
  exportingProgress: (current, total) => `Exportiere ${current}/${total}…`,
  saveStory: 'Story sichern',
  saving: 'Speichert…',
  saveStoryAria: 'Aktuelle Folie als 9:16-Smartphone-Story-PNG herunterladen',
  shareStory: 'Story teilen',
  shareStoryAria: 'Rückblick als 9:16-Story-Bild teilen, z. B. auf Instagram oder WhatsApp',
  downloadStory: 'Story herunterladen',
  sharing: 'Wird vorbereitet…',
  shareTitle: (year) => `Mein Garmin Wrapped ${year}`,
  shareText: (year) => `Mein Sportjahr ${year} in Zahlen 💪 #GarminWrapped`,
  sharedStatus: 'Story geteilt.',
  shareFailed: 'Teilen fehlgeschlagen. Die Story wurde stattdessen heruntergeladen.',
  uploadAnotherAria: 'Andere CSV-Datei hochladen',
  prevSlideAria: 'Vorherige Folie',
  nextSlideAria: 'Nächste Folie',
  footerHint: 'Pfeiltasten ← / → oder wischen · Export im 9:16-Story-Format (1080×1920)',
  savedSingleStatus: (filename) => `${filename} gespeichert.`,
  savedAllStatus: (count, filename) => `Alle ${count} Story-Bilder in ${filename} gespeichert.`,
  exportSingleFailed: 'Folie konnte nicht exportiert werden.',
  exportAllFailed: 'Alle Folien konnten nicht exportiert werden.',
  slideAnnouncement: (i, total, title, statText) => `Folie ${i} von ${total}. ${title}${statText}.`,

  hoursUnitShort: 'Std.',
  hoursLabel: 'Stunden',
  sessionSingular: 'Einheit',
  sessionPlural: 'Einheiten',
  hoursActivePerMonth: 'Aktive Stunden pro Monat',
  alsoPlayed: 'Außerdem aktiv',
  activitiesByWeekday: 'Aktivitäten nach Wochentag',
  timeOfDayBreakdown: 'Verteilung nach Tageszeit',
  homeBase: 'Heimatbasis',
  destinationsExplored: 'Entdeckte Orte',
  topSports: 'Top Sportarten',
  recapSuffix: 'Rückblick',
  recapHint: 'Teile deinen Rückblick als Story – perfekt für Instagram, WhatsApp & Co.',
  storyFooterLeft: 'MEIN JAHR IN GARMIN',
  tableMonthCaption: 'Monatliche Aktivitätsübersicht',
  tableColMonth: 'Monat',
  tableColHours: 'Stunden',
  tableColActivities: 'Aktivitäten',

  monthShort: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
  monthFull: [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ],
  weekdayShort: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
  weekdayFull: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],

  todLabels: {
    morning: 'Morgens',
    afternoon: 'Mittags',
    evening: 'Abends',
    night: 'Nachts',
  },
  personas: {
    morning: 'Frühaufsteher',
    afternoon: 'Mittags-Mover',
    evening: 'Abendsportler',
    night: 'Nachteule',
  },
  aerobicTe: {
    overreaching: 'Überlastend',
    highlyImproving: 'Stark aufbauend',
    improving: 'Formaufbauend',
    maintaining: 'Formerhaltend',
    recovery: 'Regenerativ',
  },

  introTitle: 'Dein Jahr in Bewegung',
  activitySingular: 'Aktivität',
  activityPlural: 'Aktivitäten',
  introSubtext: (hours, days, sportCount) =>
    `${hours} aktive Stunden – das sind ${days} volle Tage Bewegung in ${sportCount} ${sportCount === 1 ? 'Sportart' : 'Sportarten'}.`,
  pillTotalTime: 'Gesamtzeit',
  pillDistance: 'Distanz',
  pillBurned: 'Verbrannt',

  consistencyEyebrow: 'Konstanz',
  consistencyTitle: 'Drangeblieben',
  activeDaysUnit: 'Aktive Tage',
  consistencySubtext: (percent, year) => `Du warst an ${percent} % aller Tage in ${year} aktiv.`,
  longestStreakLabel: 'Längste Serie',
  daysInARow: (days) => `${days} Tage in Folge`,

  monthlyEyebrow: 'Monatsrhythmus',
  peakMonthTitle: (monthName) => `Stärkster Monat: ${monthName}`,
  monthlySubtext: (count, hours, distance, unit) =>
    `${count} Aktivitäten, ${hours} Stunden und ${distance} ${unit} in deinem aktivsten Monat.`,

  topSportsEyebrow: 'Top Disziplinen',
  topSportsTitle: 'Wofür deine Zeit draufging',
  topSportsSubtext: (sport, hours, count) =>
    `${sport} führt mit ${hours} Stunden in ${count} ${count === 1 ? 'Einheit' : 'Einheiten'}.`,

  distanceEyebrow: 'Zurückgelegte Distanz',
  distanceTitle: 'Weit gekommen',
  kilometersUnit: 'Kilometer',
  milesUnit: 'Meilen',
  distanceSubtext: (marathons, year) =>
    `Das entspricht ${marathons} Marathons über alle deine ${year}-Aktivitäten.`,
  furthestDisciplineLabel: 'Weiteste Sportart',
  disciplineDetail: (distance, unit, count) =>
    `${distance} ${unit} in ${count} ${count === 1 ? 'Einheit' : 'Einheiten'}`,

  elevationEyebrow: 'Höhenmeter',
  elevationTitle: 'Gipfelstürmer',
  metersClimbedUnit: 'Höhenmeter erklommen',
  elevationSubtext: (everestMultiple, skiNote) =>
    `Das ist ${everestMultiple}× die Höhe des Mount Everest aus eigener Kraft.${skiNote}`,
  elevationSkiNote: (meters) => ` Plus ${meters} m auf der Skipiste!`,
  highestAltitudeLabel: 'Höchster Punkt',
  biggestClimbLabel: 'Größter Einzelanstieg',

  energyEyebrow: 'Energie & Schritte',
  energyTitle: 'Verbrannte Energie',
  energySubtext: (pizzas) => `Ungefähr ${pizzas} ganze Pizzen an Energie in Bewegung umgesetzt.`,
  activityStepsLabel: 'Schritte in Aktivitäten',
  activityStepsDetail: 'Während deiner Workouts gemessen',
  bodyBatteryLabel: 'Body Battery verbraucht',
  bodyBatteryDetail: (charges) => `${charges} volle Akkuladungen`,
  biggestBurnLabel: 'Höchster Einzelverbrauch',

  runningEyebrow: 'Lauf-Spotlight',
  runningTitle: 'Auf der Strecke',
  runUnit: (unit) => `${unit} gelaufen`,
  runningSubtext: (count, outdoor, treadmill, hours) => {
    const split = treadmill > 0 ? ` (${outdoor} draußen, ${treadmill} Laufband)` : '';
    return `${count} Läufe${split} mit insgesamt ${hours} Stunden.`;
  },
  longestRunLabel: 'Längster Lauf',
  fastestPaceLabel: 'Schnellstes Tempo',
  avgRunLabel: 'Durchschnittslauf',
  avgDurationDetail: (dur) => `Ø ${dur} pro Lauf`,
  hoursTotalSubdetail: (hours) => `${hours} Std. gesamt`,

  hrEyebrow: 'Herz-Kreislauf',
  hrTitle: 'Vollgas am Limit',
  peakBpmUnit: 'Max. Puls (bpm)',
  hrSubtext: (title, date) => `Gemessen bei „${title}“ am ${date}.`,
  yearAvgHrLabel: 'Jahres-Ø Puls',
  yearAvgHrDetail: 'Über alle erfassten Workouts',
  peakAerobicTeLabel: 'Höchster Aerober TE',

  hallOfFameEyebrow: 'Hall of Fame',
  hallOfFameTitle: 'Deine Highlights',
  hallOfFameSubtext: 'Deine größten Einzelleistungen des gesamten Jahres.',
  longestSessionLabel: 'Längste Einheit',
  furthestSingleLabel: 'Weiteste Einzelaktivität',
  highestCalorieBurnLabel: 'Meiste Kalorien',
  ironSessionsLabel: 'Krafttraining',
  workoutsValue: (count) => `${count} Workouts`,
  strengthHoursDetail: (hours) => `${hours} Stunden Krafttraining`,
  repsTracked: (reps) => `${reps} Wiederholungen erfasst`,
  kcalBurned: (kcal) => `${kcal} kcal verbrannt`,

  routineEyebrow: 'Trainings-Typ',
  routineSubtext: (percent, range, peakHour, favDay, favCount) => {
    const peakText =
      peakHour !== null ? ` mit Spitze gegen ${String(peakHour).padStart(2, '0')}:00 Uhr` : '';
    return `${percent} % deiner Einheiten starteten zwischen ${range}${peakText}. ${favDay} ist dein Lieblingstag (${favCount} Einheiten).`;
  },

  placesEyebrow: 'Abenteuer-Karte',
  placesTitle: (count) => `${count} Orte entdeckt`,
  placesSubtext: (home, destCount) =>
    `Von täglichen Runden rund um ${home} bis zu ${destCount} Zielen unterwegs.`,

  seeYouEyebrow: (nextYear) => `Bis ${nextYear}`,
  kpiActivities: 'Aktivitäten',
  kpiActiveTime: 'Aktive Zeit',
  kpiDistance: 'Distanz',
  kpiActiveDays: 'Aktive Tage',
  kpiCalories: 'Kalorien',
  kpiElevation: 'Höhenmeter',
  badgeStreak: (days) => `${days}-Tage-Serie`,
  badgePeakHr: (bpm) => `${bpm} bpm Spitze`,
  badgePlaces: (count) => `${count} Orte`,
  recapHeadline: 'Mein Sportjahr',
  recapHeroUnit: 'Stunden aktiv',
  recapActiveDaysPrefix: 'an ',
  recapActiveDaysSuffix: (daysInYear) => ` von ${daysInYear} Tagen`,
  recapPercent: (percent) => `${percent} %`,
  recapHighlightsLabel: 'Highlights',
  recapLongestActivityLabel: 'Längste Aktivität',
  recapDays: (days) => (days === 1 ? '1 Tag' : `${days} Tage`),
  recapCardAria: (year) => `Garmin Wrapped ${year} – Zusammenfassung`,
};

const EN: Translations = {
  edition: 'Edition',
  eyebrowRecap: '01 · Annual Activity Recap',
  headlinePrefix: 'Your',
  headlineSuffix: 'in motion.',
  leadCopy:
    'Get a personal recap of your Garmin year with valuable insights into your activities.',
  privacyNote:
    'The file with your activities is never uploaded anywhere. Analysis happens exclusively on your device.',
  inputLabel: 'Input // Activities.csv',
  dropRelease: 'Release to analyze',
  dropPrompt: 'Drop your Garmin CSV',
  dropHint: 'Drag a file straight into this frame or pick it from disk.',
  chooseFile: 'Choose CSV file',
  csvOnly: '.csv only',
  chooseFileAria: 'Choose Garmin Activities CSV file',
  errNotCsv: 'Please choose a .csv file exported from Garmin Connect.',
  errNoActivities: 'No activities were found in that CSV file.',
  errParseFailed: 'Failed to parse file.',
  howToExport: 'How to export from Garmin Connect',
  step1Prefix: 'Open the',
  step1Link: 'Garmin Connect Activities',
  step1Suffix: 'page in a desktop browser.',
  step1ImportantLabel: 'Important:',
  step1ImportantText:
    'If you are using a smartphone, request the desktop version of the page, otherwise the export option will not be available.',
  step2: 'Scroll down to January 1 so Garmin loads the full year.',
  step3Prefix: 'Click',
  step3Strong: 'Export CSV',
  step3Suffix: 'in the top-right corner.',
  step4: 'Drop the downloaded file into the frame above or use the button above to select the file.',
  footerDisclaimer: 'Unofficial community project · Not affiliated with Garmin Ltd.',
  languageSwitchAria: 'Select language',

  slidesNavAria: 'Wrapped slides',
  goToSlideAria: (i, total, title) => `Go to slide ${i} of ${total}: ${title}`,
  replay: 'Replay',
  replayAria: 'Replay from slide 1',
  downloadAll: 'Download All',
  downloadAllAria: 'Download all slides as 9:16 smartphone story PNGs in a ZIP archive',
  exportingProgress: (current, total) => `Exporting ${current}/${total}…`,
  saveStory: 'Save Story',
  saving: 'Saving…',
  saveStoryAria: 'Download current slide as 9:16 smartphone story PNG',
  shareStory: 'Share Story',
  shareStoryAria: 'Share recap as a 9:16 story image, e.g. to Instagram or WhatsApp',
  downloadStory: 'Download Story',
  sharing: 'Preparing…',
  shareTitle: (year) => `My Garmin Wrapped ${year}`,
  shareText: (year) => `My ${year} in sport, by the numbers 💪 #GarminWrapped`,
  sharedStatus: 'Story shared.',
  shareFailed: 'Sharing failed. The story was downloaded instead.',
  uploadAnotherAria: 'Upload a different CSV file',
  prevSlideAria: 'Previous slide',
  nextSlideAria: 'Next slide',
  footerHint: 'Use ← / → arrow keys or swipe · Exports in 9:16 Story format (1080×1920)',
  savedSingleStatus: (filename) => `Saved ${filename}.`,
  savedAllStatus: (count, filename) => `Saved all ${count} story screenshots in ${filename}.`,
  exportSingleFailed: 'Failed to export slide image.',
  exportAllFailed: 'Failed to export all slide images.',
  slideAnnouncement: (i, total, title, statText) => `Slide ${i} of ${total}. ${title}${statText}.`,

  hoursUnitShort: 'hrs',
  hoursLabel: 'Hours',
  sessionSingular: 'session',
  sessionPlural: 'sessions',
  hoursActivePerMonth: 'Hours active per month',
  alsoPlayed: 'Also played',
  activitiesByWeekday: 'Activities by Day of Week',
  timeOfDayBreakdown: 'Time of Day Breakdown',
  homeBase: 'Home Base',
  destinationsExplored: 'Destinations Explored',
  topSports: 'Top Sports',
  recapSuffix: 'Recap',
  recapHint: 'Share your recap as a story – made for Instagram, WhatsApp & more.',
  storyFooterLeft: 'MY YEAR IN GARMIN',
  tableMonthCaption: 'Monthly activity summary',
  tableColMonth: 'Month',
  tableColHours: 'Hours',
  tableColActivities: 'Activities',

  monthShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  monthFull: [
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
  ],
  weekdayShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  weekdayFull: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],

  todLabels: {
    morning: 'Morning',
    afternoon: 'Afternoon',
    evening: 'Evening',
    night: 'Night',
  },
  personas: {
    morning: 'Early Bird',
    afternoon: 'Midday Mover',
    evening: 'Evening Athlete',
    night: 'Night Owl',
  },
  aerobicTe: {
    overreaching: 'Overreaching effort',
    highlyImproving: 'Highly improving',
    improving: 'Improving fitness',
    maintaining: 'Maintaining base',
    recovery: 'Recovery effort',
  },

  introTitle: 'Your Year in Motion',
  activitySingular: 'Activity',
  activityPlural: 'Activities',
  introSubtext: (hours, days, sportCount) =>
    `${hours} hours active — that's ${days} full days of movement across ${sportCount} ${sportCount === 1 ? 'sport' : 'sports'}.`,
  pillTotalTime: 'Total Time',
  pillDistance: 'Distance',
  pillBurned: 'Burned',

  consistencyEyebrow: 'Consistency',
  consistencyTitle: 'Showing Up',
  activeDaysUnit: 'Active Days',
  consistencySubtext: (percent, year) => `You logged an activity on ${percent}% of all days in ${year}.`,
  longestStreakLabel: 'Longest Streak',
  daysInARow: (days) => `${days} days in a row`,

  monthlyEyebrow: 'Monthly Rhythm',
  peakMonthTitle: (monthName) => `Peak Month: ${monthName}`,
  monthlySubtext: (count, hours, distance, unit) =>
    `${count} activities, ${hours} hours, and ${distance} ${unit} in your biggest month.`,

  topSportsEyebrow: 'Top Disciplines',
  topSportsTitle: 'Where Your Time Went',
  topSportsSubtext: (sport, hours, count) =>
    `${sport} led the way with ${hours} hours across ${count} ${count === 1 ? 'session' : 'sessions'}.`,

  distanceEyebrow: 'Distance Covered',
  distanceTitle: 'Going the Distance',
  kilometersUnit: 'Kilometers',
  milesUnit: 'Miles',
  distanceSubtext: (marathons, year) =>
    `That's ${marathons} marathons covered across all your ${year} activities.`,
  furthestDisciplineLabel: 'Furthest Discipline',
  disciplineDetail: (distance, unit, count) =>
    `${distance} ${unit} across ${count} ${count === 1 ? 'session' : 'sessions'}`,

  elevationEyebrow: 'Vertical Gain',
  elevationTitle: 'Chasing Summits',
  metersClimbedUnit: 'Meters Climbed',
  elevationSubtext: (everestMultiple, skiNote) =>
    `That's ${everestMultiple}× the height of Mount Everest under your own power.${skiNote}`,
  elevationSkiNote: (meters) => ` Plus ${meters} m on the ski slopes!`,
  highestAltitudeLabel: 'Highest Altitude Reached',
  biggestClimbLabel: 'Biggest Single Climb',

  energyEyebrow: 'Energy & Steps',
  energyTitle: 'Fuel Burned',
  energySubtext: (pizzas) => `Roughly ${pizzas} whole pizzas worth of energy spent in motion.`,
  activityStepsLabel: 'Activity Steps',
  activityStepsDetail: 'Recorded during workouts',
  bodyBatteryLabel: 'Body Battery Spent',
  bodyBatteryDetail: (charges) => `${charges} full battery drains`,
  biggestBurnLabel: 'Biggest Burn',

  runningEyebrow: 'Running Spotlight',
  runningTitle: 'On the Run',
  runUnit: (unit) => `${unit} Run`,
  runningSubtext: (count, outdoor, treadmill, hours) => {
    const split = treadmill > 0 ? ` (${outdoor} outdoor, ${treadmill} indoor)` : '';
    return `${count} runs${split} totaling ${hours} hours.`;
  },
  longestRunLabel: 'Longest Run',
  fastestPaceLabel: 'Fastest Pace',
  avgRunLabel: 'Average Run',
  avgDurationDetail: (dur) => `${dur} avg duration`,
  hoursTotalSubdetail: (hours) => `${hours} hrs total`,

  hrEyebrow: 'Cardio Intensity',
  hrTitle: 'Heart Pounding',
  peakBpmUnit: 'Peak BPM',
  hrSubtext: (title, date) => `Recorded during ${title} on ${date}.`,
  yearAvgHrLabel: 'Year Average HR',
  yearAvgHrDetail: 'Across all tracked workouts',
  peakAerobicTeLabel: 'Peak Aerobic Effect',

  hallOfFameEyebrow: 'Hall of Fame',
  hallOfFameTitle: 'Standout Sessions',
  hallOfFameSubtext: 'Your biggest single-day efforts of the entire year.',
  longestSessionLabel: 'Longest Session',
  furthestSingleLabel: 'Furthest Single Activity',
  highestCalorieBurnLabel: 'Highest Calorie Burn',
  ironSessionsLabel: 'Iron Sessions',
  workoutsValue: (count) => `${count} workouts`,
  strengthHoursDetail: (hours) => `${hours} hours of strength`,
  repsTracked: (reps) => `${reps} reps tracked`,
  kcalBurned: (kcal) => `${kcal} kcal burned`,

  routineEyebrow: 'Training Persona',
  routineSubtext: (percent, range, peakHour, favDay, favCount) => {
    const peakText =
      peakHour !== null ? `, peaking around ${String(peakHour).padStart(2, '0')}:00` : '';
    return `${percent}% of your workouts started between ${range}${peakText}. ${favDay} is your favorite day (${favCount} sessions).`;
  },

  placesEyebrow: 'Adventure Map',
  placesTitle: (count) => `${count} Places Explored`,
  placesSubtext: (home, destCount) =>
    `From daily sessions around ${home} to ${destCount} destinations on the road.`,

  seeYouEyebrow: (nextYear) => `See You in ${nextYear}`,
  kpiActivities: 'Activities',
  kpiActiveTime: 'Active Time',
  kpiDistance: 'Distance',
  kpiActiveDays: 'Active Days',
  kpiCalories: 'Calories',
  kpiElevation: 'Elevation',
  badgeStreak: (days) => `${days}-Day Streak`,
  badgePeakHr: (bpm) => `${bpm} bpm Peak`,
  badgePlaces: (count) => `${count} Places`,
  recapHeadline: 'My Year in Sport',
  recapHeroUnit: 'hours active',
  recapActiveDaysPrefix: 'on ',
  recapActiveDaysSuffix: (daysInYear) => ` of ${daysInYear} days`,
  recapPercent: (percent) => `${percent}%`,
  recapHighlightsLabel: 'Highlights',
  recapLongestActivityLabel: 'Longest Activity',
  recapDays: (days) => (days === 1 ? '1 day' : `${days} days`),
  recapCardAria: (year) => `Garmin Wrapped ${year} – summary`,
};

const STORAGE_KEY = 'garmin-wrapped-lang';

@Injectable({
  providedIn: 'root',
})
export class I18nService {
  readonly lang = signal<AppLanguage>(this.detectInitialLanguage());
  readonly t = computed<Translations>(() => (this.lang() === 'de' ? DE : EN));
  readonly locale = computed<string>(() => (this.lang() === 'de' ? 'de-DE' : 'en-US'));

  setLanguage(next: AppLanguage): void {
    this.lang.set(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors in private contexts
    }
  }

  formatInt(value: number): string {
    return Math.round(value).toLocaleString(this.locale());
  }

  formatDecimal(value: number, fractionDigits = 1): string {
    return value.toLocaleString(this.locale(), {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
  }

  formatShortDate(dayKey: string): string {
    if (!dayKey) return '';
    const parts = dayKey.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return dayKey;
    const month = this.t().monthShort[parts[1] - 1] ?? '';
    return this.lang() === 'de' ? `${parts[2]}. ${month}` : `${month} ${parts[2]}`;
  }

  describeAerobicTe(te: number): string {
    const labels = this.t().aerobicTe;
    if (te >= 5.0) return labels.overreaching;
    if (te >= 4.0) return labels.highlyImproving;
    if (te >= 3.0) return labels.improving;
    if (te >= 2.0) return labels.maintaining;
    return labels.recovery;
  }

  private detectInitialLanguage(): AppLanguage {
    try {
      const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
      if (saved === 'de' || saved === 'en') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }

    const browserLang = typeof navigator !== 'undefined' ? navigator.language?.toLowerCase() : '';
    const initial: AppLanguage = browserLang.startsWith('de') ? 'de' : 'en';
    if (typeof document !== 'undefined') {
      document.documentElement.lang = initial;
    }
    return initial;
  }
}
