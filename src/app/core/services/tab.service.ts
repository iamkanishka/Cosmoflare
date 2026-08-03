import { Injectable, signal } from '@angular/core';

/**
 * TabService — shared singleton that holds the requested tab index.
 * AppComponent watches tabRequest and sets TabView.selectedIndex.
 * Feature components call switchTab() to request a tab switch.
 */
@Injectable({ providedIn: 'root' })
export class TabService {
  /** Emits whenever a tab switch is requested: 0=HOME, 1=OBSERVE, 2=EXPLORE */
  readonly tabRequest = signal<number>(-1);

  switchTab(index: number): void {
    this.tabRequest.set(index);
  }
}
