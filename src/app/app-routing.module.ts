import { NgModule }                         from '@angular/core';
import { Routes }                           from '@angular/router';
import { NativeScriptRouterModule }         from '@nativescript/angular';
import { ApplicationSettings }              from '@nativescript/core';

const K_ONBOARD = 'cosmoflare_onboarded';

function rootRedirect(): string {
  return ApplicationSettings.getBoolean(K_ONBOARD, false) ? '/tabs' : '/onboarding';
}

const routes: Routes = [
  {
    path: '',
    redirectTo: rootRedirect(),
    pathMatch: 'full',
  },
  {
    path: 'onboarding',
    loadChildren: () =>
      import('./features/onboarding/onboarding.module').then(m => m.OnboardingModule),
  },
  {
    path: 'tabs',
    loadChildren: () =>
      import('./features/tabs/tabs.module').then(m => m.TabsModule),
  },
  { path: '**', redirectTo: rootRedirect() },
];

@NgModule({
  imports: [NativeScriptRouterModule.forRoot(routes)],
  exports: [NativeScriptRouterModule],
})
export class AppRoutingModule {}
