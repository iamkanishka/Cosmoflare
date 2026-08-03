import { Injectable, signal, computed } from '@angular/core';
import { Http, ApplicationSettings } from '@nativescript/core';
import {
  SolarFlare, CME, GeomagneticStorm, SolarEnergeticParticle,
  EPICImage, CosmicEvent, SpaceWeatherSummary,
} from '../models/nasa.models';
import { StorageService } from './storage.service';
import { SEED_FLARES, SEED_CMES, SEED_STORMS } from './nasa-seed.data';

// Fallback public key — rate limited to 1000 req/hr per IP
const NASA_PUBLIC_KEY = 'dAlnKKv74iOc9gwbiqgXLK7RXyLkL3bi2CpWtf09';
const STORAGE_KEY_API = 'cosmoflare_api_key';
const DONKI_BASE      = 'https://api.nasa.gov/DONKI';

/** Returns the user's personal key if saved, otherwise the public fallback. */
function getApiKey(): string {
  try {
    const saved = ApplicationSettings.getString(STORAGE_KEY_API, '');
    return saved && saved.length >= 40 ? saved : NASA_PUBLIC_KEY;
  } catch (_) {
    return NASA_PUBLIC_KEY;
  }
}

/**
 * HTTP request using @nativescript/core Http — works on Android/iOS.
 * Browser fetch() is NOT available in the NativeScript JS runtime.
 * Returns null on any error — never throws.
 */
async function safeFetch<T>(url: string, timeoutMs = 25000): Promise<T | null> {
  return new Promise<T | null>(resolve => {
    const timer = setTimeout(() => {
      console.warn('[NASA] Request timed out:', url);
      resolve(null);
    }, timeoutMs);

    Http.request({
      url,
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })
    .then(res => {
      clearTimeout(timer);
      if (res.statusCode < 200 || res.statusCode >= 300) {
        console.warn(`[NASA] HTTP ${res.statusCode} for ${url}`);
        resolve(null);
        return;
      }
      try {
        // NS Http parses JSON automatically into res.content.toJSON()
        const data = res.content?.toJSON() as T;
        resolve(Array.isArray(data) || (data && typeof data === 'object') ? data : null);
      } catch (e) {
        console.warn('[NASA] JSON parse error:', e);
        resolve(null);
      }
    })
    .catch(err => {
      clearTimeout(timer);
      console.warn('[NASA] Request error:', err?.message || err);
      resolve(null);
    });
  });
}

@Injectable({ providedIn: 'root' })
export class NasaApiService {

  readonly solarFlares       = signal<SolarFlare[]>([]);
  readonly cmes              = signal<CME[]>([]);
  readonly geomagneticStorms = signal<GeomagneticStorm[]>([]);
  readonly seps              = signal<SolarEnergeticParticle[]>([]);
  readonly epicImages        = signal<EPICImage[]>([]);
  readonly isLoading         = signal<boolean>(false);
  readonly lastUpdated       = signal<Date | null>(null);
  readonly error             = signal<string | null>(null);
  readonly isUsingSeed       = signal<boolean>(false);
  readonly isUsingCache      = signal<boolean>(false);
  readonly cacheTimestamp    = signal<Date | null>(null);

  /**
   * Reflects which key is currently active so any component can
   * display key status without reading ApplicationSettings directly.
   */
  readonly activeKeyType = signal<'personal' | 'public'>(
    (ApplicationSettings.getString(STORAGE_KEY_API, '').length >= 40)
      ? 'personal' : 'public'
  );
  readonly activeKeyMasked = signal<string>(
    this._maskKey(ApplicationSettings.getString(STORAGE_KEY_API, ''))
  );

  /** Save a new personal key, update status signals, re-fetch immediately. */
  setApiKey(key: string): void {
    const clean = (key ?? '').trim();
    if (clean.length >= 40) {
      ApplicationSettings.setString(STORAGE_KEY_API, clean);
      this.activeKeyType.set('personal');
      this.activeKeyMasked.set(this._maskKey(clean));
    } else {
      try { ApplicationSettings.remove(STORAGE_KEY_API); } catch (_) {}
      this.activeKeyType.set('public');
      this.activeKeyMasked.set('');
    }
    // Re-fetch all data immediately so everything uses the new key
    this.fetchAll(30);
  }

  /** Remove the saved key and fall back to public rate-limited key. */
  clearApiKey(): void {
    this.setApiKey('');
  }

  private _maskKey(key: string): string {
    if (!key || key.length < 10) return '';
    return key.substring(0, 6) + '••••••••••••••••••••' + key.slice(-4);
  }

