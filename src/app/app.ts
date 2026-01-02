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
    <main class="h-screen w-screen overflow-hidden bg-black font-sans">
      <app-upload 
        *ngIf="!activities" 
        (activitiesLoaded)="onActivitiesLoaded($event)"
      ></app-upload>
      
      <app-wrapped-container 
        *ngIf="activities" 
        [activities]="activities"
      ></app-wrapped-container>
    </main>
  `
})
export class AppComponent {
  activities: Activity[] | null = null;

  onActivitiesLoaded(activities: Activity[]) {
    this.activities = activities;
  }
}
