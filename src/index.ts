import { Command } from 'commander';
import path from 'path';
import figlet from 'figlet';
import Table from 'cli-table3';
import { DataLoaderService } from './services/DataLoaderService';
import { ActivityService } from './services/ActivityService';

const program = new Command();
const dataLoader = new DataLoaderService();
const activityService = new ActivityService();

console.log(figlet.textSync('Garmin Analyser'));

program
    .name('garmin-analyser')
    .description('Analyses Garmin activity data')
    .version('1.0.0')
    .option('-f, --file <path>', 'Path to activities.csv', 'activities.csv')
    .action(async (options) => {
        try {
            const filePath = path.resolve(process.cwd(), options.file);
            const activities = await dataLoader.loadActivities(filePath);

            const configPath = path.resolve(process.cwd(), 'garmin.config.json');
            let targetYear = 2025; // Default
            try {
                // Dynamic require/read to avoid ts compilation strictness on json outside src if not configured
                const fs = require('fs');
                const configFile = fs.readFileSync(configPath, 'utf8');
                const config = JSON.parse(configFile);
                if (config.targetYear) targetYear = config.targetYear;
            } catch (e) {
                console.warn('Could not read garmin.config.json, using default year 2025.');
            }

            const activitiesYear = activityService.filterByYear(activities, targetYear);
            console.log(`Total activities in ${targetYear}: ${activitiesYear.length}`);

            const activeDays = activityService.countActiveDays(activitiesYear);
            console.log(`Active Days: ${activeDays} (${Math.round(activeDays / 365 * 100)}% of the year)\n`);

            const { stats, unit } = activityService.getStatsByActivityType(activitiesYear);

            const table = new Table({
                head: ['Activity Type', 'Count', `Total Distance`, 'Total Duration']
            });

            const sortedStats = Object.entries(stats)
                .sort(([, a], [, b]) => b.totalDuration - a.totalDuration); // Sort by duration desc

            for (const [type, data] of sortedStats) {
                table.push([
                    type,
                    data.count,
                    data.totalDistance > 0 ? `${parseFloat(data.totalDistance.toFixed(2))} ${unit}` : '-',
                    formatDurationHumanReadable(data.totalDuration)
                ]);
            }

            console.log(table.toString());

        } catch (error) {
            console.error('Error:', error);
        }
    });

function formatDurationHumanReadable(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);

    // Simplification: if > 0 hours, show hours and minutes. If 0 hours, show minutes. 
    // If exact hour, show 0 minutes? "49 hours 19 minutes".
    // User asked for "49 hours 19 minutes". 

    const parts = [];
    if (h > 0) parts.push(`${h} hours`);
    if (m > 0 || (h === 0 && m === 0)) parts.push(`${m} minutes`);
    else if (h > 0 && m === 0) parts.push(`0 minutes`); // To be consistent "49 hours 0 minutes" if that's preferred, usually just hours is fine but let's stick to explicit if minutes > 0.

    // Better logic matching "49 hours 19 minutes":
    // If h > 0: "X hours Y minutes"
    // If h == 0: "Y minutes"

    if (h > 0) {
        return `${h} hours ${m} minutes`;
    } else {
        return `${m} minutes`;
    }
}

program.parse();
