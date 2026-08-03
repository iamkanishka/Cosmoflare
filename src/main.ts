import { platformNativeScript, runNativeScriptAngularApp } from '@nativescript/angular';
import { AppModule } from './app/app.module';

// NOTE: With TabView + androidTabsPosition="bottom", we do NOT need to
// clear FLAG_TRANSLUCENT_NAVIGATION. TabView handles its own layout
// correctly. That hack was only needed for BottomNavigation (which we
// no longer use). Keeping main.ts clean like tink-ui-redesign.
runNativeScriptAngularApp({
  appModuleBootstrap: () => platformNativeScript().bootstrapModule(AppModule),
});
