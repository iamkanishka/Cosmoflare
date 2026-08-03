import { NgModule, NO_ERRORS_SCHEMA } from '@angular/core';
import { NativeScriptCommonModule, NativeScriptRouterModule } from '@nativescript/angular';
import { Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { EventTimelineComponent } from './event-timeline.component';
import { EventDetailComponent } from './event-detail/event-detail.component';

const routes: Routes = [
  { path: 'default',          component: EventTimelineComponent },
  { path: 'event-detail/:id', component: EventDetailComponent },
  { path: '',                 redirectTo: 'default', pathMatch: 'full' },
];

@NgModule({
  declarations: [
    EventTimelineComponent,
    EventDetailComponent,   // must be declared here — same module, same outlet
  ],
  imports: [
    NativeScriptCommonModule,
    SharedModule,
    NativeScriptRouterModule.forChild(routes),
  ],
  schemas: [NO_ERRORS_SCHEMA],
})
export class EventTimelineModule {}
