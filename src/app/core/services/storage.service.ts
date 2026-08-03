import { Injectable, signal } from '@angular/core';
import { ApplicationSettings } from '@nativescript/core';
import { CosmicEvent } from '../models/nasa.models';

const K = {
  BOOKMARKS: 'cse_bm', CACHE: 'cse_cache', ACTIVITY: 'cse_activity',
  RAW_FLARES: 'cse_raw_flares', RAW_CMES: 'cse_raw_cmes', RAW_STORMS: 'cse_raw_storms',
  RAW_TIMESTAMP: 'cse_raw_ts',
};

@Injectable({ providedIn: 'root' })
export class StorageService {
  readonly bookmarkedIds = signal<Set<string>>(new Set());
  readonly recentActivity = signal<string[]>([]);

  constructor() { this.load(); }

  isBookmarked(id: string): boolean { return this.bookmarkedIds().has(id); }

  toggleBookmark(ev: CosmicEvent): boolean {
    const ids = new Set(this.bookmarkedIds());
    if (ids.has(ev.id)) ids.delete(ev.id); else { ids.add(ev.id); this.log(`Bookmarked: ${ev.title}`); }
    this.bookmarkedIds.set(ids);
    try { ApplicationSettings.setString(K.BOOKMARKS, JSON.stringify([...ids])); } catch {}
    return ids.has(ev.id);
  }

  getBookmarkedEvents(all: CosmicEvent[]): CosmicEvent[] {
    const ids = this.bookmarkedIds();
    return all.filter(e => ids.has(e.id));
  }

  // ── Raw API data cache — used as fallback when a fetch fails so the app
  // shows the LAST SUCCESSFUL live data instead of jumping to 2024 seed data.
  cacheRawData(flares: unknown[], cmes: unknown[], storms: unknown[]): void {
    try {
      ApplicationSettings.setString(K.RAW_FLARES, JSON.stringify(flares));
      ApplicationSettings.setString(K.RAW_CMES, JSON.stringify(cmes));
      ApplicationSettings.setString(K.RAW_STORMS, JSON.stringify(storms));
      ApplicationSettings.setString(K.RAW_TIMESTAMP, new Date().toISOString());
    } catch {}
  }

  getRawCache(): { flares: any[]; cmes: any[]; storms: any[]; timestamp: Date | null } {
    try {
      const flares = JSON.parse(ApplicationSettings.getString(K.RAW_FLARES, '[]'));
      const cmes   = JSON.parse(ApplicationSettings.getString(K.RAW_CMES, '[]'));
      const storms = JSON.parse(ApplicationSettings.getString(K.RAW_STORMS, '[]'));
      const tsRaw  = ApplicationSettings.getString(K.RAW_TIMESTAMP, '');
      return { flares, cmes, storms, timestamp: tsRaw ? new Date(tsRaw) : null };
    } catch {
      return { flares: [], cmes: [], storms: [], timestamp: null };
    }
  }

  hasRawCache(): boolean {
    const c = this.getRawCache();
    return c.flares.length > 0 || c.cmes.length > 0 || c.storms.length > 0;
  }

  cacheEvents(events: CosmicEvent[]): void {
    try {
      const data = events.map(e => ({ ...e, startTime: e.startTime.toISOString() }));
      ApplicationSettings.setString(K.CACHE, JSON.stringify(data));
    } catch {}
  }

  getCachedEvents(): CosmicEvent[] {
    try {
      const raw = ApplicationSettings.getString(K.CACHE, '[]');
      return (JSON.parse(raw) as any[]).map(e => ({ ...e, startTime: new Date(e.startTime) }));
    } catch { return []; }
  }

  log(action: string): void {
    const current = this.recentActivity().slice(0, 19);
    const updated = [`${new Date().toLocaleTimeString()} – ${action}`, ...current];
    this.recentActivity.set(updated);
    try { ApplicationSettings.setString(K.ACTIVITY, JSON.stringify(updated)); } catch {}
  }

  private load(): void {
    try { this.bookmarkedIds.set(new Set(JSON.parse(ApplicationSettings.getString(K.BOOKMARKS, '[]')))); } catch {}
    try { this.recentActivity.set(JSON.parse(ApplicationSettings.getString(K.ACTIVITY, '[]'))); } catch {}
  }
}
