import {
  Component, OnInit, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RouterExtensions } from '@nativescript/angular';
import { Page, Utils } from '@nativescript/core';
import { NasaApiService } from '../../../core/services/nasa-api.service';
import { StorageService } from '../../../core/services/storage.service';
 
import {
  CosmicEvent, SolarFlare, CME, GeomagneticStorm,
} from '../../../core/models/nasa.models';

 



const FLARE_CLASS_COLOR: Record<string, string> = {
  X: '#ff2244', M: '#ff6600', C: '#ffaa00', B: '#ffee00', A: '#aaffaa',
};
const KP_COLOR_DETAIL: Record<number, string> = {
  9: '#ff2244', 8: '#ff2244', 7: '#ff5500', 6: '#ff5500',
  5: '#ff9900', 4: '#ff9900', 3: '#ffcc00', 2: '#ffcc00', 1: '#00ffaa', 0: '#00ffaa',
};

@Component({
  selector: 'cf-event-detail',
  templateUrl: './event-detail.component.html',
  })
export class EventDetailComponent implements OnInit {
  readonly event      = signal<CosmicEvent | null>(null);
  readonly bookmarked = computed(() =>
    this.event() ? this.storage.isBookmarked(this.event()!.id) : false
  );

  readonly flare = computed(() =>
    this.event()?.type === 'SOLAR_FLARE' ? (this.event()!.data as SolarFlare) : null
  );
  readonly cme = computed(() =>
    this.event()?.type === 'CME' ? (this.event()!.data as CME) : null
  );
  readonly storm = computed(() =>
    this.event()?.type === 'GEOMAGNETIC_STORM' ? (this.event()!.data as GeomagneticStorm) : null
  );

  readonly sevColor = computed(() => {
    const m: Record<string, string> = {
      EXTREME: '#ff2244', SEVERE: '#ff5500', STRONG: '#ff9900',
      MODERATE: '#ffcc00', MINOR: '#00ffaa',
    };
    return m[this.event()?.severity ?? 'MINOR'] ?? '#00ffaa';
  });

  readonly typeLabel = computed(() => {
    const m: Record<string, string> = {
      SOLAR_FLARE:       'SOLAR FLARE EVENT',
      CME:               'CORONAL MASS EJECTION',
      GEOMAGNETIC_STORM: 'GEOMAGNETIC STORM',
      SEP:               'SOLAR ENERGETIC PARTICLE',
    };
    return m[this.event()?.type ?? ''] ?? 'COSMIC EVENT';
  });

  readonly stars = computed(() => {
    const s      = this.event()?.severityScore ?? 0;
    const filled = Math.round((s / 100) * 5);
    return '★'.repeat(filled) + '☆'.repeat(5 - filled);
  });

  readonly analysisItems = computed(() => {
    const ev = this.event();
    if (!ev) return [];
    const items: { label: string; value: string; color: string }[] = [];

    if (ev.type === 'SOLAR_FLARE') {
      const f = ev.data as SolarFlare;
      items.push({ label: 'CLASS',    value: f.classType || '—',                    color: this.sevColor() });
      items.push({ label: 'REGION',   value: 'AR' + (f.activeRegionNum || '???'),   color: '#c8d4f0'      });
      items.push({ label: 'LOCATION', value: f.sourceLocation || '—',               color: '#556688'      });
      items.push({ label: 'DURATION', value: this.duration(f.beginTime, f.endTime), color: '#556688'      });
    } else if (ev.type === 'CME') {
      const c    = ev.data as CME;
      const spd  = c.cmeAnalyses?.[0]?.speed ?? 0;
      const ang  = c.cmeAnalyses?.[0]?.halfAngle ?? 0;
      const isEB = c.cmeAnalyses?.some(a => a.enlilList?.some(e => e.isEarthGB));
      const impact = c.cmeAnalyses
        ?.flatMap(a => a.enlilList ?? [])
        .find(e => e.estimatedShockArrivalTime)?.estimatedShockArrivalTime;
      items.push({ label: 'SPEED',      value: spd + ' km/s', color: this.sevColor() });
      items.push({ label: 'HALF ANGLE', value: ang + '°',     color: '#c8d4f0'       });
      items.push({ label: 'EARTHBOUND', value: isEB ? 'YES ⚠' : 'NO',
        color: isEB ? '#ff2244' : '#00ffaa' });
      items.push({ label: 'EST. IMPACT', value: impact
        ? new Date(impact).toLocaleString('en-US', {
            month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
          })
        : 'None predicted', color: '#556688' });
    } else if (ev.type === 'GEOMAGNETIC_STORM') {
      const g     = ev.data as GeomagneticStorm;
      const maxKp = Math.max(...(g.allKpIndex?.map(k => k.kpIndex) ?? [0]));
      items.push({ label: 'MAX Kp',   value: maxKp.toString(),                       color: this.sevColor() });
      items.push({ label: 'READINGS', value: (g.allKpIndex?.length ?? 0).toString(), color: '#c8d4f0'       });
      items.push({ label: 'G-SCALE',  value: maxKp >= 8 ? 'G4–G5'
        : maxKp >= 6 ? 'G2–G3' : maxKp >= 5 ? 'G1' : 'Sub-Kp5',                     color: '#556688'       });
    }
    return items;
  });

  constructor(
    private nasa: NasaApiService,
    private storage: StorageService,
    private route: ActivatedRoute,
    private router: RouterExtensions,
    private page: Page,
  ) {}

  ngOnInit(): void {
    this.page.actionBarHidden = true;
    // Use route param :id (not queryParams)
    this.route.params.subscribe(params => {
      const id = params['id'];
      if (id) {
        this.event.set(this.nasa.cosmicEvents().find(e => e.id === id) ?? null);
      }
    });
  }

  toggleBookmark(): void {
    if (this.event()) this.storage.toggleBookmark(this.event()!);
  }

  openLink(): void {
    const link = (this.event()?.data as any)?.link;
    if (link) Utils.openUrl(link);
  }

  duration(b: string, e: string): string {
    if (!b || !e) return '—';
    const m = Math.floor((new Date(e).getTime() - new Date(b).getTime()) / 60000);
    return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
  }
  kpColor(kp: number): string {
    if (kp >= 8) return '#ff2244';
    if (kp >= 6) return '#ff5500';
    if (kp >= 5) return '#ff9900';
    if (kp >= 4) return '#ffcc00';
    return '#00ffaa';
  }
  classColor(ct: string): string {
    return FLARE_CLASS_COLOR[ct?.[0]?.toUpperCase()] ?? '#fff';
  }
  goBack(): void { this.router.back(); }
}
