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
import { CME }                    from '../../core/models/nasa.models';

export interface ForecastBar {
  label: string;
  level: string;
  color: string;
  pct:   number;
}

@Component({
  selector: 'ns-cme',
  templateUrl: './cme.component.html',
})
export class CmeComponent implements OnInit, OnDestroy {
  private _webView: any = null;
  @ViewChild('cmeWebView', { static: false }) wvRef!: ElementRef;

  readonly cmes        = this.nasa.cmes;

  trackByActivityId(_index: number, c: { activityID: string }): string { return c.activityID; }
  readonly isLoading   = this.nasa.isLoading;
  readonly selected    = signal<CME | null>(null);
  readonly simSpeedSig = signal(1.0);
  private simSpeed     = 1.0;
  private updateTimer: ReturnType<typeof setInterval> | null = null;
  private activeSub!: Subscription;
  private static readonly TAB_INDEX = 2;

  readonly earthbound = computed(() =>
    this.cmes().filter(c => c.cmeAnalyses?.some(a => a.enlilList?.some(e => e.isEarthGB)))
  );

  readonly fastest = computed(() => {
    let best: CME | null = null, max = 0;
    this.cmes().forEach(c => {
      const s = c.cmeAnalyses?.[0]?.speed ?? 0;
      if (s > max) { max = s; best = c; }
    });
    return best;
  });

  // ── Forecast bars ─────────────────────────────────────────────
  readonly forecastBars: ForecastBar[] = [
    { label: 'Power Grid Risk',    level: 'HIGH',     color: '#ff8c42', pct: 75 },
    { label: 'GPS / Navigation',   level: 'MODERATE', color: '#ffcc00', pct: 55 },
    { label: 'Aviation (Polar)',   level: 'LOW',       color: '#00e676', pct: 25 },
    { label: 'Satellite Ops',      level: 'ELEVATED',  color: '#ff8c42', pct: 65 },
    { label: 'Forecast Confidence',level: '87%',       color: '#4499ff', pct: 87 },
  ];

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
    if (!this.cmes().length) {
      const end   = new Date().toISOString().split('T')[0];
      const start = new Date(Date.now() - 30 * 86_400_000).toISOString().split('T')[0];
      this.nasa.fetchCMEs(start, end);
    }
    this.activeSub = this.tabNav.activeIndex$.subscribe(idx => {
      const isActive = idx === CmeComponent.TAB_INDEX;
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
    this.scene.loadScene(args.object, 'cme-tracker.scene.html');
    setTimeout(() => this._pushData(), 800);
  }

  private _pushData(): void {
    this.scene.pushData(this._webView, {
      earthbound: this.earthbound().length,
      simSpeed:   this.simSpeed,
      cmes: this.cmes().slice(0, 6).map(c => ({
        speed: c.cmeAnalyses?.[0]?.speed ?? 600,
        isEB:  this.isEB(c),
      })),
    });
  }

  // ── Template helpers ─────────────────────────────────────────
  setSpeed(s: number): void  { this.simSpeed = s; this.simSpeedSig.set(s); this._pushData(); }
  select(c: CME): void       { this.selected.set(this.selected()?.activityID === c.activityID ? null : c); }
  getSpeed(c: CME): number   { return c.cmeAnalyses?.[0]?.speed ?? 0; }
  isEB(c: CME): boolean      { return c.cmeAnalyses?.some(a => a.enlilList?.some(e => e.isEarthGB)) ?? false; }

  impactTime(c: CME): string {
    const t = c.cmeAnalyses
      ?.flatMap(a => a.enlilList ?? [])
      .find(e => e.estimatedShockArrivalTime)?.estimatedShockArrivalTime;
    if (!t) return 'None predicted';
    const d = new Date(t);
    const mo = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const h = d.getHours(), m = d.getMinutes();
    return `${d.getDate()} ${mo[d.getMonth()]}, ${h < 10 ? '0'+h : h}:${m < 10 ? '0'+m : m}`;
  }

  speedColor(s: number): string {
    if (s > 2000) return '#ff2244';
    if (s > 1500) return '#ff5500';
    if (s > 1000) return '#ff9900';
    if (s >  500) return '#ffcc00';
    return '#00ffaa';
  }

  goBack(): void { this.tabNav.switchTo(0); }
}
