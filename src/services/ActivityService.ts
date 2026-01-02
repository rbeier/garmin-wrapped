import { Activity } from '../types/Activity';

export class ActivityService {
    countActivitiesByYear(activities: Activity[], year: number): number {
        return this.filterByYear(activities, year).length;
    }

    filterByYear(activities: Activity[], year: number): Activity[] {
        return activities.filter(activity => {
            // Handle German 'Datum' or English 'Date'
            const dateStr = activity['Datum'] || activity['Date'];
            if (!dateStr) return false;

            // Parse the date. The format seems to be YYYY-MM-DD HH:mm:ss based on the CSV sample.
            const activityDate = new Date(dateStr);
            return activityDate.getFullYear() === year;
        });
    }

    countActiveDays(activities: Activity[]): number {
        const uniqueDays = new Set<string>();
        for (const activity of activities) {
            const dateStr = activity['Datum'] || activity['Date'];
            if (dateStr) {
                // Assumes 'YYYY-MM-DD HH:mm:ss' format, extract 'YYYY-MM-DD'
                const day = dateStr.split(' ')[0];
                uniqueDays.add(day);
            }
        }
        return uniqueDays.size;
    }

    getStatsByActivityType(activities: Activity[]): { stats: Record<string, { count: number; totalDistance: number; totalDuration: number }>; unit: string } {
        const stats: Record<string, { count: number; totalDistance: number; totalDuration: number }> = {};

        if (activities.length === 0) {
            return { stats, unit: 'km' };
        }

        // Detect System from first activity
        const firstActivity = activities[0];
        const isEnglish = !!firstActivity['Activity Type'];
        const unit = isEnglish ? 'mi' : 'km';

        for (const activity of activities) {
            // Detect Language/Headers
            const type = activity['Aktivitätstyp'] || activity['Activity Type'];
            const distStr = activity['Distanz'] || activity['Distance'];
            const durationStr = activity['Zeit'] || activity['Time'];

            let distance = this.parseDistance(distStr);

            // Unit Conversions to Base Unit (Miles or Km)

            if (isEnglish) {
                // System: Imperial (Miles)
                if (type.toLowerCase().includes('swim') || type.toLowerCase().includes('swimming')) {
                    // Yards to Miles
                    distance = distance * 0.000568182;
                }
                // Else assumed Miles (no conversion needed)
            } else {
                // System: Metric (Km)
                if (type.toLowerCase().includes('schwimmen') || type.toLowerCase().includes('schwimmbad')) {
                    // Meters to Km
                    distance = distance / 1000;
                }
                // Else assumed Km (no conversion needed)
            }

            const duration = this.parseDuration(durationStr);

            if (!stats[type]) {
                stats[type] = { count: 0, totalDistance: 0, totalDuration: 0 };
            }

            stats[type].count++;
            stats[type].totalDistance += distance;
            stats[type].totalDuration += duration;
        }

        return { stats, unit };
    }

    private parseDistance(distanceStr: string): number {
        if (!distanceStr || distanceStr === '--') return 0;
        // The sample '5.16' uses dot. 
        // Some might use comma. Remove thousands separators if any? 
        // Sample '1,322' calories used comma as thousands separator.
        // Distance '49.79'.
        // Let's remove comma if used as thousands separator, OR replace with dot if used as decimal?
        // In the head output: '5.16' (Distance)
        // In Radfahren output: '49.79'
        // In Freiwasserschwimmen output: '400'
        // In Bouldern Steps: '1,590'.
        // So comma is thousands separator.
        const cleanStr = distanceStr.replace(/,/g, '');
        const val = parseFloat(cleanStr);
        return isNaN(val) ? 0 : val;
    }

    private parseDuration(durationStr: string): number {
        if (!durationStr) return 0;
        // Format can be HH:MM:SS or MM:SS
        const parts = durationStr.split(':').map(Number);
        let seconds = 0;
        if (parts.length === 3) {
            seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
        } else if (parts.length === 2) {
            seconds = parts[0] * 60 + parts[1];
        }
        return seconds;
    }
}
