import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { CsvService } from '../../services/csv.service';
import { AppLanguage, I18nService } from '../../services/i18n.service';
import { Activity } from '../../types/Activity';
import config from '../../../app.config.json';

interface AppConfig {
  targetYear?: number;
}

@Component({
  selector: 'app-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './upload.component.html',
  styleUrl: './upload.component.css',
})
export class UploadComponent {
  private readonly csvService = inject(CsvService);
  readonly i18n = inject(I18nService);

  readonly activitiesLoaded = output<Activity[]>();
  readonly isDragging = signal(false);
  readonly errorKey = signal<'notCsv' | 'noActivities' | 'parseFailed' | null>(null);
  readonly customError = signal('');
  readonly targetYear = (config as AppConfig).targetYear ?? 2026;

  setLanguage(lang: AppLanguage): void {
    this.i18n.setLanguage(lang);
  }

  getErrorMessage(): string {
    const key = this.errorKey();
    if (!key) return this.customError();
    const tr = this.i18n.t();
    switch (key) {
      case 'notCsv':
        return tr.errNotCsv;
      case 'noActivities':
        return tr.errNoActivities;
      case 'parseFailed':
        return tr.errParseFailed;
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    if (event.dataTransfer?.files.length) {
      void this.processFile(event.dataTransfer.files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      void this.processFile(input.files[0]);
      input.value = '';
    }
  }

  async processFile(file: File): Promise<void> {
    this.errorKey.set(null);
    this.customError.set('');
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        this.errorKey.set('notCsv');
        return;
      }
      const activities = await this.csvService.parse(file);
      if (activities.length === 0) {
        this.errorKey.set('noActivities');
        return;
      }
      this.activitiesLoaded.emit(activities);
    } catch (err: unknown) {
      if (err instanceof Error && err.message) {
        this.customError.set(err.message);
      } else {
        this.errorKey.set('parseFailed');
      }
    }
  }
}
