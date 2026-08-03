import { Component, OnInit, OnDestroy, ViewChild, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RouterExtensions } from '@nativescript/angular';
import { SelectedIndexChangedEventData, Page } from '@nativescript/core';
import { Subscription } from 'rxjs';
import { TabNavigationService } from '../../core/services/tab-navigation.service';

// Tab index map — must stay in sync with tabs.component.html order
// 0=Home 1=SolarFlares 2=CME 3=GeoMag 4=SolarSystem 5=Aurora 6=Timeline 7=Settings
@Component({
  selector: 'ns-tabs',
  templateUrl: './tabs.component.html',
})
export class TabsComponent implements OnInit, OnDestroy {
  private readonly nav         = inject(RouterExtensions);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly tabNav      = inject(TabNavigationService);
  private readonly page        = inject(Page);

  @ViewChild('tabView', { static: false }) tabViewRef: any;

  selectedIndex = 0;
  private sub: Subscription | null = null;

  ngOnInit(): void {
    this.page.actionBarHidden = true;

    // Navigate ALL 8 named outlets at once — this is the NS pattern for NSEmptyOutletComponent
    this.nav.navigate(
      [{
        outlets: {
          homeTab:             ['home'],
          solarflaresTab:      ['solarflares'],
          cmeTab:              ['cme'],
          geomagTab:           ['geomag'],
          solarsystemTab:      ['solarsystem'],
          aurorasimulationTab: ['aurorasimulation'],
          eventtimelineTab:    ['eventtimeline'],
          settingsTab:         ['settings'],
        },
      }],
      { relativeTo: this.activeRoute }
    );

    // Tab 0 (Home) is visible first — tell every component immediately
    // so the 7 inactive tabs' timers never even start.
    this.tabNav.setActiveIndex(0);

    // Listen for programmatic tab switches from any feature component
    this.sub = this.tabNav.switchTab$.subscribe(index => {
      this.selectedIndex = index;
      if (this.tabViewRef?.nativeView) {
        this.tabViewRef.nativeView.selectedIndex = index;
      }
      this.tabNav.setActiveIndex(index);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  onTabChanged(args: SelectedIndexChangedEventData): void {
    this.selectedIndex = args.newIndex;
    // Native tap/swipe also broadcasts — this is the path that was missing,
    // which is why inactive tabs' timers kept running and caused the hang.
    this.tabNav.setActiveIndex(args.newIndex);
  }
}
