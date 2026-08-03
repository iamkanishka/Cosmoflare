import { RouterExtensions } from "@nativescript/angular";
import { ActivatedRoute } from '@angular/router';
import {
  Component, OnInit, OnDestroy,
  ViewChild, ElementRef, signal, computed,
  NgZone,
} from "@angular/core";
import { Page } from "@nativescript/core";
import { Subscription } from 'rxjs';
import { NasaApiService } from "../../core/services/nasa-api.service";
import { WebGLSceneService } from "../../core/services/webgl-scene.service";
import { TabNavigationService } from "../../core/services/tab-navigation.service";
import { NotificationService } from "../../core/services/notification.service";
import { CosmicEvent } from "../../core/models/nasa.models";

// Tab index constants — keep in sync with tabs.component.html order
const TAB = {
  HOME:         0,
  SOLAR_FLARES: 1,
  CME:          2,
  GEOMAG:       3,
  SOLAR_SYSTEM: 4,
  AURORA:       5,
  TIMELINE:     6,
  SETTINGS:     7,
} as const;

// Pre-declared lookup maps — avoids inline object+assertion parse error in NS runtime
const SEVERITY_COLOR: Record<string, string> = {
  EXTREME:  '#ff2244',
  SEVERE:   '#ff5500',
  STRONG:   '#ff9900',
  MODERATE: '#ffcc00',
  MINOR:    '#00ffaa',
};

const SEVERITY_ICON: Record<string, string> = {
  EXTREME:  '✦',
  SEVERE:   '◆',
  STRONG:   '◈',
  MODERATE: '◇',
  MINOR:    '○',
};

const TYPE_SHORT: Record<string, string> = {
  SOLAR_FLARE:       'FLR',
  CME:               'CME',
  GEOMAGNETIC_STORM: 'GST',
  SEP:               'SEP',
};

const TYPE_COLOR: Record<string, string> = {
  SOLAR_FLARE:       '#ff8c42',
  CME:               '#4499ff',
  GEOMAGNETIC_STORM: '#00ffaa',
  SEP:               '#aa55ff',
};

const THREAT_MAP: Record<string, { color: string; label: string; heading: string; gScale: string; dimColor: string }> = {
  CALM:    { color: '#00ffaa', label: 'Quiet conditions',   heading: 'Quiet',   gScale: 'G0',   dimColor: '#00ffaa88' },
  ACTIVE:  { color: '#ffaa00', label: 'Elevated activity',  heading: 'Active',  gScale: 'G1',   dimColor: '#ffaa0088' },
  STORM:   { color: '#ff5500', label: 'Solar storm',        heading: 'Storm',   gScale: 'G2-3', dimColor: '#ff550088' },
  EXTREME: { color: '#ff2244', label: 'Extreme event',      heading: 'Extreme', gScale: 'G4-5', dimColor: '#ff224488' },
};

@Component({
  selector: 'ns-home',
  templateUrl: './home.component.html',
  // FIX: Remove OnPush — signal(new Date()) triggers value1.equals error in NS
  // because Angular's signal equality check calls .equals() on Date objects,
  // which doesn't exist in the NS runtime's polyfilled Date implementation.
  // Default detection is safe here; the clock only updates every 1s via zone.run().
})
export class HomeComponent implements OnInit, OnDestroy {
  private _webView: any = null;
  @ViewChild('sunWebView', { static: false }) sunWebViewRef!: ElementRef;

  readonly isLoading    = this.nasa.isLoading;
  readonly summary      = this.nasa.spaceSummary;
  readonly isUsingSeed  = this.nasa.isUsingSeed;
  readonly recentEvents = computed(() => this.nasa.cosmicEvents().slice(0, 6));

  trackByEventId(_index: number, ev: CosmicEvent): string { return ev.id; }

  // FIX: signal(new Date()) with no custom equal fn causes value1.equals crash.
  // Store as a time string instead — string equality works fine in NS runtime.
  readonly currentTimeStr = signal('');
  readonly currentDateStr = signal('');

  readonly threatConfig = computed(() => {
    const t = this.summary().overallThreatLevel;
    return THREAT_MAP[t] ?? THREAT_MAP['CALM'];
  });

  private clockTimer: ReturnType<typeof setInterval> | null = null;
  private updateTimer: ReturnType<typeof setInterval> | null = null;
  private activeSub!: Subscription;
  private static readonly TAB_INDEX = 0;

