import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { RouterExtensions }    from '@nativescript/angular';
import { Application, Page, ApplicationSettings } from '@nativescript/core';
import { TabNavigationService } from '../../core/services/tab-navigation.service';

const K_ALERT_FLARES = 'cf_alert_flares';
const K_ALERT_CME    = 'cf_alert_cme';
const K_ALERT_GEOMAG = 'cf_alert_geomag';
const K_ALERT_AURORA = 'cf_alert_aurora';
const K_REFRESH      = 'cf_refresh_interval';
const K_ANIMATIONS   = 'cf_animations';
const K_UTC          = 'cf_use_utc';
const K_ONBOARD      = 'cosmoflare_onboarded';

@Component({
  selector: 'ns-settings',
  templateUrl: './settings.component.html',
})
export class SettingsComponent implements OnInit, OnDestroy {

  // ── ALERT TOGGLES ─────────────────────────────────────────────
  readonly alertFlares = signal(false);
  readonly alertCME    = signal(false);
  readonly alertGeomag = signal(false);
  readonly alertAurora = signal(false);

  // ── ALERT DEFS — drives ngFor in template ──────────────────────
  readonly alertDefs = [
    { key: 'flares', icon: '☀',  color: '#ff8c42', title: 'X & M Flares',          sub: 'Extreme radiation bursts' },
    { key: 'cme',    icon: '🌊', color: '#4499ff', title: 'CME Earthbound Alerts',   sub: 'Earth-directed ejections' },
    { key: 'geomag', icon: '🌍', color: '#aa55ff', title: 'G3+ Storm Warnings',      sub: 'Strong geomagnetic activity' },
    { key: 'aurora', icon: '✦',  color: '#00ccaa', title: 'Aurora Visibility',        sub: 'Mid-latitude viewing windows' },
  ];

  getAlert(key: string): boolean {
    switch (key) {
      case 'flares': return this.alertFlares();
      case 'cme':    return this.alertCME();
      case 'geomag': return this.alertGeomag();
      case 'aurora': return this.alertAurora();
      default:       return false;
    }
  }

  // ── REFRESH INTERVAL ──────────────────────────────────────────
  readonly refreshOptions = [
    { label: '15m', value: 15 },
    { label: '30m', value: 30 },
    { label: '1h',  value: 60 },
    { label: '3h',  value: 180 },
  ];
  readonly refreshInterval = signal(30);
  readonly refreshLabel    = computed(() => {
    const opt = this.refreshOptions.find(o => o.value === this.refreshInterval());
    return opt ? opt.label : '30m';
  });

  // ── DISPLAY PREFS ─────────────────────────────────────────────
  readonly animationsEnabled = signal(true);
  readonly useUTC            = signal(false);

  private androidBackListener = (args: any) => {
    args.cancel = true;
    this.tabNav.switchTo(0);
  };

  constructor(
    private router: RouterExtensions,
    private tabNav: TabNavigationService,
    private page: Page,
  ) {}

  ngOnInit(): void {
    this.page.actionBarHidden = true;
    this._loadAll();
    if (globalThis.isAndroid) {
      Application.android.on(
        Application.android.activityBackPressedEvent,
        this.androidBackListener,
      );
    }
  }

  ngOnDestroy(): void {
    if (globalThis.isAndroid) {
      Application.android.off(
        Application.android.activityBackPressedEvent,
        this.androidBackListener,
      );
    }
  }

  // ── PRIVATE LOAD ──────────────────────────────────────────────
  private _loadAll(): void {
    this.alertFlares.set(ApplicationSettings.getBoolean(K_ALERT_FLARES,  true));
    this.alertCME.set(ApplicationSettings.getBoolean(K_ALERT_CME,        true));
    this.alertGeomag.set(ApplicationSettings.getBoolean(K_ALERT_GEOMAG,  true));
    this.alertAurora.set(ApplicationSettings.getBoolean(K_ALERT_AURORA,  true));
    this.refreshInterval.set(ApplicationSettings.getNumber(K_REFRESH,    30));
    this.animationsEnabled.set(ApplicationSettings.getBoolean(K_ANIMATIONS, true));
    this.useUTC.set(ApplicationSettings.getBoolean(K_UTC,                false));
  }

  // ── ALERT TOGGLES ─────────────────────────────────────────────
  toggleAlert(type: string, evt: any): void {
    const val: boolean = evt.value ?? false;
    switch (type) {
      case 'flares': this.alertFlares.set(val);  ApplicationSettings.setBoolean(K_ALERT_FLARES, val);  break;
      case 'cme':    this.alertCME.set(val);     ApplicationSettings.setBoolean(K_ALERT_CME,    val);  break;
      case 'geomag': this.alertGeomag.set(val);  ApplicationSettings.setBoolean(K_ALERT_GEOMAG, val);  break;
      case 'aurora': this.alertAurora.set(val);  ApplicationSettings.setBoolean(K_ALERT_AURORA, val);  break;
    }
  }

  // ── REFRESH INTERVAL ──────────────────────────────────────────
  setRefreshInterval(value: number): void {
    this.refreshInterval.set(value);
    ApplicationSettings.setNumber(K_REFRESH, value);
  }

  // ── DISPLAY ───────────────────────────────────────────────────
  toggleAnimations(evt: any): void {
    const val: boolean = evt.value ?? true;
    this.animationsEnabled.set(val);
    ApplicationSettings.setBoolean(K_ANIMATIONS, val);
  }

  toggleUTC(evt: any): void {
    const val: boolean = evt.value ?? false;
    this.useUTC.set(val);
    ApplicationSettings.setBoolean(K_UTC, val);
  }

  // ── NAVIGATION ────────────────────────────────────────────────
  goBack(): void { this.tabNav.switchTo(0); }

  resetOnboarding(): void {
    ApplicationSettings.setBoolean(K_ONBOARD, false);
    this.router.navigate(['/onboarding'], { clearHistory: true });
  }
}
