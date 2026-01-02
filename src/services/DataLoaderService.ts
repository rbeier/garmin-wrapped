import fs from 'fs';
import { parse } from 'csv-parse';

import { Activity } from '../types/Activity';

export class DataLoaderService {
    async loadActivities(filePath: string): Promise<Activity[]> {
        const activities: Activity[] = [];
        const parser = fs
            .createReadStream(filePath)
            .pipe(parse({
                columns: true,
                trim: true,
                skip_empty_lines: true
            }));

        for await (const record of parser) {
            activities.push(record);
        }
        return activities;
    }
}
