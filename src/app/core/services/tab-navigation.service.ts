import { Injectable } from '@angular/core';
import { Subject, BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TabNavigationService {
  /** Emit an index (0–7) to PROGRAMMATICALLY switch the TabView to that tab */
  readonly switchTab$ = new Subject<number>();

  /**
   * Broadcasts the CURRENTLY SELECTED tab index for every change —
   * native swipe/tap AND programmatic switchTo() calls.
   * Feature components subscribe to this to pause their timers /
   * WebGL pushData loops when they are not the visible tab, which
   * is required because NativeScript TabView keeps every tab's
   * component alive in memory (no destroy on tab switch).
   */
  readonly activeIndex$ = new BehaviorSubject<number>(0);

  switchTo(index: number): void {
    this.switchTab$.next(index);
  }

  /** Called by TabsComponent whenever the visible tab changes, for any reason */
  setActiveIndex(index: number): void {
    if (this.activeIndex$.value !== index) {
      this.activeIndex$.next(index);
    }
  }

  /** Convenience: true if the given tab index is currently visible */
  isActive(index: number): boolean {
    return this.activeIndex$.value === index;
  }
}
