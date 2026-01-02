import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CsvService } from '../../services/csv.service';
import { Activity } from '../../types/Activity';
import { LucideAngularModule, UploadCloud, ShieldCheck } from 'lucide-angular';

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './upload.component.html'
})
export class UploadComponent {
  @Output() activitiesLoaded = new EventEmitter<Activity[]>();
  isDragging = false;
  error = '';
  readonly UploadCloud = UploadCloud;
  readonly ShieldCheck = ShieldCheck;

  constructor(private csvService: CsvService) { }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    if (event.dataTransfer?.files.length) {
      this.processFile(event.dataTransfer.files[0]);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.processFile(input.files[0]);
    }
  }

  async processFile(file: File) {
    this.error = '';
    try {
      if (!file.name.endsWith('.csv')) {
        throw new Error('Please upload a CSV file.');
      }
      const activities = await this.csvService.parse(file);
      if (activities.length === 0) {
        throw new Error('No activities found in CSV.');
      }
      this.activitiesLoaded.emit(activities);
    } catch (err: any) {
      this.error = err.message || 'Failed to parse file.';
    }
  }
}
