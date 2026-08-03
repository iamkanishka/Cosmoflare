import {
  Component, OnInit, OnDestroy,
  ViewChild, ElementRef, signal, computed,
  NgZone,
} from '@angular/core';
import { RouterExtensions } from '@nativescript/angular';
import { Subscription } from 'rxjs';
import { TabNavigationService } from '../../core/services/tab-navigation.service';
import { Page } from '@nativescript/core';
import { NasaApiService } from '../../core/services/nasa-api.service';
import { WebGLSceneService } from '../../core/services/webgl-scene.service';

export interface PlanetData {
  name: string;
  emoji: string;
  color: string;
  type: string;
  category: string;
  distance: string;
  period: string;
  diameter: string;
  moons: string;
  solarWindNote: string;
  orbitProgress: number;
}

@Component({
  selector: 'cf-solar-system',
  templateUrl: './solar-system.component.html',
})
export class SolarSystemComponent implements OnInit, OnDestroy {
  private _webView: any = null;
  @ViewChild('solarWebView', { static: false }) wvRef!: ElementRef;

  // ── existing signals ────────────────────────────────────────────
  readonly isAuto        = signal(true);
  readonly zoom          = signal(1.0);
  readonly focusedPlanet = signal<string | null>(null);
  readonly summary       = this.nasa.spaceSummary;

  // ── new signals ─────────────────────────────────────────────────
  readonly isFullscreen  = signal(false);
  readonly simSpeed      = signal(1);
  readonly selectedPlanet = signal<string | null>(null);

  readonly timeSpeedLabel = computed(() => {
    const s = this.simSpeed();
    if (s >= 10000) return '10 000× speed';
    if (s >= 1000)  return '1 000× speed';
    if (s >= 100)   return '100× speed';
    if (s >= 10)    return '10× speed';
    return '1× speed';
  });

  readonly selectedPlanetData = computed<PlanetData | null>(() => {
    const name = this.selectedPlanet();
    return this.planets.find(p => p.name === name) ?? null;
  });

  // ── static planet catalogue ─────────────────────────────────────
  readonly planets: PlanetData[] = [
    {
      name: 'Mercury', emoji: '☿', color: '#b5b5b5',
      type: 'Terrestrial planet', category: 'ROCKY',
      distance: '0.39 AU', period: '88 days',
      diameter: '4,879 km', moons: '0',
      solarWindNote: 'No magnetosphere. Solar wind strips surface directly, creating a tenuous exosphere.',
      orbitProgress: 0.72,
    },
    {
      name: 'Venus', emoji: '♀', color: '#e8cda0',
      type: 'Terrestrial planet', category: 'ROCKY',
      distance: '0.72 AU', period: '225 days',
      diameter: '12,104 km', moons: '0',
      solarWindNote: 'Thick atmosphere deflects solar wind. Ionosphere acts as a weak magnetic barrier.',
      orbitProgress: 0.45,
    },
    {
      name: 'Earth', emoji: '🌍', color: '#4499ff',
      type: 'Terrestrial planet', category: 'ROCKY',
      distance: '1.00 AU', period: '365 days',
      diameter: '12,742 km', moons: '1',
      solarWindNote: 'Strong magnetosphere shields surface. CME impacts compress the field and drive geomagnetic storms.',
      orbitProgress: 0.31,
    },
    {
      name: 'Mars', emoji: '♂', color: '#cc4422',
      type: 'Terrestrial planet', category: 'ROCKY',
      distance: '1.52 AU', period: '687 days',
      diameter: '6,779 km', moons: '2',
      solarWindNote: 'Weak global field. Solar wind gradually strips the thin atmosphere over millennia.',
      orbitProgress: 0.58,
    },
    {
      name: 'Jupiter', emoji: '♃', color: '#c88b3a',
      type: 'Gas giant', category: 'GAS',
      distance: '5.20 AU', period: '11.9 yrs',
      diameter: '139,820 km', moons: '95',
      solarWindNote: 'Massive magnetosphere extends 600–2,000 Jupiter radii. Solar wind compresses the dayside boundary.',
      orbitProgress: 0.14,
    },
    {
      name: 'Saturn', emoji: '♄', color: '#e4d191',
      type: 'Gas giant', category: 'GAS',
      distance: '9.58 AU', period: '29.5 yrs',
      diameter: '116,460 km', moons: '146',
      solarWindNote: 'Large magnetosphere shaped by fast rotation and Enceladus water-ice plumes.',
      orbitProgress: 0.06,
    },
    {
      name: 'Uranus', emoji: '⛢', color: '#7de8e8',
      type: 'Ice giant', category: 'ICE',
      distance: '19.2 AU', period: '84 yrs',
      diameter: '50,724 km', moons: '28',
      solarWindNote: 'Oddly tilted magnetic axis causes highly asymmetric solar wind interactions.',
      orbitProgress: 0.03,
    },
    {
      name: 'Neptune', emoji: '♆', color: '#4455ff',
      type: 'Ice giant', category: 'ICE',
      distance: '30.1 AU', period: '165 yrs',
      diameter: '49,244 km', moons: '16',
      solarWindNote: 'Solar wind pressure at this distance is ~900× weaker than at Earth.',
      orbitProgress: 0.01,
    },
  ];

