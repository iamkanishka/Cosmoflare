import { Component, OnInit, signal, NgZone } from '@angular/core';
import { RouterExtensions }          from '@nativescript/angular';
import { ApplicationSettings, Page, SwipeGestureEventData, SwipeDirection } from '@nativescript/core';

const K_ONBOARD = 'cosmoflare_onboarded';

@Component({
  selector: 'cf-onboarding',
  templateUrl: './onboarding.component.html',
})
export class OnboardingComponent implements OnInit {

  readonly currentSlide  = signal(0);
  readonly totalSlides   = 4;

  constructor(
    private router: RouterExtensions,
    private zone: NgZone,
    private page: Page,
  ) {}

  ngOnInit(): void {
    this.page.actionBarHidden = true;
  }

  // ── Swipe gesture ──────────────────────────────────────────────
  onSwipe(args: SwipeGestureEventData): void {
    this.zone.run(() => {
      if (args.direction === SwipeDirection.left)  this.next();
      if (args.direction === SwipeDirection.right) this.prev();
    });
  }

  // ── Navigation ─────────────────────────────────────────────────
  next(): void {
    if (this.currentSlide() < this.totalSlides - 1)
      this.currentSlide.set(this.currentSlide() + 1);
  }

  prev(): void {
    if (this.currentSlide() > 0)
      this.currentSlide.set(this.currentSlide() - 1);
  }

  goTo(i: number): void {
    if (i >= 0 && i < this.totalSlides) this.currentSlide.set(i);
  }

  getStarted(): void {
    try { ApplicationSettings.setBoolean(K_ONBOARD, true); } catch (_) {}
    this.router.navigate(['/tabs'], { clearHistory: true });
  }
}
