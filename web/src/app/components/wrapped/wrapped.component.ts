import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Activity } from '../../types/Activity';
import { ActivityService } from '../../services/activity.service';
import { StatSlideComponent } from '../stat-slide/stat-slide.component';
import { LucideAngularModule, ChevronLeft, ChevronRight, X } from 'lucide-angular';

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
    template: `
    <div class="fixed inset-0 bg-black text-white flex flex-col transition-colors duration-700"
         [ngClass]="currentSlideData.colorClass">
      
      <!-- Progress Bar -->
      <div class="absolute top-0 left-0 right-0 flex p-2 space-x-1 z-20">
        <div *ngFor="let slide of slides; let i = index" 
             class="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
          <div class="h-full bg-white transition-all duration-300"
               [style.width.%]="i < currentIndex ? 100 : (i === currentIndex ? 100 : 0)"
               [class.animate-progress]="i === currentIndex"></div>
        </div>
      </div>

      <!-- Close Button -->
      <button (click)="resetApp()" class="absolute top-4 right-4 z-30 p-2 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors">
        <lucide-icon name="x" class="w-6 h-6"></lucide-icon>
      </button>

      <!-- Slide Content -->
      <div class="flex-1 relative overflow-hidden" (click)="next()">
        <app-stat-slide
          *ngIf="slides.length > 0"
          [title]="currentSlideData.title"
          [stat]="currentSlideData.stat"
          [unit]="currentSlideData.unit"
          [subtext]="currentSlideData.subtext"
          [colorClass]="''" 
        ></app-stat-slide>
        <!-- Note: colorClass passed to container div for full background effect -->
      </div>
      
      <!-- Safe Area Bottom (Navigation Hints) -->
      <div class="h-24 flex items-center justify-between px-8 pb-8 z-20">
         <button (click)="prev(); $event.stopPropagation()" 
                 class="p-4 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition text-white/80"
                 [class.opacity-0]="currentIndex === 0">
           <lucide-icon name="chevron-left" class="w-8 h-8"></lucide-icon>
         </button>
         
         <div class="text-sm font-medium tracking-widest opacity-60 uppercase">
           Garmin Wrapped
         </div>

         <button (click)="next(); $event.stopPropagation()" 
                 class="p-4 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition text-white/80"
                 [class.opacity-0]="currentIndex === slides.length - 1">
           <lucide-icon name="chevron-right" class="w-8 h-8"></lucide-icon>
         </button>
      </div>
    </div>
  `,
    styles: [`
    .animate-progress {
      animation: progress 5s linear forwards; 
    }
    /* Simple auto-advance simulation via CSS is tricky without logic sync, keeping it simple for now */
  `]
})
export class WrappedContainerComponent implements OnInit {
    @Input() activities: Activity[] = [];

    slides: SlideData[] = [];
    currentIndex = 0;

    readonly ChevronLeft = ChevronLeft;
    readonly ChevronRight = ChevronRight;
    readonly X = X;

    constructor(private activityService: ActivityService) { }

    ngOnInit() {
        this.generateSlides();
    }

    generateSlides() {
        // Filter for 2025
        const activities2025 = this.activityService.filterByYear(this.activities, 2025);
        const { stats, unit } = this.activityService.getStatsByActivityType(activities2025);
        const totalActivities = activities2025.length;

        if (totalActivities === 0) {
            // Handle case with no 2025 activities? 
            // For now let it show 0.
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
            title: '2025 Wrapped',
            stat: totalActivities,
            unit: 'Activities',
            subtext: 'You kept moving this year!',
            colorClass: colors[0]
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

            this.slides.push({
                title: 'Furthest Sport',
                stat: Math.round(distanceStat[1].totalDistance),
                unit: unit === 'km' ? 'Kilometers' : 'Miles',
                subtext: `Running, cycling, or just going places with ${distanceStat[0]}.`,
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
            stat: '2026',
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