  private updateTimer: ReturnType<typeof setInterval> | null = null;
  private activeSub!: Subscription;
  private static readonly TAB_INDEX = 4;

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
    this.activeSub = this.tabNav.activeIndex$.subscribe(idx => {
      const isActive = idx === SolarSystemComponent.TAB_INDEX;
      this.scene.setActive(this._webView, isActive);
      if (isActive && !this.updateTimer) {
        this.zone.runOutsideAngular(() => {
          this.updateTimer = setInterval(() => this.pushData(), 10000);
        });
      } else if (!isActive && this.updateTimer) {
        clearInterval(this.updateTimer);
        this.updateTimer = null;
      }
    });
  }

  private pushData(): void {
    this.scene.pushData(this._webView, {
      flares:   this.summary().solarFlareCount,
      zoom:     this.zoom(),
      auto:     this.isAuto(),
      simSpeed: this.simSpeed(),
      focus:    this.focusedPlanet(),
    });
  }

  onWebViewLoaded(args: any): void {
    this._webView = args.object;
    this.scene.loadScene(args.object, 'solar-system.scene.html');
    setTimeout(() => this.pushData(), 800);
  }

  ngOnDestroy(): void {
    if (this.updateTimer) clearInterval(this.updateTimer);
    this.activeSub?.unsubscribe();
  }

  // ── existing methods ────────────────────────────────────────────
  toggleAuto(): void {
    const a = !this.isAuto();
    this.isAuto.set(a);
    this.focusedPlanet.set(null);
    this.scene.pushData(this._webView, { auto: a });
  }

  setZoom(z: number): void {
    this.zoom.set(z);
    this.scene.pushData(this._webView, { zoom: z });
  }

  focusPlanet(name: string): void {
    const already = this.focusedPlanet() === name;
    this.focusedPlanet.set(already ? null : name);
    if (already) {
      this.isAuto.set(true);
      this.scene.pushData(this._webView, { auto: true });
    } else {
      this.isAuto.set(false);
      this.scene.pushData(this._webView, { focus: name });
    }
  }

  // ── new methods ─────────────────────────────────────────────────
  toggleFullscreen(): void {
    this.isFullscreen.set(!this.isFullscreen());
  }

  setSimSpeed(s: number): void {
    this.simSpeed.set(s);
    this.scene.pushData(this._webView, { simSpeed: s });
  }

  /** Time-direction controls — negative = reverse, positive = forward */
  setTimeSpeed(direction: number): void {
    const speeds = [0.25, 0.5, 1, 2, 5, 10, 100, 1000, 10000];
    const current = this.simSpeed();
    const idx = speeds.findIndex(s => s >= current);
    const next = direction > 0
      ? speeds[Math.min(idx + 1, speeds.length - 1)]
      : speeds[Math.max(idx - 1, 0)];
    this.setSimSpeed(next);
  }

  selectPlanet(name: string): void {
    const already = this.selectedPlanet() === name;
    this.selectedPlanet.set(already ? null : name);
    this.focusPlanet(already ? '' : name);
  }

  goBack(): void { this.tabNav.switchTo(0); }
}
