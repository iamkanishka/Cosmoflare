import { Injectable } from '@angular/core';
import { ApplicationSettings } from '@nativescript/core';
import { LocalNotifications } from '@nativescript/local-notifications';
import { CosmicEvent } from '../models/nasa.models';
import { TabNavigationService } from './tab-navigation.service';

const STORAGE_KEY     = 'cse_scheduled_notif_ids';
const LAST_ALERT_KEY  = 'cse_last_alerted_ids';

/* Alert settings keys — must match settings.component.ts */
const K_ALERT_FLARES  = 'cf_alert_flares';
const K_ALERT_CME     = 'cf_alert_cme';
const K_ALERT_GEOMAG  = 'cf_alert_geomag';
const K_ALERT_AURORA  = 'cf_alert_aurora';

const TYPE_ICON: Record<string, string> = {
  SOLAR_FLARE:       '☀',
  CME:               '🌊',
  GEOMAGNETIC_STORM: '🌍',
  SEP:               '⚡',
};

/** Tab index map — must stay in sync with tabs.component.ts / tabs.component.html order */
const TYPE_TAB_INDEX: Record<string, number> = {
  SOLAR_FLARE:       1, // Flares
  CME:               2, // CME
  GEOMAGNETIC_STORM: 3, // GeoMag
  SEP:               1, // fallback → Flares
};

/** Severity thresholds that deserve an immediate alert */
const ALERT_SEVERITIES = new Set(['EXTREME', 'SEVERE', 'STRONG']);
const FLARE_ALERT_CLASSES = new Set(['X', 'M']);
const GEOMAG_ALERT_KP     = 5;   // G1+

@Injectable({ providedIn: 'root' })
export class NotificationService {

  private scheduledIds   = new Set<number>();
  private alertedSession = new Set<string>();   // IDs notified this session

  constructor(private tabNav: TabNavigationService) {
    this._loadPersistedIds();
    this._requestPermission();
    this._listenForTaps();
  }

  // ── Permission ──────────────────────────────────────────────────
  private _requestPermission(): void {
    LocalNotifications.requestPermission()
      .then(granted => console.log('[Notif] Permission:', granted))
      .catch(e     => console.log('[Notif] Permission error:', e));
  }

  // ── Tap listener — routes straight to the relevant tab, no detail screen ──
  private _listenForTaps(): void {
    LocalNotifications.addOnMessageReceivedCallback(n => {
      const tabIndex = (n as any)?.payload?.tabIndex;
      if (typeof tabIndex === 'number') {
        this.tabNav.switchTo(tabIndex);
      }
    }).catch(e => console.log('[Notif] Listener error:', e));
  }

  // ── MAIN ENTRY: call after fetchAll() resolves ───────────────────
  notifyForEvents(events: CosmicEvent[]): void {
    const now      = Date.now();
    const toNow: any[]   = [];
    const toSched: any[] = [];

    for (const ev of events) {
      const evTime = new Date(ev.startTime).getTime();
      const numId  = this._hashId(ev.id);

      if (this.alertedSession.has(ev.id) || this.scheduledIds.has(numId)) continue;
      if (!this._alertEnabled(ev.type)) continue;
      if (!this._meetsThreshold(ev)) continue;

      const tabIndex = TYPE_TAB_INDEX[ev.type] ?? 0;

      const notif = {
        id:    numId,
        title: this._buildTitle(ev),
        body:  this._buildBody(ev),
        forceShowWhenInForeground: true,
        badge: 1,
        channel: 'cosmic_events',
        // payload is echoed back on tap — used to route to the right tab
        payload: { tabIndex, eventId: ev.id, eventType: ev.type },
      };

      if (evTime > now) {
        toSched.push({ ...notif, at: new Date(ev.startTime) });
      } else {
        toNow.push({ ...notif, at: new Date(now + 1000) });
        this.alertedSession.add(ev.id);
      }
    }

    if (toNow.length) {
      LocalNotifications.schedule(toNow)
        .then(ids => {
          console.log(`[Notif] Immediate: ${ids.length} alerts fired`);
          this._persistAlertedIds([...this.alertedSession]);
        })
        .catch(e => console.log('[Notif] Immediate error:', e));
    }

    if (toSched.length) {
      LocalNotifications.schedule(toSched)
        .then(ids => {
          ids.forEach(id => this.scheduledIds.add(id));
          this._persistIds();
          console.log(`[Notif] Scheduled: ${ids.length} future alerts`);
        })
        .catch(e => console.log('[Notif] Schedule error:', e));
    }
  }

