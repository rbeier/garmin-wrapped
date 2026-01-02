import { Component, Input, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Activity } from '../../types/Activity';
import { ActivityService } from '../../services/activity.service';
import { StatSlideComponent } from '../stat-slide/stat-slide.component';
import { LucideAngularModule, ChevronLeft, ChevronRight, X, Download } from 'lucide-angular';
import * as config from '../../../app.config.json';
import html2canvas from 'html2canvas';

interface SlideData {
    title: string;
    stat: string | number;
    unit: string;
    subtext: string;
    colorClass: string;
}

@Component({
    selector: 'app-wrapped-container',
    standalone: true,
    imports: [CommonModule, StatSlideComponent, LucideAngularModule],

    // ... (existing imports)

    templateUrl: './wrapped.component.html',
    // ... styles
})
export class WrappedContainerComponent implements OnInit {
    @Input() activities: Activity[] = [];
    @ViewChild('slideContainer') slideContainer!: ElementRef;

    slides: SlideData[] = [];
    currentIndex = 0;
    isCapturing = false;

    readonly ChevronLeft = ChevronLeft;
    readonly ChevronRight = ChevronRight;
    readonly X = X;
    // Download icon is needed but not assigned to a property? 
    // LucideAngularModule handles registration, but template usage via string name works if registered.

    // ... constructor and ngOnInit

    async downloadSlide() {
        if (!this.slideContainer) return;

        this.isCapturing = true;
        // Small delay to let Angular update DOM (hide buttons)
        await new Promise(resolve => setTimeout(resolve, 50));

        try {
            const canvas = await html2canvas(this.slideContainer.nativeElement, {
                scale: 2, // Check for retina display
                logging: false,
                useCORS: true,
                backgroundColor: null // Transparent background if not set, but we have bg classes
            });

            const link = document.createElement('a');
            link.download = `garmin-wrapped-${this.currentIndex + 1}.png`;
            link.href = canvas.toDataURL('image/png');
            document.body.appendChild(link); // Required for Firefox/some browsers
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error('Screenshot failed:', error);
        } finally {
            this.isCapturing = false;
        }
    }


    constructor(private activityService: ActivityService) { }

    ngOnInit() {
        this.generateSlides();
    }

    generateSlides() {
        const targetYear = (config as any).targetYear || 2025;

        // Filter for targetYear
        const activitiesYear = this.activityService.filterByYear(this.activities, targetYear);
        const { stats, unit } = this.activityService.getStatsByActivityType(activitiesYear);
        const totalActivities = activitiesYear.length;

        if (totalActivities === 0) {
            // Handle case with no activities? 
        }

        const colors = [
            'bg-gradient-to-br from-pink-600 to-rose-600',
            'bg-gradient-to-br from-purple-600 to-indigo-600',
            'bg-gradient-to-br from-cyan-600 to-blue-600',
            'bg-gradient-to-br from-emerald-500 to-teal-700',
            'bg-gradient-to-br from-orange-500 to-red-600',
            'bg-gradient-to-br from-slate-700 to-slate-900',
        ];

        // Slide 1: Intro
        this.slides.push({
            title: `${targetYear} Wrapped`,
            stat: totalActivities,
            unit: 'Activities',
            subtext: 'You kept moving this year!',
            colorClass: colors[0]
        });

        // Slide 2: Active Days
        const activeDays = this.activityService.countActiveDays(activitiesYear);
        const percent = Math.round(activeDays / 365 * 100);
        this.slides.push({
            title: 'Consistency',
            stat: activeDays,
            unit: 'Active Days',
            subtext: `That's ${percent}% of the year!`,
            colorClass: colors[4] // Orange/Red for intensity/consistency
        });

        // Sort stats by duration
        const sortedStats = Object.entries(stats).sort(([, a], [, b]) => b.totalDuration - a.totalDuration);

        // Slide for Top Sport
        if (sortedStats.length > 0) {
            const [type, data] = sortedStats[0];
            this.slides.push({
                title: 'Top Sport',
                stat: type,
                unit: '',
                subtext: `You spent most of your time doing this.`,
                colorClass: colors[1]
            });

            this.slides.push({
                title: type,
                stat: Math.round(data.totalDuration / 3600),
                unit: 'Hours',
                subtext: `That's ${data.count} sessions!`,
                colorClass: colors[1]
            });
        }

        // Slide for Top Distance (if applicable)
        const distanceStats = sortedStats.filter(([, data]) => data.totalDistance > 0);
        if (distanceStats.length > 0) {
            const distanceStat = distanceStats.reduce((max, curr) => curr[1].totalDistance > max[1].totalDistance ? curr : max, distanceStats[0]);

            const totalDist = distanceStat[1].totalDistance;
            const marathonDist = unit === 'km' ? 42.195 : 26.219;
            const marathons = (totalDist / marathonDist).toFixed(1);

            this.slides.push({
                title: 'Furthest Sport',
                stat: Math.round(totalDist),
                unit: unit === 'km' ? 'Kilometers' : 'Miles',
                subtext: `That's ${marathons} times a marathon!`,
                colorClass: colors[2]
            });
        }

        // Other sports
        if (sortedStats.length > 1) {
            this.slides.push({
                title: 'Variety',
                stat: sortedStats.length,
                unit: 'Different Sports',
                subtext: 'Way to mix it up!',
                colorClass: colors[3]
            });
        }

        // Final Slide
        this.slides.push({
            title: 'See you next year',
            stat: targetYear + 1,
            unit: '',
            subtext: 'Keep pushing your limits.',
            colorClass: colors[5]
        });
    }

    get currentSlideData() {
        return this.slides[this.currentIndex];
    }

    next() {
        if (this.currentIndex < this.slides.length - 1) {
            this.currentIndex++;
        } else {
            // Loop or end? Spotify wraps usually loop or show share. 
            // For now stay on last.
        }
    }

    prev() {
        if (this.currentIndex > 0) {
            this.currentIndex--;
        }
    }

    resetApp() {
        window.location.reload(); // Simple reset
    }
}
