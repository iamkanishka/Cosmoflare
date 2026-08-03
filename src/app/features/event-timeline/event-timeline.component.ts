import {
  Component, OnInit, OnDestroy,
  signal, computed, NgZone,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RouterExtensions } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import { NasaApiService } from '../../core/services/nasa-api.service';
import { StorageService } from '../../core/services/storage.service';
import { NotificationService } from '../../core/services/notification.service';
import { CosmicEvent } from '../../core/models/nasa.models';

type Filter = 'ALL' | 'SOLAR_FLARE' | 'CME' | 'GEOMAGNETIC_STORM' | 'BOOKMARKED';

const EV_ICON: Record<string, string> = {
  SOLAR_FLARE: '☀', CME: '🌊', GEOMAGNETIC_STORM: '🌍', SEP: '⚡',
};
const EV_COLOR: Record<string, string> = {
  EXTREME: '#ff2244', SEVERE: '#ff5500', STRONG: '#ff9900',
  MODERATE: '#ffcc00', MINOR: '#00ffaa',
};
const TYPE_COLOR_TL: Record<string, string> = {
  SOLAR_FLARE: '#ff8c42', CME: '#4499ff',
  GEOMAGNETIC_STORM: '#00ffaa', SEP: '#aa55ff',
};
const TYPE_SHORT_TL: Record<string, string> = {
  SOLAR_FLARE: 'FLR', CME: 'CME', GEOMAGNETIC_STORM: 'GST', SEP: 'SEP',
};

@Component({
  selector: 'cf-timeline',
  templateUrl: './timeline.component.html',
})
export class EventTimelineComponent implements OnInit, OnDestroy {

  readonly filter     = signal<Filter>('ALL');
  readonly isPlayback = signal(false);
  readonly pbIndex    = signal(0);

  readonly all       = this.nasa.cosmicEvents;
  readonly isLoading = this.nasa.isLoading;

  private pbTimer!: ReturnType<typeof setInterval>;

  // ── UPCOMING ONLY, WITH PAST-EVENT FALLBACK ────────────────────────────────
  // "now" is recalculated each time the signal is read so it stays current.
  // NASA's DONKI API returns historical event RECORDS, not future predictions —
  // so "zero upcoming events" is the realistic common case, not just a seed-data
  // quirk. Whenever there are no future events, fall back to showing the most
  // recent past events (newest first) with a clear banner, regardless of
  // whether the data source is live, cached, or demo seed data.
  readonly upcoming = computed(() => {
    const now = new Date();
    const events = this.all();

    const future = events
      .filter(ev => new Date(ev.startTime) >= now)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    if (future.length > 0) return future;

    // No future events from ANY source — show recent history instead of a
    // dead end. Most-recent-first so the latest activity is at the top.
    return [...events].sort((a, b) =>
      new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );
  });

  // True when the list above is showing past events instead of real upcoming ones
  readonly showingPastEvents = computed(() =>
    this.upcoming().length > 0 &&
    new Date(this.upcoming()[0].startTime) < new Date()
  );

  // Kept for backward compatibility with template bindings
  readonly showingDemoFallback = this.showingPastEvents;

  readonly filtered = computed(() => {
    const f   = this.filter();
    const evs = this.upcoming(); // use upcoming, not all()

    if (f === 'BOOKMARKED') return this.storage.getBookmarkedEvents(evs);
    if (f !== 'ALL') return evs.filter(e => e.type === f);
    return evs;
  });

  readonly grouped = computed(() => {
    const g = new Map<string, CosmicEvent[]>();
    this.filtered().forEach(ev => {
      const k = new Date(ev.startTime).toLocaleDateString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
      });
      if (!g.has(k)) g.set(k, []);
      g.get(k)!.push(ev);
    });
    return [...g.entries()].map(([date, events]) => ({ date, events }));
  });

  trackByDate(_index: number, group: { date: string }): string { return group.date; }
  trackByEventId(_index: number, ev: CosmicEvent): string { return ev.id; }

  readonly counts = computed(() => ({
    all:       this.upcoming().length,
    flares:    this.upcoming().filter(e => e.type === 'SOLAR_FLARE').length,
    cmes:      this.upcoming().filter(e => e.type === 'CME').length,
    storms:    this.upcoming().filter(e => e.type === 'GEOMAGNETIC_STORM').length,
    bookmarks: this.storage.bookmarkedIds().size,
  }));

  // Next upcoming event (for banner display)
  readonly nextEvent = computed(() => this.upcoming()[0] ?? null);

  // Time until next event as formatted string
  readonly timeUntilNext = computed(() => {
    const nxt = this.nextEvent();
    if (!nxt) return '';
    const diff = new Date(nxt.startTime).getTime() - Date.now();
    if (diff <= 0) return 'Now';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (h > 24) return `${Math.floor(h/24)}d ${h%24}h`;
    if (h > 0)  return `${h}h ${m}m`;
    return `${m}m`;
  });

  constructor(
    public nasa: NasaApiService,
    public storage: StorageService,
    private notif: NotificationService,
    private router: RouterExtensions,
    private route: ActivatedRoute,
    private zone: NgZone,
    private page: Page,
  ) {}

  ngOnInit(): void {
    this.page.actionBarHidden = true;
    if (!this.all().length) this.nasa.fetchAll(60);

    // Notify for current extreme events + schedule future ones.
    // We use all() because DONKI returns historical data — upcoming() is usually empty.
    setTimeout(() => {
      this.notif.notifyForEvents(this.all());
    }, 2500);
  }

  ngOnDestroy(): void { clearInterval(this.pbTimer); }

  setFilter(f: Filter): void { this.filter.set(f); this.stopPlayback(); }
  toggleBookmark(ev: CosmicEvent): void { this.storage.toggleBookmark(ev); }
  isBookmarked(ev: CosmicEvent): boolean { return this.storage.isBookmarked(ev.id); }

  startPlayback(): void {
    this.isPlayback.set(true);
    this.pbIndex.set(0);
    clearInterval(this.pbTimer);
    this.zone.runOutsideAngular(() => {
      this.pbTimer = setInterval(() => {
        const next = this.pbIndex() + 1;
        this.zone.run(() => {
          if (next >= this.filtered().length) {
            clearInterval(this.pbTimer);
            this.isPlayback.set(false);
          } else {
            this.pbIndex.set(next);
          }
        });
      }, 700);
    });
  }

  stopPlayback(): void {
    clearInterval(this.pbTimer);
    this.isPlayback.set(false);
  }

  isActive(ev: CosmicEvent): boolean {
    return this.isPlayback() && this.filtered().indexOf(ev) === this.pbIndex();
  }

  goToDetail(ev: CosmicEvent): void {
    this.router.navigate(['../event-detail', ev.id], { relativeTo: this.route });
  }

  formatCountdown(ev: CosmicEvent): string {
    const diff = new Date(ev.startTime).getTime() - Date.now();
    if (diff <= 0) return 'Now';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (h > 24) return `in ${Math.floor(h/24)}d`;
    if (h > 0)  return `in ${h}h ${m}m`;
    return `in ${m}m`;
  }

  evIcon(t: string): string      { return EV_ICON[t] || '◈'; }
  evColor(ev: CosmicEvent): string { return EV_COLOR[ev.severity] || '#fff'; }
  typeColor(t: string): string   { return TYPE_COLOR_TL[t] || '#fff'; }
  typeShort(t: string): string   { return TYPE_SHORT_TL[t] || t; }
  goBack(): void { this.router.back(); }
}
