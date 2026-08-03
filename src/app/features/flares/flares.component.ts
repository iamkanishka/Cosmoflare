import { Component, OnInit, OnDestroy } from '@angular/core';
import { RouterExtensions } from '@nativescript/angular';
import { Application } from '@nativescript/core';

interface FlareEvent {
  classType: string;
  beginTime: string;
  peakTime: string;
  sourceLocation: string;
  color: string;
}

@Component({
  selector: 'ns-flares',
  templateUrl: './flares.component.html',
})
export class FlaresComponent implements OnInit, OnDestroy {

  flares: FlareEvent[] = [
    { classType: 'X9.0', beginTime: '2024-10-03 12:08', peakTime: '12:20', sourceLocation: 'N15W45', color: '#ff1744' },
    { classType: 'X2.1', beginTime: '2024-10-04 08:14', peakTime: '08:22', sourceLocation: 'S08E12', color: '#ff6b35' },
    { classType: 'M8.7', beginTime: '2024-10-05 16:45', peakTime: '16:53', sourceLocation: 'N22W30', color: '#ffab40' },
    { classType: 'M4.2', beginTime: '2024-10-06 03:11', peakTime: '03:18', sourceLocation: 'S15E05', color: '#ffcc80' },
    { classType: 'C9.8', beginTime: '2024-10-07 11:33', peakTime: '11:40', sourceLocation: 'N05E20', color: '#fff176' },
  ];

  private androidBackListener = (args: any) => {
    if (this.router.canGoBack()) {
      args.cancel = true;
      this.router.back();
    }
  };

  constructor(private router: RouterExtensions) {}

  ngOnInit(): void {
    if (global.isAndroid) {
      Application.android.on(
        Application.android.activityBackPressedEvent,
        this.androidBackListener
      );
    }
  }

  ngOnDestroy(): void {
    if (global.isAndroid) {
      Application.android.off(
        Application.android.activityBackPressedEvent,
        this.androidBackListener
      );
    }
  }

  goBack(): void {
    this.router.backToPreviousPage();
  }
}
