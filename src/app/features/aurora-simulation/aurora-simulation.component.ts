import {
  Component, OnInit, OnDestroy,
  ViewChild, ElementRef, signal, computed,
  ChangeDetectionStrategy, NgZone,
} from '@angular/core';
import { RouterExtensions } from '@nativescript/angular';
import { Subscription } from 'rxjs';
import { TabNavigationService } from '../../core/services/tab-navigation.service';
import { Page } from '@nativescript/core';
import { NasaApiService } from '../../core/services/nasa-api.service';
import { WebGLSceneService } from '../../core/services/webgl-scene.service';
import { GeomagneticStorm } from '../../core/models/nasa.models';

@Component({
  selector: 'ns-aurora-simulation',
  templateUrl: './aurora-simulation.component.html',
})
export class AuroraSimulationComponent implements OnInit, OnDestroy {
  private _webView: any = null;
  @ViewChild('auroraWebView', { static: false }) wvRef!: ElementRef;

  readonly storms    = this.nasa.geomagneticStorms;
  readonly isLoading = this.nasa.isLoading;
  readonly selected  = signal<GeomagneticStorm | null>(null);
  readonly photoMode = signal<boolean>(false);

  readonly kpScale = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  readonly maxKp = computed(() =>
    this.storms().reduce(
      (max, s) => Math.max(max, ...(s.allKpIndex?.map(k => k.kpIndex) ?? [0])), 0
    )
  );

  /** Current Kp — alias used by aurora template */
  readonly kpNow = computed(() => this.maxKp());

  /** Equatorward visibility latitude based on Kp */
  readonly visibilityLat = computed(() => {
    const kp = this.maxKp();
    if (kp >= 9) return 40;
    if (kp >= 8) return 45;
    if (kp >= 7) return 50;
    if (kp >= 6) return 55;
    if (kp >= 5) return 60;
    return 65;
  });

  readonly intensityLabel = computed(() => {
    const kp = this.maxKp();
    if (kp >= 8) return 'EXTREME';
    if (kp >= 6) return 'STRONG';
    if (kp >= 5) return 'MODERATE';
    if (kp >= 4) return 'MINOR';
    return 'QUIET';
  });

  readonly intensityColor = computed(() => {
    const kp = this.maxKp();
    if (kp >= 8) return '#ff2244';
    if (kp >= 6) return '#ff5500';
    if (kp >= 5) return '#ff9900';
    if (kp >= 4) return '#ffcc00';
    return '#00ffaa';
  });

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

  readonly auroraScaleLevels = [
    { kp: 9, label: 'Extreme (G5)', lat: 'Visible to ~40° latitude', color: '#ff2244' },
    { kp: 7, label: 'Strong (G3)',  lat: 'Visible to ~50° latitude', color: '#ff5500' },
    { kp: 5, label: 'Minor (G1)',   lat: 'Visible to ~60° latitude', color: '#ffcc00' },
    { kp: 3, label: 'Sub-storm',    lat: 'Visible to ~65° latitude', color: '#00ffaa' },
    { kp: 1, label: 'Quiet',        lat: 'Polar regions only',        color: '#4499ff' },
  ];

  /** Synthetic 8-hour hourly intensity curve derived from Kp */
  readonly auroraHourly = computed(() => {
    const kp = this.maxKp();
    const base = kp / 9;
    return [0.3, 0.4, 0.55, 0.75, 1.0, 0.9, 0.65, 0.4].map((mult, i) => ({
      hour: 20 + i,
      intensity: Math.min(1, base * mult * 1.2),
    }));
  });

  readonly viewingWindows = computed(() => {
    const kp = this.maxKp();
    const windows = [
      { time: '21:00 – 23:00', location: 'Norway / Iceland / Alaska', quality: kp >= 5 ? 'Excellent' : 'Good' },
      { time: '22:30 – 01:00', location: 'Sweden / Finland',           quality: kp >= 6 ? 'Excellent' : 'Good' },
      { time: '23:00 – 02:00', location: 'Scotland / N. Canada',       quality: kp >= 7 ? 'Good' : 'Fair'      },
    ];
    return windows;
  });

  readonly kpTimeline = computed(() => {
    const all: { time: Date; kp: number }[] = [];
    this.storms().forEach(s =>
      s.allKpIndex?.forEach(k => all.push({ time: new Date(k.observedTime), kp: k.kpIndex }))
    );
    return all
      .sort((a, b) => a.time.getTime() - b.time.getTime())
      .slice(-24);
  });

  private updateTimer: ReturnType<typeof setInterval> | null = null;
  private activeSub!: Subscription;
  private static readonly TAB_INDEX = 5;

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
      const isActive = idx === AuroraSimulationComponent.TAB_INDEX;
      this.scene.setActive(this._webView, isActive);
      if (isActive && !this.updateTimer) {
        this.zone.runOutsideAngular(() => {
          this.updateTimer = setInterval(() => this.pushData(), 8000);
        });
      } else if (!isActive && this.updateTimer) {
        clearInterval(this.updateTimer);
        this.updateTimer = null;
      }
    });
  }

  private pushData(): void {
    this.scene.pushData(this._webView, {
      kp:   this.maxKp(),
      zone: this.auroraZone(),
    });
  }

  onWebViewLoaded(args: any): void {
    this._webView = args.object;
    this.scene.loadScene(args.object, 'aurora.scene.html');
    setTimeout(() => this.pushData(), 800);
  }

  ngOnDestroy(): void {
    if (this.updateTimer) clearInterval(this.updateTimer);
    this.activeSub?.unsubscribe();
  }

  togglePhotoMode(): void { this.photoMode.set(!this.photoMode()); }

  select(s: GeomagneticStorm): void {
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
  kpBarH(kp: number): number { return Math.round((kp / 9) * 64); }
  kpScaleBarH(kp: number): number { return kp * 8; }
  gScale(kp: number): string {
    if (kp >= 9) return 'G5';
    if (kp >= 8) return 'G4';
    if (kp >= 7) return 'G3';
    if (kp >= 6) return 'G2';
    if (kp >= 5) return 'G1';
    return 'Sub';
  }
  evColor(ev: any): string {
    const m: Record<string, string> = {
      EXTREME: '#ff2244', SEVERE: '#ff5500', STRONG: '#ff9900',
      MODERATE: '#ffcc22', MINOR: '#00e676',
    };
    return m[ev.severity] ?? '#4488ff';
  }
  evIcon(t: string): string {
    const m: Record<string, string> = {
      SOLAR_FLARE: '☀', CME: '🌊', GEOMAGNETIC_STORM: '🌍', SEP: '⚡',
    };
    return m[t] ?? '◈';
  }
  typeColor(t: string): string {
    const m: Record<string, string> = {
      SOLAR_FLARE: '#ff8c42', CME: '#4488ff',
      GEOMAGNETIC_STORM: '#aa55ff', SEP: '#ff2244',
    };
    return m[t] ?? '#667799';
  }
  typeShort(t: string): string {
    const m: Record<string, string> = {
      SOLAR_FLARE: 'FLR', CME: 'CME', GEOMAGNETIC_STORM: 'GST', SEP: 'SEP',
    };
    return m[t] ?? t;
  }
  goBack(): void { this.tabNav.switchTo(0); }
}
