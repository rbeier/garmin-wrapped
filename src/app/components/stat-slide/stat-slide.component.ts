import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { WrappedSlide } from '../../types/Slide';

@Component({
  selector: 'app-stat-slide',
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stat-slide.component.html',
  styleUrl: './stat-slide.component.css',
})
export class StatSlideComponent {
  readonly i18n = inject(I18nService);

  readonly slide = input.required<WrappedSlide>();
  readonly year = input<number>(2026);

  monthBarHeightPx(percentHeight: number): number {
    return Math.max(8, Math.round((percentHeight / 100) * 156));
  }

  weekdayBarHeightPx(percentHeight: number): number {
    return Math.max(8, Math.round((percentHeight / 100) * 92));
  }

  metricsGridClass(cardCount: number): string {
    if (cardCount === 2 || cardCount === 4) {
      return 'grid-cols-1 sm:grid-cols-2';
    }
    return 'grid-cols-1 sm:grid-cols-3';
  }

  summaryColsClass(itemCount: number): string {
    if (itemCount === 1) return 'grid-cols-1';
    if (itemCount === 2) return 'grid-cols-2';
    return 'grid-cols-3';
  }
}
