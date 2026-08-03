import { NativeScriptConfig } from '@nativescript/core';

export default {
  id: 'org.nativescript.cosmoflare',
  appPath: 'src',
  appResourcesPath: 'App_Resources',
  android: {
    v8Flags: '--expose_gc',
    markingMode: 'none',
  },
  ios: {
    allowFileAccess: true,
  },
} as NativeScriptConfig;
