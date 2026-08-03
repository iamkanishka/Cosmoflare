import { NgModule, NO_ERRORS_SCHEMA } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { TabsRoutingModule } from './tabs-routing.module';
import { TabsComponent } from './tabs.component';

// Each feature is declared in its own module (lazy loaded).
// TabsModule only declares TabsComponent itself.
@NgModule({
  declarations: [TabsComponent],
  imports: [
    NativeScriptCommonModule,
    TabsRoutingModule,
  ],
  schemas: [NO_ERRORS_SCHEMA],
})
export class TabsModule {}
