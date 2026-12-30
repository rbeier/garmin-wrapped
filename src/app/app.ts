import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { UploadComponent } from './components/upload/upload.component';
import { WrappedContainerComponent } from './components/wrapped/wrapped.component';
import { Activity } from './types/Activity';

@Component({
  selector: 'app-root',
  imports: [UploadComponent, WrappedContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen w-full bg-[#0c0f0e] text-white">
      @if (!activities()) {
        <app-upload (activitiesLoaded)="onActivitiesLoaded($event)" />
      } @else {
        <app-wrapped-container
          [activities]="activities()!"
          (resetRequested)="onReset()"
        />
      }
    </main>
  `,
})
export class AppComponent {
  readonly activities = signal<Activity[] | null>(null);

  onActivitiesLoaded(activities: Activity[]): void {
    this.activities.set(activities);
  }

  onReset(): void {
    this.activities.set(null);
  }
}
