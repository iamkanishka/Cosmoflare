import {
  Component, OnInit, OnDestroy,
  ViewChild, ElementRef, signal, computed,
  NgZone,
} from '@angular/core';
import { RouterExtensions }       from '@nativescript/angular';
import { Subscription }           from 'rxjs';
import { TabNavigationService }   from '../../core/services/tab-navigation.service';
import { Page }                   from '@nativescript/core';
import { NasaApiService }         from '../../core/services/nasa-api.service';
import { WebGLSceneService }      from '../../core/services/webgl-scene.service';
import { GeomagneticStorm }       from '../../core/models/nasa.models';

export interface GScaleTier {
  scale: string;
  label: string;
  minKp: number;
  maxKp: number;
  color: string;
  effects: string;
}

export interface ForecastBar {
  label: string;
  level: string;
  color: string;
  pct: number;
}

@Component({
  selector: 'ns-geomag',
  templateUrl: './geomag.component.html',
})
export class GeomagComponent implements OnInit, OnDestroy {
  private _webView: any = null;
  @ViewChild('geomagWebView', { static: false }) wvRef!: ElementRef;

  readonly storms    = this.nasa.geomagneticStorms;

  trackByStormId(_index: number, s: { gstID: string }): string { return s.gstID; }
  readonly isLoading = this.nasa.isLoading;
  readonly selected  = signal<GeomagneticStorm | null>(null);

  readonly kpScale = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  readonly maxKp = computed(() =>
    this.storms().reduce(
      (max, s) => Math.max(max, ...(s.allKpIndex?.map(k => k.kpIndex) ?? [0])), 0
    )
  );

  readonly severityInfo = computed(() => {
    const kp = this.maxKp();
    if (kp >= 8) return { label: 'G4–G5 SEVERE / EXTREME', color: '#ff2244' };
    if (kp >= 6) return { label: 'G2–G3 MODERATE / STRONG', color: '#ff6600' };
    if (kp >= 4) return { label: 'G1 MINOR STORM',          color: '#ffcc00' };
    return              { label: 'QUIET CONDITIONS',         color: '#00ffaa' };
  });

  readonly auroraZone = computed(() => {
    const kp = this.maxKp();
    if (kp >= 8) return 'Aurora visible to ~45°N';
    if (kp >= 6) return 'Aurora visible to ~50°N';
    if (kp >= 4) return 'Aurora visible to ~55°N';
    return 'Polar regions only';
  });

  // ── G-Scale legend tiers ───────────────────────────────────────
  readonly gScaleTiers: GScaleTier[] = [
    { scale: 'G5', label: 'Extreme',  minKp: 9, maxKp: 9, color: '#ff2244', effects: 'Widespread power & radio outages' },
    { scale: 'G4', label: 'Severe',   minKp: 8, maxKp: 9, color: '#ff4400', effects: 'Power grid fluctuations, GPS errors' },
    { scale: 'G3', label: 'Strong',   minKp: 7, maxKp: 8, color: '#ff6600', effects: 'Voltage corrections, polar reroutes' },
    { scale: 'G2', label: 'Moderate', minKp: 6, maxKp: 7, color: '#ff9900', effects: 'Transformer damage at high latitudes' },
    { scale: 'G1', label: 'Minor',    minKp: 5, maxKp: 6, color: '#ffcc00', effects: 'Minor grid fluctuations, aurora to 60°' },
  ];

  // ── Forecast bars (driven by maxKp) ───────────────────────────
  readonly forecastBars = computed((): ForecastBar[] => {
    const kp = this.maxKp();
    return [
      { label: 'Power Grid Risk',    level: kp > 7 ? 'HIGH'     : kp > 5 ? 'ELEVATED' : 'LOW',     color: kp > 7 ? '#ff8c42' : kp > 5 ? '#ff8c42' : '#00e676', pct: kp > 7 ? 82 : kp > 5 ? 55 : 18 },
      { label: 'GPS / Navigation',   level: kp > 6 ? 'MODERATE' : kp > 4 ? 'MINOR'    : 'NORMAL',  color: kp > 6 ? '#ffcc00' : kp > 4 ? '#ffcc00' : '#00e676', pct: kp > 6 ? 60 : kp > 4 ? 30 : 8  },
      { label: 'Aviation (Polar)',   level: kp > 7 ? 'ELEVATED' : 'LOW',                            color: kp > 7 ? '#ff8c42' : '#00e676',                        pct: kp > 7 ? 45 : 12 },
      { label: 'Satellite Ops',      level: kp > 6 ? 'ELEVATED' : 'NORMAL',                         color: kp > 6 ? '#ff8c42' : '#00e676',                        pct: kp > 6 ? 65 : 15 },
      { label: 'Forecast Confidence',level: '87%',                                                   color: '#4499ff',                                              pct: 87 },
    ];
  });

  private updateTimer: ReturnType<typeof setInterval> | null = null;
  private activeSub!: Subscription;
  private static readonly TAB_INDEX = 3;

  constructor(
    private nasa: NasaApiService,
    private scene: WebGLSceneService,
    private router: RouterExtensions,
    private tabNav: TabNavigationService,
    private zone: NgZone,
    private page: Page,
  ) {}

  ngOnInit(): void {
    this.page.actionBarHidden = true;
    if (!this.storms().length) {
      const end   = new Date().toISOString().split('T')[0];
      const start = new Date(Date.now() - 60 * 86_400_000).toISOString().split('T')[0];
      this.nasa.fetchGeomagneticStorms(start, end);
    }
    this.activeSub = this.tabNav.activeIndex$.subscribe(idx => {
      const isActive = idx === GeomagComponent.TAB_INDEX;
      this.scene.setActive(this._webView, isActive);
      if (isActive && !this.updateTimer) {
        this.zone.runOutsideAngular(() => {
          this.updateTimer = setInterval(() => this._pushData(), 8000);
        });
      } else if (!isActive && this.updateTimer) {
        clearInterval(this.updateTimer);
        this.updateTimer = null;
      }
    });
  }

  ngOnDestroy(): void {
    if (this.updateTimer) clearInterval(this.updateTimer);
    this.activeSub?.unsubscribe();
  }

  onWebViewLoaded(args: any): void {
    this._webView = args.object;
    this.scene.loadScene(args.object, 'geomagnetic.scene.html');
    setTimeout(() => this._pushData(), 800);
  }

  private _pushData(): void {
    this.scene.pushData(this._webView, {
      kp:   this.maxKp(),
      zone: this.auroraZone(),
    });
  }

  // ── Template helpers ──────────────────────────────────────────
  selectStorm(s: GeomagneticStorm): void {
    this.selected.set(this.selected()?.gstID === s.gstID ? null : s);
  }

  maxKpOfStorm(s: GeomagneticStorm): number {
    return Math.max(...(s.allKpIndex?.map(k => k.kpIndex) ?? [0]));
  }

  kpColor(kp: number): string {
    if (kp >= 8) return '#ff2244';
    if (kp >= 6) return '#ff5500';
    if (kp >= 5) return '#ff9900';
    if (kp >= 4) return '#ffcc00';
    return '#00ffaa';
  }

  gScale(kp: number): string {
    if (kp >= 9) return 'G5';
    if (kp >= 8) return 'G4';
    if (kp >= 7) return 'G3';
    if (kp >= 6) return 'G2';
    if (kp >= 5) return 'G1';
    return 'Sub';
  }

  goBack(): void { this.tabNav.switchTo(0); }
}
