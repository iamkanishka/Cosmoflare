import {
  Component, OnInit, OnDestroy,
  ViewChild, ElementRef, signal, computed,
  NgZone, ChangeDetectionStrategy,
} from '@angular/core';
import { RouterExtensions } from '@nativescript/angular';
import { Subscription } from 'rxjs';
import { TabNavigationService } from '../../core/services/tab-navigation.service';
import { Page } from '@nativescript/core';
import { NasaApiService } from '../../core/services/nasa-api.service';
import { WebGLSceneService } from '../../core/services/webgl-scene.service';
import { SolarFlare } from '../../core/models/nasa.models';

const FLARE_CLASS_COLOR: Record<string, string> = {
  X: '#ff2244', M: '#ff6600', C: '#ffaa00', B: '#ffee00', A: '#aaffaa',
};

/**
 * A SolarFlare plus its derived display values, computed once when the
 * underlying data changes rather than re-evaluated from the template.
 *
 * Why this exists: the list rows below are driven by a 50ms playback
 * timer (see ngOnInit) — the heaviest-ticking timer in the app. Before
 * this change, `score(f.classType)` / `classColor(f.classType)` /
 * `duration(f.beginTime, f.endTime)` were called directly from template
 * bindings, so every one of those calls re-ran for every visible row on
 * every 50ms tick (~20x/sec) even though a flare's class and times never
 * change after fetch. Precomputing them here turns that into a single
 * pass per fetch, independent of playback framerate.
 */
interface DecoratedFlare extends SolarFlare {
  readonly score: number;
  readonly color: string;
  readonly durationStr: string;
}

@Component({
  selector: 'cf-solar-flare',
  templateUrl: './solar-flare.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SolarFlaresComponent implements OnInit, OnDestroy {
  private _webView: any = null;
  @ViewChild('flareWebView', { static: false }) wvRef!: ElementRef;

  readonly flares       = this.nasa.solarFlares;
  readonly isLoading    = this.nasa.isLoading;
  readonly selected     = signal<SolarFlare | null>(null);
  readonly playProgress = signal(0);
  protected isPlaying   = true;

  readonly sorted = computed(() =>
    [...this.flares()].sort((a, b) =>
      new Date(b.beginTime).getTime() - new Date(a.beginTime).getTime()
    )
  );

  /** sorted flares decorated with precomputed score/color/duration (see DecoratedFlare) */
  private readonly decorated = computed<DecoratedFlare[]>(() =>
    this.sorted().map(f => ({
      ...f,
      score: this.score(f.classType),
      color: this.classColor(f.classType),
      durationStr: this.duration(f.beginTime, f.endTime),
    }))
  );

  /** Intensity-bar strip: top 24, memoized — was `sorted().slice(0,24)` inline in the template */
  readonly barFlares = computed(() => this.decorated().slice(0, 24));
  /** Flare list: top 15, memoized — was `sorted().slice(0,15)` inline in the template */
  readonly listFlares = computed(() => this.decorated().slice(0, 15));

  trackByFlareId(_index: number, f: SolarFlare): string { return f.flrID; }

  readonly byClass = computed(() => ({
    X: this.flares().filter(f => f.classType?.startsWith('X')).length,
    M: this.flares().filter(f => f.classType?.startsWith('M')).length,
    C: this.flares().filter(f => f.classType?.startsWith('C')).length,
    B: this.flares().filter(f => !['X','M','C'].some(c => f.classType?.startsWith(c))).length,
  }));

  private playTimer: ReturnType<typeof setInterval> | null = null;
  private playT = 0;
  private activeSub!: Subscription;
  private static readonly TAB_INDEX = 1;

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
    if (!this.flares().length) {
      const end   = new Date().toISOString().split('T')[0];
      const start = new Date(Date.now() - 30 * 86_400_000).toISOString().split('T')[0];
      this.nasa.fetchSolarFlares(start, end);
    }

    // This 50ms playback tick is the heaviest timer in the app — it MUST
    // only run while this tab is visible, or it alone can stall the UI
    // thread when other tabs are also ticking in the background.
    this.activeSub = this.tabNav.activeIndex$.subscribe(idx => {
      const isActive = idx === SolarFlaresComponent.TAB_INDEX;
      this.scene.setActive(this._webView, isActive);
      if (isActive && !this.playTimer) {
        this.zone.runOutsideAngular(() => {
          this.playTimer = setInterval(() => {
            if (!this.isPlaying) return;
            this.playT = (this.playT + 0.004) % 1;
            this.zone.run(() => this.playProgress.set(this.playT));
          }, 50);
        });
      } else if (!isActive && this.playTimer) {
        clearInterval(this.playTimer);
        this.playTimer = null;
      }
    });
  }

  private pushData(): void {
    this.scene.pushData(this._webView, {
      count:  this.flares().length,
      flares: this.sorted().slice(0, 8).map(f => ({ score: this.score(f.classType) })),
    });
  }

  onWebViewLoaded(args: any): void {
    this._webView = args.object;
    this.scene.loadScene(args.object, 'solar-flare.scene.html');
    setTimeout(() => this.pushData(), 800);
  }

  ngOnDestroy(): void {
    if (this.playTimer) clearInterval(this.playTimer);
    this.activeSub?.unsubscribe();
  }

  togglePlay(): void    { this.isPlaying = !this.isPlaying; }
  resetPlayback(): void { this.playT = 0; this.playProgress.set(0); }
  clearSelected(): void { this.selected.set(null); }

  select(f: SolarFlare): void {
    this.selected.set(this.selected()?.flrID === f.flrID ? null : f);
  }

  score(ct: string): number {
    if (!ct) return 0;
    const base: Record<string, number> = { X: 80, M: 55, C: 30, B: 10, A: 2 };
    return Math.min(100, (base[ct[0]?.toUpperCase()] ?? 0) + (parseFloat(ct.slice(1)) || 1) * 2);
  }

  classColor(ct: string): string {
    const key = ct?.[0]?.toUpperCase() || '';
    return FLARE_CLASS_COLOR[key] || '#7788aa';
  }

  duration(b: string, e: string): string {
    if (!b || !e) return '—';
    const m = Math.floor((new Date(e).getTime() - new Date(b).getTime()) / 60000);
    return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
  }

  goBack(): void { this.tabNav.switchTo(0); }
}
