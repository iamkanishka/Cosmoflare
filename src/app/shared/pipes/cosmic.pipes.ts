import { Pipe, PipeTransform } from '@angular/core';

/**
 * CosmicDatePipe
 *
 * Formats dates into clean, human-readable strings with NO timezone suffix.
 * The raw NASA timestamps are UTC. We display them in local time (device timezone)
 * so the user sees a meaningful time, labelled simply — no "GMT+0530 (IST)" noise.
 *
 * Formats:
 *   'short'     →  "29 May, 12:10"          (default — used in lists)
 *   'day'       →  "Fri 29 May"             (date only, day-of-week)
 *   'time'      →  "12:10"                  (time only, 24h)
 *   'timesec'   →  "12:10:30"               (time with seconds)
 *   'date'      →  "29 May 2026"            (full date)
 *   'full'      →  "Fri 29 May 2026, 12:10" (full datetime)
 *   'relative'  →  "2 days ago" / "just now" / "in 3 hrs"
 */
@Pipe({ name: 'cosmicDate', standalone: false })
export class CosmicDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined, format: string = 'short'): string {
    if (!value) return '—';
    const d = typeof value === 'string' ? new Date(value) : value;
    if (isNaN(d.getTime())) return '—';

    switch (format) {

      case 'time':
        return this.pad(d.getHours()) + ':' + this.pad(d.getMinutes());

      case 'timesec':
        return this.pad(d.getHours()) + ':' + this.pad(d.getMinutes()) + ':' + this.pad(d.getSeconds());

      case 'day':
        return this.dayName(d) + ' ' + d.getDate() + ' ' + this.monthName(d);

      case 'date':
        return d.getDate() + ' ' + this.monthName(d) + ' ' + d.getFullYear();

      case 'full':
        return this.dayName(d) + ' ' + d.getDate() + ' ' + this.monthName(d)
          + ' ' + d.getFullYear() + ', ' + this.pad(d.getHours()) + ':' + this.pad(d.getMinutes());

      case 'relative':
        return this.relative(d);

      case 'short':
      default:
        return d.getDate() + ' ' + this.monthName(d) + ' ' + d.getFullYear() + ', '
          + this.pad(d.getHours()) + ':' + this.pad(d.getMinutes());
    }
  }

  private pad(n: number): string { return n < 10 ? '0' + n : '' + n; }

  private MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  private DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  private monthName(d: Date): string { return this.MONTHS[d.getMonth()]; }
  private dayName(d: Date): string   { return this.DAYS[d.getDay()]; }

  private relative(d: Date): string {
    const diffMs  = Date.now() - d.getTime();
    const diffMin = Math.round(diffMs / 60000);
    const diffHr  = Math.round(diffMs / 3600000);
    const diffDay = Math.round(diffMs / 86400000);
    if (Math.abs(diffMin) < 2)   return 'just now';
    if (Math.abs(diffMin) < 60)  return diffMin > 0 ? `${diffMin} min ago`   : `in ${-diffMin} min`;
    if (Math.abs(diffHr)  < 24)  return diffHr  > 0 ? `${diffHr} hr ago`    : `in ${-diffHr} hr`;
    if (Math.abs(diffDay) < 30)  return diffDay > 0 ? `${diffDay} days ago`  : `in ${-diffDay} days`;
    return d.getDate() + ' ' + this.MONTHS[d.getMonth()];
  }
}

@Pipe({ name: 'severityColor', standalone: false })
export class SeverityColorPipe implements PipeTransform {
  transform(severity: string): string {
    const map: Record<string, string> = {
      EXTREME: '#ff2244', SEVERE: '#ff5500', STRONG: '#ff9900',
      MODERATE: '#ffcc00', MINOR: '#00ffaa',
    };
    return map[severity] ?? '#7888bb';
  }
}

@Pipe({ name: 'eventTypeLabel', standalone: false })
export class EventTypeLabelPipe implements PipeTransform {
  transform(type: string): string {
    const map: Record<string, string> = {
      SOLAR_FLARE: 'Solar Flare', CME: 'Coronal Mass Ejection',
      GEOMAGNETIC_STORM: 'Geomagnetic Storm', SEP: 'Solar Energetic Particle',
    };
    return map[type] ?? type;
  }
}

@Pipe({ name: 'kpLabel', standalone: false })
export class KpLabelPipe implements PipeTransform {
  transform(kp: number): string {
    if (kp >= 8) return 'G4-G5 Severe/Extreme';
    if (kp >= 6) return 'G2-G3 Moderate/Strong';
    if (kp >= 5) return 'G1 Minor Storm';
    if (kp >= 4) return 'Active';
    return 'Quiet';
  }
}

@Pipe({ name: 'flareClassDesc', standalone: false })
export class FlareClassDescPipe implements PipeTransform {
  transform(classType: string): string {
    const map: Record<string, string> = {
      X: 'Extreme — wide-area radio blackouts',
      M: 'Major — polar radio disruption',
      C: 'Moderate — minor disruption',
      B: 'Minor — sub-threshold activity',
      A: 'Minimal — background noise',
    };
    return map[classType?.[0]?.toUpperCase()] ?? 'Unknown class';
  }
}
