import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-stat-slide',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="h-full w-full flex flex-col items-center justify-center p-8 text-center" 
         [ngClass]="colorClass">
      <h2 class="text-3xl md:text-5xl font-bold mb-8 uppercase tracking-widest opacity-80 animate-fade-in-down">
        {{ title }}
      </h2>
      
      <div class="flex flex-col items-center animate-scale-in">
        <span class="text-7xl md:text-9xl font-black mb-2 drop-shadow-lg">
          {{ stat }}
        </span>
        <span *ngIf="unit" class="text-2xl md:text-4xl font-medium opacity-90">
          {{ unit }}
        </span>
      </div>

      <p *ngIf="subtext" class="mt-12 text-xl md:text-2xl font-light opacity-75 max-w-lg animate-fade-in-up">
        {{ subtext }}
      </p>
    </div>
  `,
    styles: [`
    @keyframes fadeInDown {
      from { opacity: 0; transform: translateY(-20px); }
      to { opacity: 0.8; transform: translateY(0); }
    }
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 0.75; transform: translateY(0); }
    }
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.9); }
      to { opacity: 1; transform: scale(1); }
    }
    .animate-fade-in-down { animation: fadeInDown 1s ease-out forwards; }
    .animate-fade-in-up { animation: fadeInUp 1s ease-out 0.5s forwards; opacity: 0; }
    .animate-scale-in { animation: scaleIn 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) 0.2s forwards; opacity: 0;}
  `]
})
export class StatSlideComponent {
    @Input() title: string = '';
    @Input() stat: string | number = '';
    @Input() unit: string = '';
    @Input() subtext: string = '';
    @Input() colorClass: string = 'bg-gradient-to-br from-purple-600 to-blue-600 text-white';
}
