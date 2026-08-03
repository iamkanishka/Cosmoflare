import { Component, Input, OnChanges, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'cse-sparkline',
  template: `
    <StackLayout orientation="horizontal"
      height="40"
      overflow="hidden">
      <StackLayout
        *ngFor="let bar of bars"
        width="4"
        margin="0 1"
        borderRadius="2"
        verticalAlignment="bottom"
        [height]="bar.h"
        [backgroundColor]="bar.color">
      </StackLayout>
    </StackLayout>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SparklineComponent implements OnChanges {
  @Input() data: number[] = [];
  @Input() color = '#ff6600';
  @Input() height = 40;

  bars: { h: number; color: string }[] = [];

  ngOnChanges(): void {
    if (!this.data?.length) { this.bars = []; return; }
    const max = Math.max(...this.data, 1);
    this.bars = this.data.map(v => ({
      h: Math.max(2, Math.round((v / max) * this.height)),
      color: this.color,
    }));
  }
}
