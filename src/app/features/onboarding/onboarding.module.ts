import { NgModule, NO_ERRORS_SCHEMA } from '@angular/core';
import { NativeScriptCommonModule, NativeScriptRouterModule } from '@nativescript/angular';
import { Routes } from '@angular/router';
import { OnboardingComponent } from './onboarding.component';

const routes: Routes = [
  { path: 'default', component: OnboardingComponent },
  { path: '',        redirectTo: 'default', pathMatch: 'full' },
];

@NgModule({
  declarations: [OnboardingComponent],
  imports: [
    NativeScriptCommonModule,
    NativeScriptRouterModule.forChild(routes),
  ],
  schemas: [NO_ERRORS_SCHEMA],
})
export class OnboardingModule {}
