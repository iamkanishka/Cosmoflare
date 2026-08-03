import { NgModule, NO_ERRORS_SCHEMA } from '@angular/core';
import { NativeScriptCommonModule, NativeScriptRouterModule } from '@nativescript/angular';
import { Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { CmeComponent } from './cme.component';

const routes: Routes = [
  { path: 'default', component: CmeComponent },
  { path: '',        redirectTo: 'default', pathMatch: 'full' },
];

@NgModule({
  declarations: [CmeComponent],
  imports: [
    NativeScriptCommonModule,
    SharedModule,
    NativeScriptRouterModule.forChild(routes),
  ],
  schemas: [NO_ERRORS_SCHEMA],
})
export class CmeModule {}
