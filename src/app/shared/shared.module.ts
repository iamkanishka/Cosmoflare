import { NgModule, NO_ERRORS_SCHEMA } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { CosmicDatePipe, SeverityColorPipe, EventTypeLabelPipe, KpLabelPipe, FlareClassDescPipe } from './pipes/cosmic.pipes';
import { SeverityBadgeComponent } from './components/severity-badge.component';
import { SparklineComponent } from './components/sparkline.component';
import { PlasmaDirective } from './directives/plasma.directive';

const PIPES      = [CosmicDatePipe, SeverityColorPipe, EventTypeLabelPipe, KpLabelPipe, FlareClassDescPipe];
const COMPONENTS = [SeverityBadgeComponent, SparklineComponent];
const DIRECTIVES = [PlasmaDirective];

@NgModule({
  imports:      [NativeScriptCommonModule],
  declarations: [...PIPES, ...COMPONENTS, ...DIRECTIVES],
  exports:      [NativeScriptCommonModule, ...PIPES, ...COMPONENTS, ...DIRECTIVES],
  schemas:      [NO_ERRORS_SCHEMA],
})
export class SharedModule {}
