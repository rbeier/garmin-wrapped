export type SlideLayout =
  | 'hero'
  | 'monthly-chart'
  | 'ranked-sports'
  | 'elevation'
  | 'metrics-grid'
  | 'routine'
  | 'places'
  | 'summary-card';

export interface SlidePalette {
  from: string;
  via: string;
  to: string;
  accent: string;
  glow: string;
}

export interface SlidePill {
  label: string;
  value: string;
}

export interface SlideCallout {
  label: string;
  value: string;
  detail?: string;
}

export interface SlideCard {
  label: string;
  value: string;
  detail?: string;
  subdetail?: string;
}

export interface SlideMonthBar {
  label: string;
  fullName: string;
  hours: number;
  count: number;
  percentHeight: number;
  isPeak: boolean;
}

export interface SlideRankedSport {
  rank: number;
  name: string;
  hours: string;
  count: number;
  distance?: string;
  percentWidth: number;
}

export interface SlideWeekdayBar {
  label: string;
  fullName: string;
  count: number;
  percentHeight: number;
  isPeak: boolean;
}

export interface SlideTimeSegment {
  label: string;
  range: string;
  count: number;
  percent: number;
  isDominant: boolean;
}

export interface SlidePlace {
  name: string;
  count: number;
}

export interface SlideSummarySport {
  rank: number;
  name: string;
  value: string;
}

export type SlideSummaryHighlightIcon = 'footprints' | 'timer' | 'flame';

export interface SlideSummaryHighlight {
  icon: SlideSummaryHighlightIcon;
  label: string;
  value: string;
}

export interface SlideSummaryCardData {
  year: number;
  headline: string;
  heroValue: string;
  heroUnit: string;
  activeDaysPrefix: string;
  activeDaysValue: string;
  activeDaysSuffix: string;
  activeDaysPercent: number;
  activeDaysPercentLabel: string;
  kpis: SlidePill[];
  topSports: SlideSummarySport[];
  highlights: SlideSummaryHighlight[];
}

export interface WrappedSlide {
  id: string;
  layout: SlideLayout;
  eyebrow: string;
  icon: string;
  title: string;
  stat?: string | number;
  unit?: string;
  subtext?: string;
  gradientClass: string;
  accentClass: string;
  palette: SlidePalette;
  pills?: SlidePill[];
  callout?: SlideCallout;
  cards?: SlideCard[];
  months?: SlideMonthBar[];
  rankedSports?: SlideRankedSport[];
  otherSports?: string[];
  weekdays?: SlideWeekdayBar[];
  timeOfDay?: SlideTimeSegment[];
  homeBase?: SlidePlace;
  destinations?: SlidePlace[];
  summary?: SlideSummaryCardData;
}