  readonly spaceSummary = computed<SpaceWeatherSummary>(() => {
    const flares   = this.solarFlares();
    const cmesData = this.cmes();
    const storms   = this.geomagneticStorms();
    const maxKp    = storms.reduce(
      (max, s) => Math.max(max, ...(s.allKpIndex?.map(k => k.kpIndex) ?? [0])), 0
    );
    const hasXFlare = flares.some(f => f.classType?.startsWith('X'));
    const hasMFlare = flares.some(f => f.classType?.startsWith('M'));
    let threatLevel: SpaceWeatherSummary['overallThreatLevel'] = 'CALM';
    if (maxKp >= 8 || hasXFlare)               threatLevel = 'EXTREME';
    else if (maxKp >= 6 || hasMFlare)           threatLevel = 'STORM';
    else if (maxKp >= 4 || cmesData.length > 2) threatLevel = 'ACTIVE';
    return {
      solarFlareCount:    flares.length,
      activeCMEs:         cmesData.length,
      geomagneticStorms:  storms.length,
      maxKpIndex:         maxKp,
      solarWindSpeed:     this.estimateSolarWind(cmesData),
      overallThreatLevel: threatLevel,
    };
  });

  readonly cosmicEvents = computed<CosmicEvent[]>(() => {
    const events: CosmicEvent[] = [];
    this.solarFlares().forEach(f => events.push({
      id: f.flrID, type: 'SOLAR_FLARE',
      title: `Solar Flare ${f.classType}`,
      startTime: new Date(f.beginTime),
      severity: this.flareSeverity(f.classType),
      severityScore: this.flareScore(f.classType),
      data: f, isBookmarked: this.storage.isBookmarked(f.flrID),
      classType: f.classType,
    }));
    this.cmes().forEach(c => {
      const speed = c.cmeAnalyses?.[0]?.speed ?? 0;
      const isEB  = c.cmeAnalyses?.some(a => a.enlilList?.some(e => e.isEarthGB)) ?? false;
      events.push({
        id: c.activityID, type: 'CME',
        title: 'Coronal Mass Ejection',
        startTime: new Date(c.startTime),
        severity: this.cmeSeverity(speed),
        severityScore: Math.min(100, speed / 30),
        data: c, isBookmarked: this.storage.isBookmarked(c.activityID),
        isEarthbound: isEB,
      });
    });
    this.geomagneticStorms().forEach(g => {
      const maxKp = Math.max(...(g.allKpIndex?.map(k => k.kpIndex) ?? [0]));
      events.push({
        id: g.gstID, type: 'GEOMAGNETIC_STORM',
        title: `Geomagnetic Storm Kp${maxKp}`,
        startTime: new Date(g.startTime),
        severity: this.kpSeverity(maxKp),
        severityScore: (maxKp / 9) * 100,
        data: g, isBookmarked: this.storage.isBookmarked(g.gstID),
        maxKpIndex: maxKp,
      });
    });
    return events.sort((a, b) => b.startTime.getTime() - a.startTime.getTime());
  });

  constructor(private storage: StorageService) {}

