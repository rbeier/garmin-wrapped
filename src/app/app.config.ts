import { ApplicationConfig, provideBrowserGlobalErrorListeners, isDevMode, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideServiceWorker } from '@angular/service-worker';
import {
  LucideAngularModule,
  UploadCloud,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
  FolderDown,
  Flame,
  Footprints,
  Mountain,
  HeartPulse,
  Trophy,
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  Zap,
  Award,
  Dumbbell,
  RotateCcw,
  Timer,
  Compass,
  Share2,
} from 'lucide-angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    importProvidersFrom(
      LucideAngularModule.pick({
        UploadCloud,
        ShieldCheck,
        ChevronLeft,
        ChevronRight,
        X,
        Download,
        FolderDown,
        Flame,
        Footprints,
        Mountain,
        HeartPulse,
        Trophy,
        Calendar,
        Clock,
        MapPin,
        Sparkles,
        Zap,
        Award,
        Dumbbell,
        RotateCcw,
        Timer,
        Compass,
        Share2,
      })
    ),
  ],
};
