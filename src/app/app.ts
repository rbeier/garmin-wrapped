import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UploadComponent } from './components/upload/upload.component';
import { WrappedContainerComponent } from './components/wrapped/wrapped.component';
import { Activity } from './types/Activity';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, UploadComponent, WrappedContainerComponent],
  template: `
    <main class="h-screen w-screen overflow-auto bg-black font-sans">
      @if (!activities) {
        <app-upload 
          (activitiesLoaded)="onActivitiesLoaded($event)"
        ></app-upload>
      }
      
      @if (activities) {
        <app-wrapped-container 
          [activities]="activities"
        ></app-wrapped-container>
      }
    </main>
  `
})
export class AppComponent {
  activities: Activity[] | null = null;

  onActivitiesLoaded(activities: Activity[]) {
    this.activities = activities;
  }
}
