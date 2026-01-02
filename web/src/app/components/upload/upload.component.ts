import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CsvService } from '../../services/csv.service';
import { Activity } from '../../types/Activity';
import { LucideAngularModule, UploadCloud } from 'lucide-angular';

@Component({
    selector: 'app-upload',
    standalone: true,
    imports: [CommonModule, LucideAngularModule],
    template: `
    <div class="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <div 
        class="w-full max-w-md bg-slate-800 rounded-3xl p-10 text-center border-4 border-dashed transition-all duration-300 cursor-pointer group"
        [ngClass]="{'border-emerald-500 bg-slate-700': isDragging, 'border-slate-600 hover:border-slate-500': !isDragging}"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
        (click)="fileInput.click()"
      >
        <div class="flex flex-col items-center justify-center space-y-6">
          <lucide-icon 
            name="upload-cloud" 
            class="text-slate-400 group-hover:text-white transition-colors h-16 w-16"
            [ngClass]="{'text-emerald-400': isDragging}"
          ></lucide-icon>
          
          <div class="space-y-2">
            <h3 class="text-2xl font-bold text-white">Upload Activities</h3>
            <p class="text-slate-400">Drag & drop your Garmin CSV here</p>
          </div>
          
          <button class="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-full transition-colors">
            Select File
          </button>
        </div>

        <input 
          #fileInput 
          type="file" 
          accept=".csv" 
          class="hidden" 
          (change)="onFileSelected($event)"
        >
      </div>
      
      <p *ngIf="error" class="mt-4 text-red-400 font-medium animate-pulse">{{ error }}</p>
    </div>
  `
})
export class UploadComponent {
    @Output() activitiesLoaded = new EventEmitter<Activity[]>();
    isDragging = false;
    error = '';
    readonly UploadCloud = UploadCloud;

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
