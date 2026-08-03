import { Directive, ElementRef, Input, OnInit, OnDestroy } from '@angular/core';

/**
 * PlasmaDirective — applies animated opacity pulsing to a host element.
 * Simulates plasma/energy-field glow effect without canvas dependency.
 */
@Directive({ selector: '[csePlasma]' })
export class PlasmaDirective implements OnInit, OnDestroy {
  @Input() csePlasma: 'slow' | 'fast' | 'none' = 'slow';
  private timer: any;
  private phase = 0;

  constructor(private el: ElementRef) {}

  ngOnInit(): void {
    if (this.csePlasma === 'none') return;
    const speed = this.csePlasma === 'fast' ? 60 : 100;
    this.timer = setInterval(() => {
      this.phase = (this.phase + 0.08) % (Math.PI * 2);
      const opacity = 0.55 + Math.sin(this.phase) * 0.45;
      try { this.el.nativeElement.opacity = opacity; } catch (_) {}
    }, speed);
  }
  ngOnDestroy(): void { if (this.timer) clearInterval(this.timer); }
}