  async fetchAll(days = 30): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);
    this.isUsingSeed.set(false);
    this.isUsingCache.set(false);

    const end   = this.fmt(new Date());
    const start = this.fmt(new Date(Date.now() - days * 86400000));
    const key   = `api_key=${getApiKey()}`;

    // Fetch FLR, CME, GST only — SEP endpoint is unreliable (frequent 503s)
    const [flares, cmesData, storms] = await Promise.all([
      safeFetch<SolarFlare[]>(`${DONKI_BASE}/FLR?startDate=${start}&endDate=${end}&${key}`),
      safeFetch<CME[]>(`${DONKI_BASE}/CME?startDate=${start}&endDate=${end}&${key}`),
      safeFetch<GeomagneticStorm[]>(`${DONKI_BASE}/GST?startDate=${start}&endDate=${end}&${key}`),
    ]);

    const liveFlares = Array.isArray(flares);
    const liveCmes    = Array.isArray(cmesData);
    const liveStorms  = Array.isArray(storms);
    const allLive     = liveFlares && liveCmes && liveStorms;

    if (allLive) {
      // ── Best case: fresh live data from NASA — use it and refresh the cache ──
      this.solarFlares.set(flares!);
      this.cmes.set(cmesData!);
      this.geomagneticStorms.set(storms!);
      this.isUsingSeed.set(false);
      this.isUsingCache.set(false);
      this.error.set(null);
      this.storage.cacheRawData(flares!, cmesData!, storms!);
    } else {
      // ── API failed (partially or fully) — prefer the LAST SUCCESSFUL fetch
      // over hardcoded 2024 demo data. Only fall back to seed data if we've
      // never successfully fetched anything before (e.g. first launch with
      // no connectivity).
      const cached = this.storage.getRawCache();
      if (this.storage.hasRawCache()) {
        this.solarFlares.set(liveFlares ? flares! : cached.flares);
        this.cmes.set(liveCmes ? cmesData! : cached.cmes);
        this.geomagneticStorms.set(liveStorms ? storms! : cached.storms);
        this.isUsingSeed.set(false);
        this.isUsingCache.set(true);
        this.cacheTimestamp.set(cached.timestamp);
        this.error.set('NASA API unavailable — showing last synced data');
        // Still refresh whichever endpoints DID succeed, so cache stays current
        if (liveFlares || liveCmes || liveStorms) {
          this.storage.cacheRawData(
            liveFlares ? flares! : cached.flares,
            liveCmes ? cmesData! : cached.cmes,
            liveStorms ? storms! : cached.storms,
          );
        }
      } else {
        // Truly first launch, no cache, no network — last resort only
        this.solarFlares.set(liveFlares ? flares! : SEED_FLARES);
        this.cmes.set(liveCmes ? cmesData! : SEED_CMES);
        this.geomagneticStorms.set(liveStorms ? storms! : SEED_STORMS);
        this.isUsingSeed.set(true);
        this.isUsingCache.set(false);
        this.error.set('Using demo data — NASA API unavailable');
      }
    }

    this.lastUpdated.set(new Date());
    try { this.storage.cacheEvents(this.cosmicEvents()); } catch (_) {}
    this.isLoading.set(false);
  }

  async fetchSolarFlares(start: string, end: string): Promise<void> {
    const d = await safeFetch<SolarFlare[]>(
      `${DONKI_BASE}/FLR?startDate=${start}&endDate=${end}&api_key=${getApiKey()}`
    );
    this.solarFlares.set(Array.isArray(d) ? d : SEED_FLARES);
  }

  async fetchCMEs(start: string, end: string): Promise<void> {
    const d = await safeFetch<CME[]>(
      `${DONKI_BASE}/CME?startDate=${start}&endDate=${end}&api_key=${getApiKey()}`
    );
    this.cmes.set(Array.isArray(d) ? d : SEED_CMES);
  }

  async fetchGeomagneticStorms(start: string, end: string): Promise<void> {
    const d = await safeFetch<GeomagneticStorm[]>(
      `${DONKI_BASE}/GST?startDate=${start}&endDate=${end}&api_key=${getApiKey()}`
    );
    this.geomagneticStorms.set(Array.isArray(d) ? d : SEED_STORMS);
  }

  private fmt(d: Date): string { return d.toISOString().split('T')[0]; }

  private estimateSolarWind(cmes: CME[]): number {
    const sp = cmes.map(c => c.cmeAnalyses?.[0]?.speed ?? 0).filter(s => s > 0);
    return sp.length ? Math.round(sp.reduce((a, b) => a + b, 0) / sp.length) : 400;
  }

  private flareSeverity(ct: string): CosmicEvent['severity'] {
    const m: Record<string, CosmicEvent['severity']> = {
      X: 'EXTREME', M: 'SEVERE', C: 'STRONG', B: 'MODERATE', A: 'MINOR',
    };
    return m[ct?.[0]?.toUpperCase()] ?? 'MINOR';
  }

  private flareScore(ct: string): number {
    const b: Record<string, number> = { X: 80, M: 55, C: 30, B: 10, A: 2 };
    return Math.min(100, (b[ct?.[0]?.toUpperCase()] ?? 0) + (parseFloat(ct?.slice(1)) || 1) * 2);
  }

  private cmeSeverity(speed: number): CosmicEvent['severity'] {
    if (speed > 2000) return 'EXTREME';
    if (speed > 1500) return 'SEVERE';
    if (speed > 1000) return 'STRONG';
    if (speed > 500)  return 'MODERATE';
    return 'MINOR';
  }

  private kpSeverity(kp: number): CosmicEvent['severity'] {
    if (kp >= 8) return 'EXTREME';
    if (kp >= 7) return 'SEVERE';
    if (kp >= 6) return 'STRONG';
    if (kp >= 5) return 'MODERATE';
    return 'MINOR';
  }
}