  /** Legacy method name kept for compatibility */
  scheduleForEvents(events: CosmicEvent[]): void {
    this.notifyForEvents(events);
  }

  cancelAll(): void {
    LocalNotifications.cancelAll()
      .then(() => { this.scheduledIds.clear(); this._persistIds(); })
      .catch(e => console.log('[Notif] CancelAll error:', e));
  }

  // ── Threshold checks ─────────────────────────────────────────────

  private _alertEnabled(type: string): boolean {
    switch (type) {
      case 'SOLAR_FLARE':       return ApplicationSettings.getBoolean(K_ALERT_FLARES, true);
      case 'CME':               return ApplicationSettings.getBoolean(K_ALERT_CME,    true);
      case 'GEOMAGNETIC_STORM': return ApplicationSettings.getBoolean(K_ALERT_GEOMAG, true);
      default:                  return ApplicationSettings.getBoolean(K_ALERT_AURORA, true);
    }
  }

  private _meetsThreshold(ev: CosmicEvent): boolean {
    if (ALERT_SEVERITIES.has(ev.severity ?? '')) return true;

    if (ev.type === 'SOLAR_FLARE') {
      const cls = (ev.classType ?? ev.title ?? '').charAt(0).toUpperCase();
      return FLARE_ALERT_CLASSES.has(cls);
    }
    if (ev.type === 'GEOMAGNETIC_STORM') {
      return (ev.maxKpIndex ?? 0) >= GEOMAG_ALERT_KP;
    }
    if (ev.type === 'CME') {
      return !!ev.isEarthbound;
    }
    return false;
  }

  // ── Builders ─────────────────────────────────────────────────────

  private _buildTitle(ev: CosmicEvent): string {
    const icon = TYPE_ICON[ev.type] || '◈';
    return `${icon}  ${this._capitalize(ev.title)}`;
  }

  /** Body text — informational only, no "tap to view details" CTA */
  private _buildBody(ev: CosmicEvent): string {
    const sev  = ev.severity?.toLowerCase() ?? 'unknown';
    const type = ev.type?.replace(/_/g, ' ').toLowerCase() ?? 'event';
    return this._capitalize(`${sev} ${type} detected`);
  }

  private _capitalize(s: string | undefined | null): string {
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // ── Persistence ─────────────────────────────────────────────────

  private _hashId(id: string): number {
    let h = 5381;
    for (let i = 0; i < id.length; i++) {
      h = ((h << 5) + h) + id.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h) % 2147483647;
  }

  private _loadPersistedIds(): void {
    try {
      const raw = ApplicationSettings.getString(STORAGE_KEY, '[]');
      const ids: number[] = JSON.parse(raw);
      this.scheduledIds = new Set(ids);
    } catch { this.scheduledIds = new Set(); }

    try {
      const raw2 = ApplicationSettings.getString(LAST_ALERT_KEY, '[]');
      const ids2: string[] = JSON.parse(raw2);
      ids2.forEach(id => this.alertedSession.add(id));
    } catch {}
  }

  private _persistIds(): void {
    try { ApplicationSettings.setString(STORAGE_KEY, JSON.stringify([...this.scheduledIds])); } catch {}
  }

  private _persistAlertedIds(ids: string[]): void {
    try { ApplicationSettings.setString(LAST_ALERT_KEY, JSON.stringify(ids)); } catch {}
  }
}
