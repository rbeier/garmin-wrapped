import { Injectable, inject } from '@angular/core';
import { SlideSummaryHighlightIcon, WrappedSlide } from '../types/Slide';
import { I18nService } from './i18n.service';

const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;
const PAD_X = 84;
const CONTENT_W = STORY_WIDTH - PAD_X * 2; // 912px
const SAFE_TOP = 196;
const SAFE_BOTTOM = 1720;
const SAFE_H = SAFE_BOTTOM - SAFE_TOP; // 1524px
const FONT_FAMILY =
  '"Space Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const MONO_FONT =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

interface PillMeasure {
  text: string;
  width: number;
}

/**
 * Renders any WrappedSlide directly onto an HTML5 Canvas at exact 1080x1920 (9:16)
 * smartphone Story resolution using native browser font shaping and exact pixel layout.
 */
@Injectable({
  providedIn: 'root',
})
export class StoryRendererService {
  private readonly i18n = inject(I18nService);
  async renderSlideToPng(slide: WrappedSlide, year: number): Promise<Blob> {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      await document.fonts.ready;
    }

    const canvas = document.createElement('canvas');
    canvas.width = STORY_WIDTH;
    canvas.height = STORY_HEIGHT;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }

    this.drawBackground(ctx, slide);
    if (slide.layout === 'summary-card') {
      this.drawTopographicBackdrop(ctx);
    } else {
      this.drawChrome(ctx, year);
    }

    switch (slide.layout) {
      case 'hero':
        this.drawHeroSlide(ctx, slide);
        break;
      case 'monthly-chart':
        this.drawMonthlyChartSlide(ctx, slide);
        break;
      case 'ranked-sports':
        this.drawRankedSportsSlide(ctx, slide);
        break;
      case 'elevation':
        this.drawElevationSlide(ctx, slide);
        break;
      case 'metrics-grid':
        this.drawMetricsGridSlide(ctx, slide);
        break;
      case 'routine':
        this.drawRoutineSlide(ctx, slide);
        break;
      case 'places':
        this.drawPlacesSlide(ctx, slide);
        break;
      case 'summary-card':
        this.drawSummaryCardSlide(ctx, slide);
        break;
    }

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode story PNG'));
      }, 'image/png');
    });
  }

  private drawBackground(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const { from, via, to, glow } = slide.palette;

    const grad = ctx.createLinearGradient(0, 0, STORY_WIDTH, STORY_HEIGHT);
    grad.addColorStop(0, from);
    grad.addColorStop(0.52, via);
    grad.addColorStop(1, to);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

    // Subtle atmospheric radial glow behind upper center
    const radial = ctx.createRadialGradient(
      STORY_WIDTH * 0.5,
      STORY_HEIGHT * 0.34,
      40,
      STORY_WIDTH * 0.5,
      STORY_HEIGHT * 0.34,
      680
    );
    radial.addColorStop(0, glow);
    radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  }

  private drawChrome(ctx: CanvasRenderingContext2D, year: number): void {
    // Top bar
    ctx.font = `700 22px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    ctx.fillText('GARMIN WRAPPED', PAD_X, 112);

    ctx.textAlign = 'right';
    ctx.fillText(String(year), STORY_WIDTH - PAD_X, 112);

    // Bottom hairline & footer
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD_X, 1772);
    ctx.lineTo(STORY_WIDTH - PAD_X, 1772);
    ctx.stroke();

    ctx.font = `600 22px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    ctx.fillText(this.i18n.t().storyFooterLeft, PAD_X, 1818);

    ctx.textAlign = 'right';
    ctx.fillText('#GARMINWRAPPED', STORY_WIDTH - PAD_X, 1818);
  }

  private drawHeroSlide(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const cx = STORY_WIDTH / 2;
    const subLines = slide.subtext
      ? this.wrapText(ctx, slide.subtext, `400 34px ${FONT_FAMILY}`, CONTENT_W - 40)
      : [];
    const calloutH = slide.callout ? 226 : 0;
    const pillsH = slide.pills && slide.pills.length > 0 ? 148 : 0;

    let totalH = 56 + 44 + 66 + 42 + 190 + (slide.unit ? 78 : 0);
    if (subLines.length > 0) totalH += 44 + subLines.length * 48;
    if (calloutH > 0) totalH += 64 + calloutH;
    if (pillsH > 0) totalH += 64 + pillsH;

    let y = SAFE_TOP + Math.max(0, (SAFE_H - totalH) / 2);

    y = this.drawEyebrowPill(ctx, cx, y, slide.eyebrow, slide.palette.accent);
    y += 44;

    ctx.font = `800 58px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(slide.title, cx, y);
    y += 96;

    if (slide.stat !== undefined) {
      const statHeight = this.drawFittedText(ctx, String(slide.stat), cx, y, 196, CONTENT_W, 900);
      y += statHeight + 18;
    }

    if (slide.unit) {
      ctx.font = `600 50px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(slide.unit, cx, y);
      y += 74;
    }

    if (subLines.length > 0) {
      y += 38;
      y = this.drawLines(ctx, subLines, cx, y, `400 34px ${FONT_FAMILY}`, 'rgba(255, 255, 255, 0.88)', 48, 'center');
    }

    if (slide.callout) {
      y += 64;
      this.drawGlassCard(ctx, PAD_X, y, CONTENT_W, calloutH, 32);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `700 22px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillText(slide.callout.label.toUpperCase(), cx, y + 34);

      this.drawFittedText(ctx, slide.callout.value, cx, y + 78, 54, CONTENT_W - 64, 800);

      if (slide.callout.detail) {
        ctx.font = `500 28px ${FONT_FAMILY}`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
        ctx.fillText(slide.callout.detail, cx, y + 158);
      }
      y += calloutH;
    }

    if (slide.pills && slide.pills.length > 0) {
      y += 64;
      const gap = 22;
      const count = slide.pills.length;
      const pillW = (CONTENT_W - gap * (count - 1)) / count;

      for (let i = 0; i < count; i++) {
        const pill = slide.pills[i];
        const px = PAD_X + i * (pillW + gap);
        this.drawGlassCard(ctx, px, y, pillW, pillsH, 28);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = `700 20px ${FONT_FAMILY}`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.fillText(pill.label.toUpperCase(), px + 28, y + 30);

        this.drawFittedTextLeft(ctx, pill.value, px + 28, y + 72, 36, pillW - 52, 800);
      }
    }
  }

  private drawMonthlyChartSlide(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const cx = STORY_WIDTH / 2;
    const subLines = slide.subtext
      ? this.wrapText(ctx, slide.subtext, `400 32px ${FONT_FAMILY}`, CONTENT_W - 40)
      : [];
    const chartH = 620;
    const totalH = 56 + 38 + 72 + 24 + subLines.length * 46 + 52 + chartH;
    let y = SAFE_TOP + Math.max(0, (SAFE_H - totalH) / 2);

    y = this.drawEyebrowPill(ctx, cx, y, slide.eyebrow, slide.palette.accent);
    y += 38;

    const titleH = this.drawFittedText(ctx, slide.title, cx, y, 60, CONTENT_W, 800);
    y += titleH + 28;

    if (subLines.length > 0) {
      y = this.drawLines(ctx, subLines, cx, y, `400 32px ${FONT_FAMILY}`, 'rgba(255, 255, 255, 0.88)', 46, 'center');
    }

    y += 52;
    this.drawGlassCard(ctx, PAD_X, y, CONTENT_W, chartH, 36);

    const months = slide.months ?? [];
    if (months.length > 0) {
      const innerPadX = 34;
      const innerW = CONTENT_W - innerPadX * 2;
      const colW = innerW / months.length;
      const barW = Math.min(44, colW - 14);
      const maxBarH = 380;
      const baselineY = y + 492;

      // Subtle baseline rule
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD_X + innerPadX, baselineY + 1);
      ctx.lineTo(PAD_X + CONTENT_W - innerPadX, baselineY + 1);
      ctx.stroke();

      for (let i = 0; i < months.length; i++) {
        const m = months[i];
        const colCenter = PAD_X + innerPadX + colW * i + colW / 2;
        const barH = Math.max(14, Math.round((m.percentHeight / 100) * maxBarH));
        const barX = colCenter - barW / 2;
        const barY = baselineY - barH;

        // Bar fill
        if (m.isPeak) {
          const barGrad = ctx.createLinearGradient(0, barY, 0, baselineY);
          barGrad.addColorStop(0, '#fef08a');
          barGrad.addColorStop(1, '#f59e0b');
          ctx.fillStyle = barGrad;
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        }
        this.fillRoundTopRect(ctx, barX, barY, barW, barH, 10);

        // Hours value above bar
        if (m.hours > 0) {
          ctx.font = `700 22px ${FONT_FAMILY}`;
          ctx.fillStyle = m.isPeak ? '#fde047' : 'rgba(255, 255, 255, 0.82)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(String(m.hours), colCenter, barY - 12);
        }

        // Month label below baseline
        ctx.font = `${m.isPeak ? '800' : '600'} 21px ${FONT_FAMILY}`;
        ctx.fillStyle = m.isPeak ? '#fde047' : 'rgba(255, 255, 255, 0.78)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(m.label, colCenter, baselineY + 18);
      }

      ctx.font = `500 22px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(this.i18n.t().hoursActivePerMonth, PAD_X + CONTENT_W - innerPadX, y + chartH - 48);
    }
  }

  private drawRankedSportsSlide(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const cx = STORY_WIDTH / 2;
    const sports = slide.rankedSports ?? [];
    const subLines = slide.subtext
      ? this.wrapText(ctx, slide.subtext, `400 32px ${FONT_FAMILY}`, CONTENT_W - 40)
      : [];

    const rowH = 148;
    const rowGap = 20;
    const listH = sports.length * rowH + Math.max(0, sports.length - 1) * rowGap;

    const otherRows =
      slide.otherSports && slide.otherSports.length > 0
        ? this.layoutPillRows(ctx, slide.otherSports, `600 22px ${FONT_FAMILY}`, CONTENT_W, 24, 12)
        : [];
    const otherH = otherRows.length > 0 ? 44 + 34 + otherRows.length * 54 : 0;

    const totalH = 56 + 34 + 68 + 24 + subLines.length * 44 + 44 + listH + otherH;
    let y = SAFE_TOP + Math.max(0, (SAFE_H - totalH) / 2);

    y = this.drawEyebrowPill(ctx, cx, y, slide.eyebrow, slide.palette.accent);
    y += 34;

    const titleH = this.drawFittedText(ctx, slide.title, cx, y, 58, CONTENT_W, 800);
    y += titleH + 22;

    if (subLines.length > 0) {
      y = this.drawLines(ctx, subLines, cx, y, `400 32px ${FONT_FAMILY}`, 'rgba(255, 255, 255, 0.88)', 44, 'center');
    }

    y += 44;

    for (const sp of sports) {
      this.drawGlassCard(ctx, PAD_X, y, CONTENT_W, rowH, 28);

      const innerLeft = PAD_X + 32;
      const innerRight = PAD_X + CONTENT_W - 32;

      // Rank circle
      const badgeCx = innerLeft + 22;
      const badgeCy = y + 46;
      ctx.beginPath();
      ctx.arc(badgeCx, badgeCy, 22, 0, Math.PI * 2);
      ctx.fillStyle = sp.rank === 1 ? '#fcd34d' : 'rgba(255, 255, 255, 0.16)';
      ctx.fill();

      ctx.font = `800 24px ${FONT_FAMILY}`;
      ctx.fillStyle = sp.rank === 1 ? '#0f172a' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(sp.rank), badgeCx, badgeCy + 1);

      // Sport name & hours
      ctx.font = `700 34px ${FONT_FAMILY}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(sp.name, innerLeft + 60, badgeCy);

      ctx.font = `800 34px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText(sp.hours, innerRight, badgeCy);

      // Progress track & fill
      const trackY = y + 84;
      const trackW = CONTENT_W - 64;
      const trackH = 14;
      this.fillRoundRect(ctx, innerLeft, trackY, trackW, trackH, 7, 'rgba(255, 255, 255, 0.16)');
      const fillW = Math.max(24, Math.round((sp.percentWidth / 100) * trackW));
      this.fillRoundRect(
        ctx,
        innerLeft,
        trackY,
        fillW,
        trackH,
        7,
        sp.rank === 1 ? '#fcd34d' : 'rgba(255, 255, 255, 0.85)'
      );

      // Session count & distance
      ctx.font = `500 23px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      const tr = this.i18n.t();
      ctx.fillText(
        `${sp.count} ${sp.count === 1 ? tr.sessionSingular : tr.sessionPlural}`,
        innerLeft,
        y + 109
      );

      if (sp.distance) {
        ctx.textAlign = 'right';
        ctx.fillText(sp.distance, innerRight, y + 109);
      }

      y += rowH + rowGap;
    }

    if (otherRows.length > 0) {
      y += 20;
      ctx.font = `700 22px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(this.i18n.t().alsoPlayed.toUpperCase(), cx, y);
      y += 38;

      this.drawCenteredPillRows(ctx, otherRows, cx, y, `600 22px ${FONT_FAMILY}`, 42, 12);
    }
  }

  private drawElevationSlide(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const cx = STORY_WIDTH / 2;
    const subLines = slide.subtext
      ? this.wrapText(ctx, slide.subtext, `400 32px ${FONT_FAMILY}`, CONTENT_W - 32)
      : [];
    const cards = slide.cards ?? [];
    const cardH = 210;
    const cardGap = 24;
    const cardsH = cards.length * cardH + Math.max(0, cards.length - 1) * cardGap;

    const totalH = 56 + 34 + 66 + 24 + 170 + 64 + 132 + 32 + subLines.length * 44 + 48 + cardsH;
    let y = SAFE_TOP + Math.max(0, (SAFE_H - totalH) / 2);

    y = this.drawEyebrowPill(ctx, cx, y, slide.eyebrow, slide.palette.accent);
    y += 34;

    ctx.font = `800 56px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(slide.title, cx, y);
    y += 82;

    if (slide.stat !== undefined) {
      const sh = this.drawFittedText(ctx, String(slide.stat), cx, y, 174, CONTENT_W, 900);
      y += sh + 12;
    }

    if (slide.unit) {
      ctx.font = `600 44px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(slide.unit, cx, y);
      y += 66;
    }

    // Native vector mountain ridge silhouette
    const ridgeH = 112;
    const ridgePoints: [number, number][] = [
      [0, 1],
      [0.16, 0.46],
      [0.27, 0.7],
      [0.46, 0.12],
      [0.61, 0.58],
      [0.76, 0.28],
      [0.9, 0.74],
      [1, 0.52],
    ];

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(PAD_X, y + ridgeH);
    for (const [rx, ry] of ridgePoints) {
      ctx.lineTo(PAD_X + rx * CONTENT_W, y + ry * ridgeH);
    }
    ctx.lineTo(PAD_X + CONTENT_W, y + ridgeH);
    ctx.closePath();

    const mGrad = ctx.createLinearGradient(0, y, 0, y + ridgeH);
    mGrad.addColorStop(0, 'rgba(165, 243, 252, 0.34)');
    mGrad.addColorStop(1, 'rgba(165, 243, 252, 0.02)');
    ctx.fillStyle = mGrad;
    ctx.fill();

    ctx.beginPath();
    ridgePoints.forEach(([rx, ry], idx) => {
      const px = PAD_X + rx * CONTENT_W;
      const py = y + ry * ridgeH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.75)';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    y += ridgeH + 32;

    if (subLines.length > 0) {
      y = this.drawLines(ctx, subLines, cx, y, `400 32px ${FONT_FAMILY}`, 'rgba(255, 255, 255, 0.88)', 44, 'center');
    }

    y += 48;
    for (const card of cards) {
      this.drawHighlightCard(ctx, PAD_X, y, CONTENT_W, cardH, card);
      y += cardH + cardGap;
    }
  }

  private drawMetricsGridSlide(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const cx = STORY_WIDTH / 2;
    const hasStat = slide.stat !== undefined;
    const cards = slide.cards ?? [];
    const subLines = slide.subtext
      ? this.wrapText(ctx, slide.subtext, `400 32px ${FONT_FAMILY}`, CONTENT_W - 36)
      : [];

    const useTwoCol = cards.length === 4;
    const cardGap = 24;
    const cardH = useTwoCol ? 304 : cards.length === 3 ? 196 : 216;
    const cardsBlockH = useTwoCol
      ? cardH * 2 + cardGap
      : cards.length * cardH + Math.max(0, cards.length - 1) * cardGap;

    let totalH = 56 + 34 + 68;
    if (hasStat) totalH += 20 + 160 + (slide.unit ? 64 : 0);
    if (subLines.length > 0) totalH += 26 + subLines.length * 44;
    if (cards.length > 0) totalH += 48 + cardsBlockH;

    let y = SAFE_TOP + Math.max(0, (SAFE_H - totalH) / 2);

    y = this.drawEyebrowPill(ctx, cx, y, slide.eyebrow, slide.palette.accent);
    y += 34;

    const titleH = this.drawFittedText(ctx, slide.title, cx, y, 58, CONTENT_W, 800);
    y += titleH + 22;

    if (hasStat) {
      const sh = this.drawFittedText(ctx, String(slide.stat), cx, y, 168, CONTENT_W, 900);
      y += sh + 12;
      if (slide.unit) {
        ctx.font = `600 44px ${FONT_FAMILY}`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(slide.unit, cx, y);
        y += 62;
      }
    }

    if (subLines.length > 0) {
      y += 22;
      y = this.drawLines(ctx, subLines, cx, y, `400 32px ${FONT_FAMILY}`, 'rgba(255, 255, 255, 0.88)', 44, 'center');
    }

    y += 48;

    if (useTwoCol) {
      const colW = (CONTENT_W - cardGap) / 2;
      for (let i = 0; i < cards.length; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cardX = PAD_X + col * (colW + cardGap);
        const cardY = y + row * (cardH + cardGap);
        this.drawHighlightCard(ctx, cardX, cardY, colW, cardH, cards[i]);
      }
    } else {
      for (const card of cards) {
        this.drawHighlightCard(ctx, PAD_X, y, CONTENT_W, cardH, card);
        y += cardH + cardGap;
      }
    }
  }

  private drawRoutineSlide(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const cx = STORY_WIDTH / 2;
    const subLines = slide.subtext
      ? this.wrapText(ctx, slide.subtext, `400 32px ${FONT_FAMILY}`, CONTENT_W - 24)
      : [];

    const weekCardH = 410;
    const todCardH = 380;
    const totalH = 56 + 34 + 92 + 24 + subLines.length * 44 + 48 + weekCardH + 28 + todCardH;
    let y = SAFE_TOP + Math.max(0, (SAFE_H - totalH) / 2);

    y = this.drawEyebrowPill(ctx, cx, y, slide.eyebrow, slide.palette.accent);
    y += 34;

    const titleH = this.drawFittedText(ctx, slide.title, cx, y, 82, CONTENT_W, 900);
    y += titleH + 24;

    if (subLines.length > 0) {
      y = this.drawLines(ctx, subLines, cx, y, `400 32px ${FONT_FAMILY}`, 'rgba(255, 255, 255, 0.88)', 44, 'center');
    }

    // Weekday Bar Chart Card
    y += 48;
    this.drawGlassCard(ctx, PAD_X, y, CONTENT_W, weekCardH, 34);

    ctx.font = `700 22px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(this.i18n.t().activitiesByWeekday.toUpperCase(), PAD_X + 38, y + 32);

    const weekdays = slide.weekdays ?? [];
    if (weekdays.length > 0) {
      const innerPadX = 42;
      const innerW = CONTENT_W - innerPadX * 2;
      const colW = innerW / weekdays.length;
      const barW = 64;
      const maxBarH = 200;
      const baselineY = y + 328;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD_X + innerPadX, baselineY + 1);
      ctx.lineTo(PAD_X + CONTENT_W - innerPadX, baselineY + 1);
      ctx.stroke();

      for (let i = 0; i < weekdays.length; i++) {
        const d = weekdays[i];
        const colCenter = PAD_X + innerPadX + colW * i + colW / 2;
        const barH = Math.max(16, Math.round((d.percentHeight / 100) * maxBarH));
        const barX = colCenter - barW / 2;
        const barY = baselineY - barH;

        ctx.fillStyle = d.isPeak ? '#fcd34d' : 'rgba(255, 255, 255, 0.4)';
        this.fillRoundTopRect(ctx, barX, barY, barW, barH, 12);

        ctx.font = `700 25px ${FONT_FAMILY}`;
        ctx.fillStyle = d.isPeak ? '#fde047' : 'rgba(255, 255, 255, 0.85)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(d.count), colCenter, barY - 12);

        ctx.font = `${d.isPeak ? '800' : '600'} 24px ${FONT_FAMILY}`;
        ctx.fillStyle = d.isPeak ? '#fde047' : 'rgba(255, 255, 255, 0.8)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(d.label, colCenter, baselineY + 18);
      }
    }

    // Time-of-day 2x2 Breakdown Card
    y += weekCardH + 28;
    this.drawGlassCard(ctx, PAD_X, y, CONTENT_W, todCardH, 34);

    ctx.font = `700 22px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(this.i18n.t().timeOfDayBreakdown.toUpperCase(), PAD_X + 38, y + 32);

    const segments = slide.timeOfDay ?? [];
    const tileGap = 18;
    const tileW = (CONTENT_W - 76 - tileGap) / 2;
    const tileH = 128;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const tx = PAD_X + 38 + col * (tileW + tileGap);
      const ty = y + 82 + row * (tileH + tileGap);

      this.fillRoundRect(
        ctx,
        tx,
        ty,
        tileW,
        tileH,
        22,
        seg.isDominant ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.06)',
        seg.isDominant ? 'rgba(252, 211, 77, 0.8)' : 'rgba(255, 255, 255, 0.12)',
        seg.isDominant ? 2.5 : 1.5
      );

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 24px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
      ctx.fillText(seg.label, tx + 24, ty + 20);

      ctx.font = `900 40px ${FONT_FAMILY}`;
      ctx.fillStyle = seg.isDominant ? '#fde047' : '#ffffff';
      ctx.fillText(`${seg.percent}%`, tx + 24, ty + 52);

      ctx.font = `500 20px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.textAlign = 'right';
      ctx.fillText(seg.range, tx + tileW - 24, ty + 68);
    }
  }

  private drawPlacesSlide(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const cx = STORY_WIDTH / 2;
    const subLines = slide.subtext
      ? this.wrapText(ctx, slide.subtext, `400 32px ${FONT_FAMILY}`, CONTENT_W - 24)
      : [];

    const destLabels = (slide.destinations ?? []).map((d) =>
      d.count > 1 ? `${d.name} ×${d.count}` : d.name
    );
    const pillRows = this.layoutPillRows(ctx, destLabels, `600 24px ${FONT_FAMILY}`, CONTENT_W - 72, 28, 14);

    const homeH = slide.homeBase ? 132 : 0;
    const destCardH = pillRows.length > 0 ? 116 + pillRows.length * 64 : 0;

    let totalH = 56 + 34 + 84 + 24 + subLines.length * 44;
    if (homeH > 0) totalH += 44 + homeH;
    if (destCardH > 0) totalH += 36 + destCardH;

    let y = SAFE_TOP + Math.max(0, (SAFE_H - totalH) / 2);

    y = this.drawEyebrowPill(ctx, cx, y, slide.eyebrow, slide.palette.accent);
    y += 34;

    const titleH = this.drawFittedText(ctx, slide.title, cx, y, 76, CONTENT_W, 900);
    y += titleH + 24;

    if (subLines.length > 0) {
      y = this.drawLines(ctx, subLines, cx, y, `400 32px ${FONT_FAMILY}`, 'rgba(255, 255, 255, 0.88)', 44, 'center');
    }

    if (slide.homeBase) {
      y += 44;
      this.drawGlassCard(ctx, PAD_X, y, CONTENT_W, homeH, 28);

      // Emerald indicator dot
      ctx.beginPath();
      ctx.arc(PAD_X + 46, y + homeH / 2, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#34d399';
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 20px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      const tr = this.i18n.t();
      ctx.fillText(tr.homeBase.toUpperCase(), PAD_X + 80, y + 26);

      const sessionWord = slide.homeBase.count === 1 ? tr.sessionSingular : tr.sessionPlural;
      const homeText = `${slide.homeBase.name} · ${slide.homeBase.count} ${sessionWord}`;
      this.drawFittedTextLeft(ctx, homeText, PAD_X + 80, y + 60, 38, CONTENT_W - 116, 800);

      y += homeH;
    }

    if (pillRows.length > 0) {
      y += 36;
      this.drawGlassCard(ctx, PAD_X, y, CONTENT_W, destCardH, 34);

      ctx.font = `700 22px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(this.i18n.t().destinationsExplored.toUpperCase(), cx, y + 34);

      this.drawCenteredPillRows(ctx, pillRows, cx, y + 84, `600 24px ${FONT_FAMILY}`, 48, 14);
    }
  }

  private drawSummaryCardSlide(ctx: CanvasRenderingContext2D, slide: WrappedSlide): void {
    const summary = slide.summary;
    if (!summary) return;

    const tr = this.i18n.t();
    const accent = '#f97316';
    const accentLight = '#fdba74';
    const cardLeft = 72;
    const cardW = STORY_WIDTH - cardLeft * 2; // 936px
    const cardR = 40;
    const pad = 56;
    const innerX = cardLeft + pad;
    const innerRight = cardLeft + cardW - pad;
    const innerW = cardW - pad * 2; // 824px

    // ---- Measure single poster card (matches on-screen slide 1:1) --------
    const headerH = 26 + 18 + 74; // masthead + gap + "Rückblick 2026"
    const heroH = 140 + 28 + 30 + 16 + 14; // hero line + gap + active days text + gap + bar
    const kpiH = summary.kpis.length > 0 ? 48 + 132 : 0;
    const highlightsH = summary.highlights.length > 0 ? 48 + 34 + 18 + 168 : 0;
    const sportRowH = 60;
    const sportsH =
      summary.topSports.length > 0
        ? 48 + 34 + 16 + summary.topSports.length * sportRowH - 14
        : 0;
    const footerH = 48 + 30 + 24;

    const panelH =
      pad +
      headerH +
      44 +
      heroH +
      kpiH +
      highlightsH +
      sportsH +
      footerH +
      pad;

    const cardTop = SAFE_TOP + Math.max(0, (SAFE_H - panelH) / 2);

    // ---- Poster Card Surface (NO duplicate topo rings inside!) -----------
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 64;
    ctx.shadowOffsetY = 24;
    const cardGrad = ctx.createLinearGradient(cardLeft, cardTop, cardLeft + cardW, cardTop + panelH);
    cardGrad.addColorStop(0, 'rgba(28, 24, 21, 0.94)');
    cardGrad.addColorStop(0.52, 'rgba(13, 16, 15, 0.97)');
    cardGrad.addColorStop(1, 'rgba(9, 11, 10, 0.99)');
    this.fillRoundRect(
      ctx,
      cardLeft,
      cardTop,
      cardW,
      panelH,
      cardR,
      cardGrad,
      'rgba(255, 255, 255, 0.14)',
      2
    );
    ctx.restore();

    // Clip top orange accent bar & subtle corner glow inside card corners
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cardLeft + cardR, cardTop);
    ctx.arcTo(cardLeft + cardW, cardTop, cardLeft + cardW, cardTop + panelH, cardR);
    ctx.arcTo(cardLeft + cardW, cardTop + panelH, cardLeft, cardTop + panelH, cardR);
    ctx.arcTo(cardLeft, cardTop + panelH, cardLeft, cardTop, cardR);
    ctx.arcTo(cardLeft, cardTop, cardLeft + cardW, cardTop, cardR);
    ctx.closePath();
    ctx.clip();

    const cornerGlow = ctx.createRadialGradient(
      cardLeft + cardW - 60,
      cardTop + 60,
      0,
      cardLeft + cardW - 60,
      cardTop + 60,
      420
    );
    cornerGlow.addColorStop(0, 'rgba(249, 115, 22, 0.16)');
    cornerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cornerGlow;
    ctx.fillRect(cardLeft, cardTop, cardW, panelH);

    const barGrad = ctx.createLinearGradient(cardLeft, cardTop, cardLeft + cardW, cardTop);
    barGrad.addColorStop(0, '#f97316');
    barGrad.addColorStop(0.55, '#fdba74');
    barGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = barGrad;
    ctx.fillRect(cardLeft, cardTop, cardW, 8);
    ctx.restore();

    let py = cardTop + pad;

    // ---- 1. Top Header: Brand + "Rückblick 2026" -------------------------
    ctx.fillStyle = accent;
    ctx.fillRect(innerX, py + 4, 18, 18);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 22px ${MONO_FONT}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    this.fillSpacedText(ctx, 'GARMIN WRAPPED', innerX + 34, py + 1, 4);
    py += 26 + 18;

    const titleSize = 72;
    ctx.font = `700 ${titleSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const prefixText = `${summary.headline} `;
    const prefixW = ctx.measureText(prefixText).width;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(prefixText, innerX, py);

    const yearText = String(summary.year);
    const yearW = ctx.measureText(yearText).width;
    const yearGrad = ctx.createLinearGradient(innerX + prefixW, py, innerX + prefixW + yearW, py + titleSize);
    yearGrad.addColorStop(0, '#ffffff');
    yearGrad.addColorStop(0.55, accentLight);
    yearGrad.addColorStop(1, accent);
    ctx.fillStyle = yearGrad;
    ctx.fillText(yearText, innerX + prefixW, py);
    py += 74 + 44;

    // ---- 2. Connected Hero Block: Active Hours + Year Consistency Bar ----
    ctx.font = `500 38px ${FONT_FAMILY}`;
    const unitW = ctx.measureText(summary.heroUnit).width;
    const maxHeroW = innerW - unitW - 24;

    let heroSize = 144;
    while (heroSize > 56) {
      ctx.font = `700 ${heroSize}px ${FONT_FAMILY}`;
      if (ctx.measureText(summary.heroValue).width <= maxHeroW) break;
      heroSize -= 4;
    }
    const heroValW = ctx.measureText(summary.heroValue).width;
    const heroBaselineY = py + 128;

    ctx.save();
    const heroGrad = ctx.createLinearGradient(0, py, 0, heroBaselineY);
    heroGrad.addColorStop(0.2, '#ffffff');
    heroGrad.addColorStop(1, '#fed7aa');
    ctx.shadowColor = 'rgba(249, 115, 22, 0.28)';
    ctx.shadowBlur = 36;
    ctx.fillStyle = heroGrad;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(summary.heroValue, innerX - 4, heroBaselineY);
    ctx.restore();

    ctx.font = `500 38px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(summary.heroUnit, innerX + heroValW + 22, heroBaselineY - 4);

    py += 140 + 28;

    // Active-days narrative line + percentage
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    let cursorX = innerX;

    ctx.font = `500 28px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillText(summary.activeDaysPrefix, cursorX, py);
    cursorX += ctx.measureText(summary.activeDaysPrefix).width;

    ctx.font = `700 28px ${FONT_FAMILY}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(summary.activeDaysValue, cursorX, py);
    cursorX += ctx.measureText(summary.activeDaysValue).width;

    ctx.font = `500 28px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillText(summary.activeDaysSuffix, cursorX, py);

    ctx.font = `700 24px ${MONO_FONT}`;
    ctx.fillStyle = accentLight;
    ctx.textAlign = 'right';
    ctx.fillText(summary.activeDaysPercentLabel, innerRight, py + 3);

    py += 30 + 16;

    // Year consistency progress bar
    const trackH = 14;
    this.fillRoundRect(ctx, innerX, py, innerW, trackH, trackH / 2, 'rgba(255, 255, 255, 0.11)');
    if (summary.activeDaysPercent > 0) {
      const fillW = Math.max(trackH, Math.round((summary.activeDaysPercent / 100) * innerW));
      const fillGrad = ctx.createLinearGradient(innerX, py, innerX + fillW, py);
      fillGrad.addColorStop(0, '#ea580c');
      fillGrad.addColorStop(0.55, '#f97316');
      fillGrad.addColorStop(1, '#fdba74');
      ctx.save();
      ctx.shadowColor = 'rgba(249, 115, 22, 0.45)';
      ctx.shadowBlur = 18;
      this.fillRoundRect(ctx, innerX, py, fillW, trackH, trackH / 2, fillGrad);
      ctx.restore();
    }

    py += trackH;

    // ---- 3. Swiss Spec Strip (3 equal columns with vertical dividers) ----
    if (summary.kpis.length > 0) {
      py += 48;
      const stripTop = py;
      const stripH = 132;
      const stripBottom = stripTop + stripH;

      this.drawHairline(ctx, innerX, innerRight, stripTop);
      this.drawHairline(ctx, innerX, innerRight, stripBottom);

      const count = summary.kpis.length;
      const colW = innerW / count;
      for (let i = 0; i < count; i++) {
        const kpi = summary.kpis[i];
        if (i > 0) {
          const divX = innerX + i * colW;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(divX, stripTop);
          ctx.lineTo(divX, stripBottom);
          ctx.stroke();
        }

        const cellPadLeft = i === 0 ? 0 : 28;
        const cellPadRight = i === count - 1 ? 0 : 20;
        const kx = innerX + i * colW + cellPadLeft;
        const maxCellW = colW - cellPadLeft - cellPadRight;

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = `600 19px ${MONO_FONT}`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.fillText(kpi.label.toUpperCase(), kx, stripTop + 24);

        this.drawFittedTextLeft(ctx, kpi.value, kx, stripTop + 60, 46, maxCellW, 700);
      }
      py = stripBottom;
    }

    // ---- 4. Prominent Highlights Cards (1–3 warm-accented tiles) ---------
    if (summary.highlights.length > 0) {
      py += 48;
      ctx.font = `700 20px ${MONO_FONT}`;
      ctx.fillStyle = accentLight;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      this.fillSpacedText(ctx, tr.recapHighlightsLabel.toUpperCase(), innerX, py + 2, 3);
      py += 34 + 18;

      const count = summary.highlights.length;
      const gap = 20;
      const tileW = (innerW - gap * (count - 1)) / count;
      const tileH = 168;

      for (let i = 0; i < count; i++) {
        const item = summary.highlights[i];
        const tx = innerX + i * (tileW + gap);

        const tileGrad = ctx.createLinearGradient(tx, py, tx, py + tileH);
        tileGrad.addColorStop(0, 'rgba(249, 115, 22, 0.16)');
        tileGrad.addColorStop(1, 'rgba(249, 115, 22, 0.04)');
        this.fillRoundRect(
          ctx,
          tx,
          py,
          tileW,
          tileH,
          26,
          tileGrad,
          'rgba(251, 146, 60, 0.34)',
          2
        );

        const padX = 24;
        const iconSize = 28;
        const labelFont = `700 17px ${MONO_FONT}`;
        const labelMaxW = tileW - padX * 2 - iconSize - 12;
        const labelLines = this.wrapText(ctx, item.label.toUpperCase(), labelFont, labelMaxW).slice(
          0,
          2
        );
        this.drawLines(ctx, labelLines, tx + padX, py + 24, labelFont, '#fed7aa', 22, 'left');

        this.drawLucideHighlightIcon(
          ctx,
          item.icon,
          tx + tileW - padX - iconSize,
          py + 22,
          iconSize,
          '#fb923c'
        );

        this.drawFittedTextLeft(ctx, item.value, tx + padX, py + tileH - 66, 44, tileW - padX * 2, 700);
      }

      py += tileH;
    }

    // ---- 5. Top 3 Sports (editorial monospace numbering) -----------------
    if (summary.topSports.length > 0) {
      py += 48;
      this.drawSectionLabel(ctx, tr.topSports, innerX, py);
      py += 34 + 16;

      for (const sp of summary.topSports) {
        const midY = py + 22;
        const isTop = sp.rank === 1;

        ctx.font = `700 26px ${MONO_FONT}`;
        ctx.fillStyle = isTop ? '#fb923c' : 'rgba(255, 255, 255, 0.45)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`0${sp.rank}`, innerX, midY);

        ctx.font = `600 28px ${MONO_FONT}`;
        const valW = ctx.measureText(sp.value).width;
        ctx.fillStyle = isTop ? '#fed7aa' : 'rgba(255, 255, 255, 0.72)';
        ctx.textAlign = 'right';
        ctx.fillText(sp.value, innerRight, midY);

        ctx.font = `${isTop ? '700' : '500'} 34px ${FONT_FAMILY}`;
        ctx.fillStyle = isTop ? '#ffffff' : 'rgba(255, 255, 255, 0.88)';
        ctx.textAlign = 'left';
        ctx.fillText(
          this.truncateText(ctx, sp.name, innerW - 64 - valW - 24),
          innerX + 64,
          midY
        );

        py += sportRowH;
      }
      py -= 14;
    }

    // ---- 6. Editorial Poster Footer --------------------------------------
    py += 48;
    this.drawHairline(ctx, innerX, innerRight, py);
    py += 30;

    ctx.font = `700 20px ${MONO_FONT}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    this.fillSpacedText(ctx, tr.storyFooterLeft, innerX, py, 3);

    ctx.textAlign = 'right';
    ctx.fillStyle = accentLight;
    ctx.fillText('#GARMINWRAPPED', innerRight, py);
  }

  /** Renders the exact Lucide 24×24 SVG icon geometry cleanly onto the 2D canvas via Path2D. */
  private drawLucideHighlightIcon(
    ctx: CanvasRenderingContext2D,
    icon: SlideSummaryHighlightIcon,
    x: number,
    y: number,
    size: number,
    color: string
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (icon === 'timer') {
      ctx.beginPath();
      ctx.moveTo(10, 2);
      ctx.lineTo(14, 2);
      ctx.moveTo(12, 14);
      ctx.lineTo(15, 11);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(12, 14, 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (icon === 'flame') {
      ctx.stroke(
        new Path2D(
          'M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4'
        )
      );
    } else {
      const footprintPaths = [
        'M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z',
        'M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z',
        'M16 17h4',
        'M4 13h4',
      ];
      for (const d of footprintPaths) {
        ctx.stroke(new Path2D(d));
      }
    }

    ctx.restore();
  }

  /** Single unified topographic contour backdrop (never duplicated inside the card). */
  private drawTopographicBackdrop(ctx: CanvasRenderingContext2D): void {
    const glows: [number, number, number, string][] = [
      [STORY_WIDTH * 0.88, STORY_HEIGHT * 0.14, 680, 'rgba(249, 115, 22, 0.20)'],
      [STORY_WIDTH * 0.14, STORY_HEIGHT * 0.86, 620, 'rgba(234, 88, 12, 0.10)'],
    ];
    for (const [x, y, r, color] of glows) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
    }

    // Smooth topographic contour waves across the lower backdrop
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
    ctx.lineWidth = 2;
    const baseYs = [1480, 1585, 1690, 1795];
    for (const by of baseYs) {
      ctx.beginPath();
      ctx.moveTo(-40, by + 60);
      ctx.bezierCurveTo(260, by - 85, 520, by + 100, 820, by - 35);
      ctx.bezierCurveTo(960, by - 90, 1040, by - 50, 1140, by - 75);
      ctx.stroke();
    }

    // Single set of concentric summit rings top-right
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.13)';
    ctx.lineWidth = 2;
    for (const [rx, ry] of [
      [340, 150],
      [235, 102],
      [130, 55],
    ]) {
      ctx.beginPath();
      ctx.ellipse(STORY_WIDTH * 0.88, STORY_HEIGHT * 0.14, rx, ry, -0.26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSectionLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void {
    ctx.font = `700 20px ${MONO_FONT}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    this.fillSpacedText(ctx, text.toUpperCase(), x, y + 2, 3);
  }

  private drawHairline(ctx: CanvasRenderingContext2D, x1: number, x2: number, y: number): void {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  }

  /** Draws left-aligned text with manual letter spacing (canvas letterSpacing is not universally supported). */
  private fillSpacedText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    spacing: number
  ): void {
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    let cursor = x;
    for (const ch of text) {
      ctx.fillText(ch, cursor, y);
      cursor += ctx.measureText(ch).width + spacing;
    }
    ctx.textAlign = prevAlign;
  }

  private truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let result = text;
    while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
      result = result.slice(0, -1);
    }
    return `${result.trimEnd()}…`;
  }

  private drawHighlightCard(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    card: { label: string; value: string; detail?: string; subdetail?: string }
  ): void {
    this.drawGlassCard(ctx, x, y, w, h, 30);

    const padX = 34;
    const innerW = w - padX * 2;
    let cy = y + 30;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 21px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(card.label.toUpperCase(), x + padX, cy);
    cy += 34;

    const valH = this.drawFittedTextLeft(ctx, card.value, x + padX, cy, 48, innerW, 900);
    cy += valH + 14;

    if (card.detail) {
      const detailLines = this.wrapText(ctx, card.detail, `600 27px ${FONT_FAMILY}`, innerW).slice(0, 2);
      cy = this.drawLines(
        ctx,
        detailLines,
        x + padX,
        cy,
        `600 27px ${FONT_FAMILY}`,
        'rgba(255, 255, 255, 0.94)',
        35,
        'left'
      );
    }

    if (card.subdetail) {
      cy += 4;
      const subLines = this.wrapText(ctx, card.subdetail, `500 23px ${FONT_FAMILY}`, innerW).slice(0, 1);
      this.drawLines(
        ctx,
        subLines,
        x + padX,
        cy,
        `500 23px ${FONT_FAMILY}`,
        'rgba(255, 255, 255, 0.74)',
        30,
        'left'
      );
    }
  }

  private drawEyebrowPill(
    ctx: CanvasRenderingContext2D,
    cx: number,
    y: number,
    text: string,
    accentColor: string
  ): number {
    const label = text.toUpperCase();
    ctx.font = `700 23px ${FONT_FAMILY}`;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 64;
    const pillH = 56;
    const pillX = cx - pillW / 2;

    this.fillRoundRect(
      ctx,
      pillX,
      y,
      pillW,
      pillH,
      pillH / 2,
      'rgba(255, 255, 255, 0.12)',
      'rgba(255, 255, 255, 0.22)',
      1.5
    );

    ctx.fillStyle = accentColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, y + pillH / 2 + 1);

    return y + pillH;
  }

  private drawGlassCard(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number
  ): void {
    this.fillRoundRect(ctx, x, y, w, h, radius, 'rgba(0, 0, 0, 0.34)', 'rgba(255, 255, 255, 0.18)', 1.5);
  }

  private fillRoundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fillStyle: string | CanvasGradient,
    strokeStyle?: string,
    lineWidth = 1.5
  ): void {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();

    ctx.fillStyle = fillStyle;
    ctx.fill();

    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  private fillRoundTopRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const radius = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.lineTo(x + w - radius, y);
    ctx.arcTo(x + w, y, x + w, y + radius, radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  private drawFittedText(
    ctx: CanvasRenderingContext2D,
    text: string,
    cx: number,
    y: number,
    maxFontSize: number,
    maxWidth: number,
    weight: number
  ): number {
    let size = maxFontSize;
    while (size > 24) {
      ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 4;
    }

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(text, cx, y);
    return size;
  }

  private drawFittedTextLeft(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxFontSize: number,
    maxWidth: number,
    weight: number
  ): number {
    let size = maxFontSize;
    while (size > 20) {
      ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(text, x, y);
    return size;
  }

  private wrapText(
    ctx: CanvasRenderingContext2D,
    text: string,
    font: string,
    maxWidth: number
  ): string[] {
    ctx.font = font;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  private drawLines(
    ctx: CanvasRenderingContext2D,
    lines: string[],
    x: number,
    y: number,
    font: string,
    color: string,
    lineHeight: number,
    align: CanvasTextAlign
  ): number {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';

    let cursorY = y;
    for (const line of lines) {
      ctx.fillText(line, x, cursorY);
      cursorY += lineHeight;
    }
    return cursorY;
  }

  private layoutPillRows(
    ctx: CanvasRenderingContext2D,
    items: string[],
    font: string,
    maxRowW: number,
    padX: number,
    gap: number
  ): PillMeasure[][] {
    ctx.font = font;
    const rows: PillMeasure[][] = [];
    let currentRow: PillMeasure[] = [];
    let currentW = 0;

    for (const text of items) {
      const width = Math.ceil(ctx.measureText(text).width) + padX * 2;
      const needed = currentRow.length === 0 ? width : currentW + gap + width;
      if (needed > maxRowW && currentRow.length > 0) {
        rows.push(currentRow);
        currentRow = [{ text, width }];
        currentW = width;
      } else {
        currentRow.push({ text, width });
        currentW = needed;
      }
    }
    if (currentRow.length > 0) rows.push(currentRow);
    return rows;
  }

  private drawCenteredPillRows(
    ctx: CanvasRenderingContext2D,
    rows: PillMeasure[][],
    cx: number,
    startY: number,
    font: string,
    pillH: number,
    gap: number,
    fillColor = 'rgba(255, 255, 255, 0.12)',
    strokeColor = 'rgba(255, 255, 255, 0.2)',
    textColor = '#ffffff'
  ): number {
    ctx.font = font;
    let y = startY;
    const rowStep = pillH + gap + 2;

    for (const row of rows) {
      const totalRowW = row.reduce((sum, p) => sum + p.width, 0) + gap * (row.length - 1);
      let x = cx - totalRowW / 2;

      for (const pill of row) {
        this.fillRoundRect(ctx, x, y, pill.width, pillH, pillH / 2, fillColor, strokeColor, 1.5);
        ctx.fillStyle = textColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pill.text, x + pill.width / 2, y + pillH / 2 + 1);
        x += pill.width + gap;
      }
      y += rowStep;
    }

    return y;
  }
}
