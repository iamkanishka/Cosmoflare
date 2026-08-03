import { NgModule, NO_ERRORS_SCHEMA } from '@angular/core';
import { NativeScriptCommonModule, NativeScriptRouterModule } from '@nativescript/angular';
import { Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { SettingsComponent } from './settings.component';

const routes: Routes = [
  { path: 'default', component: SettingsComponent },
  { path: '',        redirectTo: 'default', pathMatch: 'full' },
];

@NgModule({
  declarations: [SettingsComponent],
  imports: [
    NativeScriptCommonModule,
    SharedModule,
    NativeScriptRouterModule.forChild(routes),
  ],
  schemas: [NO_ERRORS_SCHEMA],
})
export class SettingsModule {}
