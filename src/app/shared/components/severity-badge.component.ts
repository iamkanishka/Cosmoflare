import {
  Component, Input, signal, computed,
  ChangeDetectionStrategy, OnInit, OnDestroy,
} from '@angular/core';

@Component({
  selector: 'cse-severity-badge',
  template: `
    <GridLayout columns="auto, *"
      borderWidth="1"
      borderRadius="6"
      padding="5 10"
      backgroundColor="#060914"
      [borderColor]="color()">
      <StackLayout col="0"
        width="18"
        verticalAlignment="center"
        horizontalAlignment="center">
        <StackLayout
          width="8"
          height="8"
          borderRadius="4"
          [backgroundColor]="color()"
          [opacity]="pulseOpacity()">
        </StackLayout>
      </StackLayout>
      <Label col="1"
        [text]="severity"
        fontSize="10"
        fontWeight="700"
        paddingLeft="8"
        verticalAlignment="center"
        [color]="color()">
      </Label>
    </GridLayout>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeverityBadgeComponent implements OnInit, OnDestroy {
  @Input() severity = 'MINOR';
  readonly pulseOpacity = signal(1.0);
  private timer: any;

  readonly color = computed(() => {
    const m: Record<string, string> = {
      EXTREME: '#ff2244', SEVERE: '#ff5500', STRONG: '#ff9900',
      MODERATE: '#ffcc00', MINOR: '#00ffaa',
    };
    return m[this.severity] ?? '#7888bb';
  });

  ngOnInit(): void {
    if (['EXTREME', 'SEVERE'].includes(this.severity)) {
      this.timer = setInterval(() =>
        this.pulseOpacity.update(v => v > 0.25 ? v - 0.06 : 1.0), 80);
    }
  }
  ngOnDestroy(): void { if (this.timer) clearInterval(this.timer); }
}
