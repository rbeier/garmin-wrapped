import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import config from '../../../app.config.json';
import { Activity, YearSummary } from '../../types/Activity';
import { SlideCard, SlidePill, SlideSummaryHighlight, WrappedSlide } from '../../types/Slide';
import { ActivityService } from '../../services/activity.service';
import { AppLanguage, I18nService, Translations } from '../../services/i18n.service';
import { StoryRendererService } from '../../services/story-renderer.service';
import { ZipEntry, ZipService } from '../../services/zip.service';
import { StatSlideComponent } from '../stat-slide/stat-slide.component';

interface AppConfig {
  targetYear?: number;
}

interface ExportProgress {
  mode: 'single' | 'all' | 'share';
  current: number;
  total: number;
}

interface PreparedShareFile {
  slide: WrappedSlide;
  file: File;
}

@Component({
  selector: 'app-wrapped-container',
  imports: [StatSlideComponent, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './wrapped.component.html',
  host: {
    '(window:keydown)': 'onKeydown($event)',
  },
})
export class WrappedContainerComponent {
  private readonly activityService = inject(ActivityService);
  private readonly storyRenderer = inject(StoryRendererService);
  private readonly zipService = inject(ZipService);
  readonly i18n = inject(I18nService);

  readonly activities = input.required<Activity[]>();
  readonly resetRequested = output<void>();

  readonly currentIndex = signal(0);
  readonly exportProgress = signal<ExportProgress | null>(null);
  readonly statusAnnouncement = signal('');

  readonly isExporting = computed(() => this.exportProgress() !== null);

  /** Whether the browser can hand image files to the native share sheet (Instagram, WhatsApp, …). */
  readonly canShareFiles = this.detectFileShareSupport();

  private preparedShare: PreparedShareFile | null = null;

  /**
   * Pre-render the recap story as soon as the final slide is shown, so the share sheet can open
   * immediately on tap (some browsers drop the user-activation if we render after the click).
   */
  private readonly prepareRecapShare = effect(() => {
    const slide = this.currentSlide();
    if (!this.canShareFiles || slide?.layout !== 'summary-card') return;
    if (this.preparedShare?.slide === slide) return;
    const year = untracked(() => this.summary().year);
    untracked(() => {
      void this.createShareFile(slide, year)
        .then((file) => {
          this.preparedShare = { slide, file };
        })
        .catch((error: unknown) => console.warn('Share pre-render failed:', error));
    });
  });

  private touchStartX: number | null = null;
  private touchStartY: number | null = null;

  readonly summary = computed<YearSummary>(() => {
    const targetYear = (config as AppConfig).targetYear ?? 2026;
    return this.activityService.analyzeYear(this.activities(), targetYear);
  });

  readonly slides = computed<WrappedSlide[]>(() =>
    this.buildSlides(this.summary(), this.i18n.t())
  );

  readonly currentSlide = computed<WrappedSlide | null>(() => {
    const list = this.slides();
    const index = Math.min(this.currentIndex(), Math.max(list.length - 1, 0));
    return list[index] ?? null;
  });

  readonly slideAnnouncement = computed<string>(() => {
    const status = this.statusAnnouncement();
    if (status) return status;
    const slide = this.currentSlide();
    if (!slide) return '';
    const statText = slide.stat !== undefined ? `: ${slide.stat} ${slide.unit ?? ''}`.trim() : '';
    return this.i18n.t().slideAnnouncement(
      this.currentIndex() + 1,
      this.slides().length,
      slide.title,
      statText
    );
  });

  setLanguage(lang: AppLanguage): void {
    this.statusAnnouncement.set('');
    this.i18n.setLanguage(lang);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || this.isExporting()) return;

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        this.next();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.prev();
        break;
      case 'Home':
        event.preventDefault();
        this.goTo(0);
        break;
      case 'End':
        event.preventDefault();
        this.goTo(this.slides().length - 1);
        break;
      case 'Escape':
        event.preventDefault();
        this.resetApp();
        break;
    }
  }

  onTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1) return;
    this.touchStartX = event.touches[0].clientX;
    this.touchStartY = event.touches[0].clientY;
  }

  onTouchEnd(event: TouchEvent): void {
    if (this.touchStartX === null || this.touchStartY === null || event.changedTouches.length !== 1) {
      return;
    }
    const dx = event.changedTouches[0].clientX - this.touchStartX;
    const dy = event.changedTouches[0].clientY - this.touchStartY;
    this.touchStartX = null;
    this.touchStartY = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        this.next();
      } else {
        this.prev();
      }
    }
  }

  next(): void {
    this.statusAnnouncement.set('');
    const maxIndex = this.slides().length - 1;
    this.currentIndex.update((i) => (i < maxIndex ? i + 1 : i));
  }

  prev(): void {
    this.statusAnnouncement.set('');
    this.currentIndex.update((i) => (i > 0 ? i - 1 : i));
  }

  goTo(index: number): void {
    this.statusAnnouncement.set('');
    const maxIndex = this.slides().length - 1;
    if (index >= 0 && index <= maxIndex) {
      this.currentIndex.set(index);
    }
  }

  resetApp(): void {
    this.resetRequested.emit();
  }

  async shareSlide(): Promise<void> {
    const slide = this.currentSlide();
    if (!slide || this.isExporting()) return;

    if (!this.canShareFiles) {
      await this.downloadSlide();
      return;
    }

    const year = this.summary().year;
    const tr = this.i18n.t();
    this.exportProgress.set({ mode: 'share', current: 1, total: 1 });
    let file: File | null = null;
    try {
      file =
        this.preparedShare?.slide === slide
          ? this.preparedShare.file
          : await this.createShareFile(slide, year);
      await navigator.share({
        files: [file],
        title: tr.shareTitle(year),
        text: tr.shareText(year),
      });
      this.statusAnnouncement.set(tr.sharedStatus);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        // User closed the share sheet – nothing to do.
        this.statusAnnouncement.set('');
      } else {
        console.error('Sharing failed:', error);
        if (file) {
          this.triggerDownload(file, file.name);
        }
        this.statusAnnouncement.set(tr.shareFailed);
      }
    } finally {
      this.exportProgress.set(null);
    }
  }

  async downloadSlide(): Promise<void> {
    const slide = this.currentSlide();
    if (!slide || this.isExporting()) return;

    const year = this.summary().year;
    this.exportProgress.set({ mode: 'single', current: 1, total: 1 });
    try {
      const pngBlob = await this.storyRenderer.renderSlideToPng(slide, year);
      const idx = String(this.currentIndex() + 1).padStart(2, '0');
      const filename = `garmin-wrapped-${year}-${idx}-${slide.id}.png`;
      this.triggerDownload(pngBlob, filename);
      this.statusAnnouncement.set(this.i18n.t().savedSingleStatus(filename));
    } catch (error) {
      console.error('Screenshot failed:', error);
      this.statusAnnouncement.set(this.i18n.t().exportSingleFailed);
    } finally {
      this.exportProgress.set(null);
    }
  }

  async downloadAllSlides(): Promise<void> {
    const allSlides = this.slides();
    if (allSlides.length === 0 || this.isExporting()) return;

    const entries: ZipEntry[] = [];
    const year = this.summary().year;

    try {
      for (let i = 0; i < allSlides.length; i++) {
        const slide = allSlides[i];
        this.exportProgress.set({ mode: 'all', current: i + 1, total: allSlides.length });
        const pngBlob = await this.storyRenderer.renderSlideToPng(slide, year);
        const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
        const idx = String(i + 1).padStart(2, '0');
        entries.push({
          filename: `garmin-wrapped-${year}-${idx}-${slide.id}.png`,
          data: pngBytes,
        });
      }

      const zipBlob = this.zipService.createZipBlob(entries);
      const zipName = `garmin-wrapped-${year}-stories.zip`;
      this.triggerDownload(zipBlob, zipName);
      this.statusAnnouncement.set(this.i18n.t().savedAllStatus(allSlides.length, zipName));
    } catch (error) {
      console.error('Batch screenshot export failed:', error);
      this.statusAnnouncement.set(this.i18n.t().exportAllFailed);
    } finally {
      this.exportProgress.set(null);
    }
  }

  private async createShareFile(slide: WrappedSlide, year: number): Promise<File> {
    const pngBlob = await this.storyRenderer.renderSlideToPng(slide, year);
    return new File([pngBlob], `garmin-wrapped-${year}-${slide.id}.png`, { type: 'image/png' });
  }

  private detectFileShareSupport(): boolean {
    try {
      if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') {
        return false;
      }
      const probe = new File([new Uint8Array([0])], 'probe.png', { type: 'image/png' });
      return navigator.canShare({ files: [probe] });
    } catch {
      return false;
    }
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private buildSlides(s: YearSummary, tr: Translations): WrappedSlide[] {
    const slides: WrappedSlide[] = [];
    const totalHours = s.totalDuration / 3600;
    const totalDays = totalHours / 24;
    const unitLabel = s.unit === 'km' ? tr.kilometersUnit : tr.milesUnit;
    const fmtInt = (n: number) => this.i18n.formatInt(n);
    const fmtDec = (n: number, digits = 1) => this.i18n.formatDecimal(n, digits);
    const fmtDate = (d: string) => this.i18n.formatShortDate(d);

    // 1. Intro — Year in Motion
    slides.push({
      id: 'intro',
      layout: 'hero',
      eyebrow: `${s.year} Garmin Wrapped`,
      icon: 'sparkles',
      title: tr.introTitle,
      stat: fmtInt(s.totalActivities),
      unit: s.totalActivities === 1 ? tr.activitySingular : tr.activityPlural,
      subtext: tr.introSubtext(fmtDec(totalHours), fmtDec(totalDays), s.sports.length),
      gradientClass: 'bg-gradient-to-br from-rose-700 via-pink-900 to-slate-950',
      accentClass: 'text-pink-200',
      palette: {
        from: '#be123c',
        via: '#831843',
        to: '#020617',
        accent: '#fbcfe8',
        glow: 'rgba(244, 63, 94, 0.25)',
      },
      pills: [
        { label: tr.pillTotalTime, value: `${fmtInt(totalHours)} ${tr.hoursUnitShort}` },
        { label: tr.pillDistance, value: `${fmtInt(s.totalDistance)} ${s.unit}` },
        ...(s.totalCalories > 0
          ? [{ label: tr.pillBurned, value: `${fmtInt(s.totalCalories)} kcal` }]
          : []),
      ],
    });

    // 2. Consistency & Longest Streak
    const streakRange =
      s.streak.startDate && s.streak.endDate
        ? `${fmtDate(s.streak.startDate)} – ${fmtDate(s.streak.endDate)}`
        : undefined;

    slides.push({
      id: 'consistency',
      layout: 'hero',
      eyebrow: tr.consistencyEyebrow,
      icon: 'calendar',
      title: tr.consistencyTitle,
      stat: s.activeDays,
      unit: tr.activeDaysUnit,
      subtext: tr.consistencySubtext(s.activeDaysPercent, s.year),
      gradientClass: 'bg-gradient-to-br from-orange-700 via-red-900 to-slate-950',
      accentClass: 'text-amber-200',
      palette: {
        from: '#c2410c',
        via: '#7f1d1d',
        to: '#020617',
        accent: '#fde68a',
        glow: 'rgba(249, 115, 22, 0.24)',
      },
      callout:
        s.streak.length > 1
          ? {
              label: tr.longestStreakLabel,
              value: tr.daysInARow(s.streak.length),
              detail: streakRange,
            }
          : undefined,
    });

    // 3. Monthly Rhythm Bar Chart
    if (s.peakMonth) {
      const peakMonthName = tr.monthFull[s.peakMonth.monthIndex] ?? s.peakMonth.fullName;
      const maxHours = Math.max(...s.monthly.map((m) => m.totalDuration / 3600), 1);
      slides.push({
        id: 'monthly-rhythm',
        layout: 'monthly-chart',
        eyebrow: tr.monthlyEyebrow,
        icon: 'clock',
        title: tr.peakMonthTitle(peakMonthName),
        stat: fmtDec(s.peakMonth.totalDuration / 3600),
        unit: tr.hoursLabel,
        subtext: tr.monthlySubtext(
          s.peakMonth.count,
          fmtDec(s.peakMonth.totalDuration / 3600),
          fmtInt(s.peakMonth.totalDistance),
          s.unit
        ),
        gradientClass: 'bg-gradient-to-br from-indigo-800 via-violet-950 to-slate-950',
        accentClass: 'text-indigo-200',
        palette: {
          from: '#3730a3',
          via: '#2e1065',
          to: '#020617',
          accent: '#c7d2fe',
          glow: 'rgba(99, 102, 241, 0.25)',
        },
        months: s.monthly.map((m) => {
          const hrs = Number((m.totalDuration / 3600).toFixed(0));
          const rawHrs = m.totalDuration / 3600;
          return {
            label: tr.monthShort[m.monthIndex] ?? m.label,
            fullName: tr.monthFull[m.monthIndex] ?? m.fullName,
            hours: hrs,
            count: m.count,
            percentHeight: rawHrs > 0 ? Math.max(10, Math.round((rawHrs / maxHours) * 100)) : 4,
            isPeak: m.monthIndex === s.peakMonth?.monthIndex,
          };
        }),
      });
    }

    // 4. Top Sports Ranked Breakdown
    if (s.sports.length > 0) {
      const top5 = s.sports.slice(0, 5);
      const others = s.sports.slice(5).map((sp) => sp.type);
      const maxDur = Math.max(top5[0].totalDuration, 1);

      slides.push({
        id: 'top-sports',
        layout: 'ranked-sports',
        eyebrow: tr.topSportsEyebrow,
        icon: 'trophy',
        title: tr.topSportsTitle,
        subtext: tr.topSportsSubtext(
          top5[0].type,
          fmtDec(top5[0].totalDuration / 3600),
          top5[0].count
        ),
        gradientClass: 'bg-gradient-to-br from-purple-800 via-indigo-950 to-slate-950',
        accentClass: 'text-purple-200',
        palette: {
          from: '#6b21a8',
          via: '#1e1b4b',
          to: '#020617',
          accent: '#e9d5ff',
          glow: 'rgba(168, 85, 247, 0.24)',
        },
        rankedSports: top5.map((sp, idx) => ({
          rank: idx + 1,
          name: sp.type,
          hours: `${fmtDec(sp.totalDuration / 3600)} ${tr.hoursUnitShort}`,
          count: sp.count,
          distance: sp.totalDistance >= 1 ? `${fmtInt(sp.totalDistance)} ${s.unit}` : undefined,
          percentWidth: Math.max(12, Math.round((sp.totalDuration / maxDur) * 100)),
        })),
        otherSports: others,
      });
    }

    // 5. Total Distance Covered
    if (s.totalDistance > 0) {
      const marathonDist = s.unit === 'km' ? 42.195 : 26.219;
      const marathons = fmtDec(s.totalDistance / marathonDist);
      const topDistSport = [...s.sports].sort((a, b) => b.totalDistance - a.totalDistance)[0];

      slides.push({
        id: 'distance',
        layout: 'hero',
        eyebrow: tr.distanceEyebrow,
        icon: 'compass',
        title: tr.distanceTitle,
        stat: fmtInt(s.totalDistance),
        unit: unitLabel,
        subtext: tr.distanceSubtext(marathons, s.year),
        gradientClass: 'bg-gradient-to-br from-sky-700 via-blue-950 to-slate-950',
        accentClass: 'text-sky-200',
        palette: {
          from: '#0369a1',
          via: '#172554',
          to: '#020617',
          accent: '#bae6fd',
          glow: 'rgba(14, 165, 233, 0.25)',
        },
        callout:
          topDistSport && topDistSport.totalDistance > 0
            ? {
                label: tr.furthestDisciplineLabel,
                value: topDistSport.type,
                detail: tr.disciplineDetail(
                  fmtInt(topDistSport.totalDistance),
                  s.unit,
                  topDistSport.count
                ),
              }
            : undefined,
      });
    }

    // 6. Climbing & Elevation
    if (s.elevation.totalHumanElevation >= 100) {
      const elevCards: SlideCard[] = [];
      if (s.elevation.highestAltitude) {
        elevCards.push({
          label: tr.highestAltitudeLabel,
          value: `${fmtInt(s.elevation.highestAltitude.value)} m`,
          detail: s.elevation.highestAltitude.title,
          subdetail: fmtDate(s.elevation.highestAltitude.date),
        });
      }
      if (s.elevation.biggestClimb) {
        elevCards.push({
          label: tr.biggestClimbLabel,
          value: `+${fmtInt(s.elevation.biggestClimb.value)} m`,
          detail: s.elevation.biggestClimb.title,
          subdetail: [s.elevation.biggestClimb.secondary, fmtDate(s.elevation.biggestClimb.date)]
            .filter(Boolean)
            .join(' · '),
        });
      }

      const skiExtra = s.elevation.totalAllElevation - s.elevation.totalHumanElevation;
      const skiNote = skiExtra >= 200 ? tr.elevationSkiNote(fmtInt(skiExtra)) : '';

      slides.push({
        id: 'elevation',
        layout: 'elevation',
        eyebrow: tr.elevationEyebrow,
        icon: 'mountain',
        title: tr.elevationTitle,
        stat: fmtInt(s.elevation.totalHumanElevation),
        unit: tr.metersClimbedUnit,
        subtext: tr.elevationSubtext(fmtDec(s.elevation.everestMultiple), skiNote),
        gradientClass: 'bg-gradient-to-br from-slate-800 via-cyan-950 to-slate-950',
        accentClass: 'text-cyan-200',
        palette: {
          from: '#1e293b',
          via: '#083344',
          to: '#020617',
          accent: '#a5f3fc',
          glow: 'rgba(6, 182, 212, 0.22)',
        },
        cards: elevCards,
      });
    }

    // 7. Energy, Steps & Body Battery
    if (s.totalCalories > 0) {
      const pizzas = fmtInt(s.totalCalories / 800);
      const energyCards: SlideCard[] = [];

      if (s.totalSteps > 0) {
        energyCards.push({
          label: tr.activityStepsLabel,
          value: fmtInt(s.totalSteps),
          detail: tr.activityStepsDetail,
        });
      }
      if (s.totalBodyBatteryDrain > 0) {
        energyCards.push({
          label: tr.bodyBatteryLabel,
          value: `-${fmtInt(s.totalBodyBatteryDrain)}`,
          detail: tr.bodyBatteryDetail(fmtDec(s.totalBodyBatteryDrain / 100)),
        });
      }
      if (s.biggestCalorieBurn) {
        energyCards.push({
          label: tr.biggestBurnLabel,
          value: `${fmtInt(s.biggestCalorieBurn.value)} kcal`,
          detail: s.biggestCalorieBurn.title,
          subdetail: fmtDate(s.biggestCalorieBurn.date),
        });
      }

      slides.push({
        id: 'energy',
        layout: 'metrics-grid',
        eyebrow: tr.energyEyebrow,
        icon: 'flame',
        title: tr.energyTitle,
        stat: fmtInt(s.totalCalories),
        unit: 'kcal',
        subtext: tr.energySubtext(pizzas),
        gradientClass: 'bg-gradient-to-br from-amber-700 via-orange-950 to-slate-950',
        accentClass: 'text-amber-200',
        palette: {
          from: '#b45309',
          via: '#431407',
          to: '#020617',
          accent: '#fde68a',
          glow: 'rgba(245, 158, 11, 0.25)',
        },
        cards: energyCards,
      });
    }

    // 8. Running Spotlight
    if (s.running && s.running.count >= 3) {
      const runCards: SlideCard[] = [];
      if (s.running.longestRun) {
        runCards.push({
          label: tr.longestRunLabel,
          value: `${fmtDec(s.running.longestRun.value, 2)} ${s.unit}`,
          detail: s.running.longestRun.title,
          subdetail: [s.running.longestRun.secondary, fmtDate(s.running.longestRun.date)]
            .filter(Boolean)
            .join(' · '),
        });
      }
      if (s.running.fastestRun) {
        runCards.push({
          label: tr.fastestPaceLabel,
          value: s.running.fastestRun.formattedValue,
          detail: s.running.fastestRun.title,
          subdetail: [s.running.fastestRun.secondary, fmtDate(s.running.fastestRun.date)]
            .filter(Boolean)
            .join(' · '),
        });
      }
      runCards.push({
        label: tr.avgRunLabel,
        value: `${fmtDec(s.running.avgDistance)} ${s.unit}`,
        detail: tr.avgDurationDetail(
          this.activityService.formatDurationShort(s.running.totalDuration / s.running.count)
        ),
        subdetail: tr.hoursTotalSubdetail(fmtDec(s.running.totalDuration / 3600)),
      });

      slides.push({
        id: 'running',
        layout: 'metrics-grid',
        eyebrow: tr.runningEyebrow,
        icon: 'footprints',
        title: tr.runningTitle,
        stat: fmtInt(s.running.totalDistance),
        unit: tr.runUnit(s.unit),
        subtext: tr.runningSubtext(
          s.running.count,
          s.running.outdoorCount,
          s.running.treadmillCount,
          fmtDec(s.running.totalDuration / 3600)
        ),
        gradientClass: 'bg-gradient-to-br from-emerald-700 via-teal-950 to-slate-950',
        accentClass: 'text-emerald-200',
        palette: {
          from: '#047857',
          via: '#042f2e',
          to: '#020617',
          accent: '#a7f3d0',
          glow: 'rgba(16, 185, 129, 0.24)',
        },
        cards: runCards,
      });
    }

    // 9. Peak Effort & Heart Rate
    if (s.heartRate.peakHr) {
      const hrCards: SlideCard[] = [];
      if (s.heartRate.avgHr > 0) {
        hrCards.push({
          label: tr.yearAvgHrLabel,
          value: `${s.heartRate.avgHr} bpm`,
          detail: tr.yearAvgHrDetail,
        });
      }
      if (s.heartRate.maxAerobicTe) {
        hrCards.push({
          label: tr.peakAerobicTeLabel,
          value: `${fmtDec(s.heartRate.maxAerobicTe.value)} TE`,
          detail: this.i18n.describeAerobicTe(s.heartRate.maxAerobicTe.value),
          subdetail: s.heartRate.maxAerobicTe.title,
        });
      }

      slides.push({
        id: 'heart-rate',
        layout: 'metrics-grid',
        eyebrow: tr.hrEyebrow,
        icon: 'heart-pulse',
        title: tr.hrTitle,
        stat: Math.round(s.heartRate.peakHr.value),
        unit: tr.peakBpmUnit,
        subtext: tr.hrSubtext(s.heartRate.peakHr.title, fmtDate(s.heartRate.peakHr.date)),
        gradientClass: 'bg-gradient-to-br from-red-700 via-rose-950 to-slate-950',
        accentClass: 'text-rose-200',
        palette: {
          from: '#b91c1c',
          via: '#4c0519',
          to: '#020617',
          accent: '#fecdd3',
          glow: 'rgba(239, 68, 68, 0.26)',
        },
        cards: hrCards,
      });
    }

    // 10. Hall of Fame / Epic Single Sessions
    const recordCards: SlideCard[] = [];
    if (s.longestSession) {
      recordCards.push({
        label: tr.longestSessionLabel,
        value: s.longestSession.formattedValue,
        detail: s.longestSession.title,
        subdetail: [s.longestSession.secondary, fmtDate(s.longestSession.date)]
          .filter(Boolean)
          .join(' · '),
      });
    }
    if (s.furthestActivity) {
      recordCards.push({
        label: tr.furthestSingleLabel,
        value: `${fmtDec(s.furthestActivity.value)} ${s.unit}`,
        detail: s.furthestActivity.title,
        subdetail: [s.furthestActivity.secondary, fmtDate(s.furthestActivity.date)]
          .filter(Boolean)
          .join(' · '),
      });
    }
    if (s.biggestCalorieBurn) {
      recordCards.push({
        label: tr.highestCalorieBurnLabel,
        value: `${fmtInt(s.biggestCalorieBurn.value)} kcal`,
        detail: s.biggestCalorieBurn.title,
        subdetail: [s.biggestCalorieBurn.secondary, fmtDate(s.biggestCalorieBurn.date)]
          .filter(Boolean)
          .join(' · '),
      });
    }
    if (s.strength && s.strength.count >= 3) {
      const repsLabel =
        s.strength.totalReps > 0
          ? tr.repsTracked(fmtInt(s.strength.totalReps))
          : tr.kcalBurned(fmtInt(s.strength.totalCalories));
      recordCards.push({
        label: tr.ironSessionsLabel,
        value: tr.workoutsValue(s.strength.count),
        detail: tr.strengthHoursDetail(fmtDec(s.strength.totalDuration / 3600)),
        subdetail: repsLabel,
      });
    }

    if (recordCards.length >= 2) {
      slides.push({
        id: 'hall-of-fame',
        layout: 'metrics-grid',
        eyebrow: tr.hallOfFameEyebrow,
        icon: 'award',
        title: tr.hallOfFameTitle,
        subtext: tr.hallOfFameSubtext,
        gradientClass: 'bg-gradient-to-br from-fuchsia-800 via-purple-950 to-slate-950',
        accentClass: 'text-fuchsia-200',
        palette: {
          from: '#86198f',
          via: '#3b0764',
          to: '#020617',
          accent: '#f5d0fe',
          glow: 'rgba(217, 70, 239, 0.24)',
        },
        cards: recordCards,
      });
    }

    // 11. Training Persona & Routine
    if (s.dominantTimeOfDay && s.favoriteWeekday) {
      const maxWeekday = Math.max(...s.weekdays.map((d) => d.count), 1);
      const persona = tr.personas[s.dominantTimeOfDay.id];
      const favDayName = tr.weekdayFull[s.favoriteWeekday.dayIndex] ?? s.favoriteWeekday.fullName;

      slides.push({
        id: 'routine',
        layout: 'routine',
        eyebrow: tr.routineEyebrow,
        icon: 'zap',
        title: persona,
        subtext: tr.routineSubtext(
          s.dominantTimeOfDay.percent,
          s.dominantTimeOfDay.range,
          s.peakHour,
          favDayName,
          s.favoriteWeekday.count
        ),
        gradientClass: 'bg-gradient-to-br from-violet-800 via-indigo-950 to-slate-950',
        accentClass: 'text-violet-200',
        palette: {
          from: '#5b21b6',
          via: '#1e1b4b',
          to: '#020617',
          accent: '#ddd6fe',
          glow: 'rgba(139, 92, 246, 0.25)',
        },
        weekdays: s.weekdays.map((d) => ({
          label: tr.weekdayShort[d.dayIndex] ?? d.label,
          fullName: tr.weekdayFull[d.dayIndex] ?? d.fullName,
          count: d.count,
          percentHeight: d.count > 0 ? Math.max(12, Math.round((d.count / maxWeekday) * 100)) : 4,
          isPeak: d.dayIndex === s.favoriteWeekday?.dayIndex,
        })),
        timeOfDay: s.timeOfDay.map((t) => ({
          label: tr.todLabels[t.id],
          range: t.range,
          count: t.count,
          percent: t.percent,
          isDominant: t.id === s.dominantTimeOfDay?.id,
        })),
      });
    }

    // 12. Places & Adventures
    if (s.places.totalPlaces >= 3 && s.places.homeBase) {
      slides.push({
        id: 'places',
        layout: 'places',
        eyebrow: tr.placesEyebrow,
        icon: 'map-pin',
        title: tr.placesTitle(s.places.totalPlaces),
        subtext: tr.placesSubtext(s.places.homeBase.name, s.places.destinations.length),
        gradientClass: 'bg-gradient-to-br from-teal-700 via-emerald-950 to-slate-950',
        accentClass: 'text-teal-200',
        palette: {
          from: '#0f766e',
          via: '#022c22',
          to: '#020617',
          accent: '#99f6e4',
          glow: 'rgba(20, 184, 166, 0.24)',
        },
        homeBase: s.places.homeBase,
        destinations: s.places.destinations.slice(0, 22),
      });
    }

    // 13. Year-in-Review Shareable Summary Card (editorial topographic poster)
    const summaryKpis: SlidePill[] = [
      { label: tr.kpiActivities, value: fmtInt(s.totalActivities) },
      ...(s.totalDistance > 0
        ? [{ label: tr.kpiDistance, value: `${fmtInt(s.totalDistance)} ${s.unit}` }]
        : []),
      ...(s.elevation.totalHumanElevation >= 100
        ? [{ label: tr.kpiElevation, value: `${fmtInt(s.elevation.totalHumanElevation)} m` }]
        : []),
      ...(s.totalCalories > 0
        ? [{ label: tr.kpiCalories, value: `${fmtInt(s.totalCalories)} kcal` }]
        : []),
    ].slice(0, 3);

    const fmtSportHours = (seconds: number) => {
      const hrs = seconds / 3600;
      return `${hrs >= 10 ? fmtInt(hrs) : fmtDec(hrs)} ${tr.hoursUnitShort}`;
    };

    const summaryHighlights: SlideSummaryHighlight[] = [];
    if (s.running?.longestRun) {
      summaryHighlights.push({
        icon: 'footprints',
        label: tr.longestRunLabel,
        value: `${fmtDec(s.running.longestRun.value, 1)} ${s.unit}`,
      });
    }
    if (s.longestSession) {
      summaryHighlights.push({
        icon: 'timer',
        label: tr.recapLongestActivityLabel,
        value: s.longestSession.formattedValue,
      });
    }
    if (s.streak.length > 1) {
      summaryHighlights.push({
        icon: 'flame',
        label: tr.longestStreakLabel,
        value: tr.recapDays(s.streak.length),
      });
    }

    const daysInYear =
      s.year % 4 === 0 && (s.year % 100 !== 0 || s.year % 400 === 0) ? 366 : 365;

    slides.push({
      id: 'recap',
      layout: 'summary-card',
      eyebrow: tr.seeYouEyebrow(s.year + 1),
      icon: 'sparkles',
      title: `${s.year} ${tr.recapSuffix}`,
      gradientClass: 'bg-gradient-to-br from-[#191411] via-[#0c0f0e] to-[#070908]',
      accentClass: 'text-orange-300',
      palette: {
        from: '#191411',
        via: '#0c0f0e',
        to: '#070908',
        accent: '#fb923c',
        glow: 'rgba(249, 115, 22, 0.24)',
      },
      summary: {
        year: s.year,
        headline: tr.recapSuffix,
        heroValue: fmtInt(totalHours),
        heroUnit: tr.recapHeroUnit,
        activeDaysPrefix: tr.recapActiveDaysPrefix,
        activeDaysValue: fmtInt(s.activeDays),
        activeDaysSuffix: tr.recapActiveDaysSuffix(daysInYear),
        activeDaysPercent: Math.max(0, Math.min(100, s.activeDaysPercent)),
        activeDaysPercentLabel: tr.recapPercent(s.activeDaysPercent),
        kpis: summaryKpis,
        topSports: s.sports.slice(0, 3).map((sp, idx) => ({
          rank: idx + 1,
          name: sp.type,
          value: fmtSportHours(sp.totalDuration),
        })),
        highlights: summaryHighlights.slice(0, 3),
      },
    });

    return slides;
  }
}