  constructor(
    public nasa: NasaApiService,
    private scene: WebGLSceneService,
    private router: RouterExtensions,
    private zone: NgZone,
    private page: Page,
    private tabNav: TabNavigationService,
    private activeRoute: ActivatedRoute,
    private notif: NotificationService,
  ) {}

  ngOnInit(): void {
    this.page.actionBarHidden = true;
    this.nasa.fetchAll(30);
    this.updateClockStrings();

    // Fire notifications for extreme events after data settles
    setTimeout(() => this.notif.notifyForEvents(this.nasa.cosmicEvents()), 4000);

    // Both timers gated on tab activity. The clock timer especially —
    // zone.run() triggers a GLOBAL Angular change-detection pass, not one
    // scoped to this component, so letting it tick every second while the
    // user is on a totally different tab was the actual remaining cause
    // of the lag (the WebGL timer gating alone wasn't enough).
    this.activeSub = this.tabNav.activeIndex$.subscribe(idx => {
      const isActive = idx === HomeComponent.TAB_INDEX;

      // Pause/resume the WebGL render loop — the dominant fix for lag,
      // since the scene was rendering at full framerate in every
      // background tab regardless of the JS timers above.
      this.scene.setActive(this._webView, isActive);

      if (isActive) {
        if (!this.clockTimer) {
          this.updateClockStrings();
          this.zone.runOutsideAngular(() => {
            this.clockTimer = setInterval(() => {
              this.zone.run(() => this.updateClockStrings());
            }, 1000);
          });
        }
        if (!this.updateTimer) {
          this.zone.runOutsideAngular(() => {
            this.updateTimer = setInterval(() => this.pushData(), 5000);
          });
        }
      } else {
        if (this.clockTimer) { clearInterval(this.clockTimer); this.clockTimer = null; }
        if (this.updateTimer) { clearInterval(this.updateTimer); this.updateTimer = null; }
      }
    });
  }


  private updateClockStrings(): void {
    const d = new Date();
    const p = (n: number) => n < 10 ? '0' + n : '' + n;
    this.currentTimeStr.set(
      `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
    );
    const mo = ['Jan','Feb','Mar','Apr','May','Jun',
                 'Jul','Aug','Sep','Oct','Nov','Dec'];
    this.currentDateStr.set(
      `${d.getDate()} ${mo[d.getMonth()]} ${d.getFullYear()}`
    );
  }

  private pushData(): void {
    this.scene.pushData(this._webView, {
      flares: this.summary().solarFlareCount,
      label:  this.threatConfig().label,
      color:  this.threatConfig().color,
    });
  }


  onWebViewLoaded(args: any): void {
    // NS WebView (loaded) event fires when the native surface is attached to a Window.
    // This is the ONLY reliable point to call loadDataWithBaseURL — no polling needed.
    this._webView = args.object;
    this.scene.loadScene(args.object, 'sun.scene.html');
    setTimeout(() => this.pushData(), 800);
  }

  ngOnDestroy(): void {
    if (this.clockTimer) clearInterval(this.clockTimer);
    if (this.updateTimer) clearInterval(this.updateTimer);
    this.activeSub?.unsubscribe();
  }

  // ── TAB NAVIGATION ──────────────────────────────────────────────────────
  // User's outlet-based routing — navigates named outlets directly
  navMonitor(path: string): void {
    const outletMap: Record<string, string> = {
      home:             'homeTab',
      solarflares:      'solarflaresTab',
      cme:              'cmeTab',
      geomag:           'geomagTab',
      solarsystem:      'solarsystemTab',
      aurorasimulation: 'aurorasimulationTab',
      eventtimeline:    'eventtimelineTab',
      settings:         'settingsTab',
    };

    const outlet = outletMap[path];
    if (!outlet) {
      console.error(`[Home] No outlet for path: ${path}`);
      return;
    }

    this.router.navigate(
      [{ outlets: { [outlet]: [path, 'default'] } }],
      { relativeTo: this.activeRoute.root.firstChild?.firstChild }
    );
  }

  goDetail(_ev: CosmicEvent): void {
    this.navMonitor('eventtimeline');
  }

  refresh(): void { this.nasa.fetchAll(30); }

  // ── FORMATTERS — all use pre-declared maps, no inline assertion ─────────
  severityColor(s: string): string {
    return SEVERITY_COLOR[s] || '#7888bb';
  }

  severityIcon(s: string): string {
    return SEVERITY_ICON[s] || '·';
  }

  typeShort(t: string): string {
    return TYPE_SHORT[t] || t;
  }

  typeColor(t: string): string {
    return TYPE_COLOR[t] || '#7888bb';
  }
}
