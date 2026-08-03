import { NgModule } from '@angular/core';
import { Routes } from '@angular/router';
import { NativeScriptRouterModule, NSEmptyOutletComponent } from '@nativescript/angular';
import { TabsComponent } from './tabs.component';

// Module-based lazy loading per feature.
// Gray flash is prevented by backgroundColor="#01020a" on every GridLayout in tabs.component.html.
// NSEmptyOutletComponent + loadChildren is the correct NS pattern for named outlet lazy modules.
const routes: Routes = [
  {
    path: 'default',
    component: TabsComponent,
    children: [
      {
        path: 'home',
        outlet: 'homeTab',
        component: NSEmptyOutletComponent,
        loadChildren: () => import('../home/home.module').then(m => m.HomeModule),
      },
      {
        path: 'solarflares',
        outlet: 'solarflaresTab',
        component: NSEmptyOutletComponent,
        loadChildren: () => import('../solar-flares/solar-flares.module').then(m => m.SolarFlaresModule),
      },
      {
        path: 'cme',
        outlet: 'cmeTab',
        component: NSEmptyOutletComponent,
        loadChildren: () => import('../cme/cme.module').then(m => m.CmeModule),
      },
      {
        path: 'geomag',
        outlet: 'geomagTab',
        component: NSEmptyOutletComponent,
        loadChildren: () => import('../geomag/geomag.module').then(m => m.GeomagModule),
      },
      {
        path: 'solarsystem',
        outlet: 'solarsystemTab',
        component: NSEmptyOutletComponent,
        loadChildren: () => import('../solar-system/solar-system.module').then(m => m.SolarSystemModule),
      },
      {
        // FIX: path was 'aurorasimulationTab' (wrong — pointed to itself). Must be 'aurorasimulation'
        path: 'aurorasimulation',
        outlet: 'aurorasimulationTab',
        component: NSEmptyOutletComponent,
        loadChildren: () => import('../aurora-simulation/aurora-simulation.module').then(m => m.AuroraSimulationModule),
      },
      {
        path: 'eventtimeline',
        outlet: 'eventtimelineTab',
        component: NSEmptyOutletComponent,
        loadChildren: () => import('../event-timeline/event-timeline.module').then(m => m.EventTimelineModule),
      },
      {
        path: 'settings',
        outlet: 'settingsTab',
        component: NSEmptyOutletComponent,
        loadChildren: () => import('../settings/settings.module').then(m => m.SettingsModule),
      },
    ],
  },
  { path: '', redirectTo: 'default', pathMatch: 'full' },
];

@NgModule({
  imports: [NativeScriptRouterModule.forChild(routes)],
  exports: [NativeScriptRouterModule],
})
export class TabsRoutingModule {}
