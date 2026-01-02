import { Injectable } from '@angular/core';
import Papa from 'papaparse';
import { Activity } from '../types/Activity';

@Injectable({
    providedIn: 'root'
})
export class CsvService {
    parse(file: File): Promise<Activity[]> {
        return new Promise((resolve, reject) => {
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    resolve(results.data as Activity[]);
                },
                error: (error) => {
                    reject(error);
                }
            });
        });
    }
}
