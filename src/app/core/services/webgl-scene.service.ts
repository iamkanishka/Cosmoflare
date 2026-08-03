import { Injectable } from '@angular/core';
import { knownFolders, path, File, isAndroid, isIOS } from '@nativescript/core';

@Injectable({ providedIn: 'root' })
export class WebGLSceneService {

  private loaded = new WeakSet<object>();

  private scenesDir(): string {
    return path.join(knownFolders.currentApp().path, 'assets', 'scenes');
  }

  /**
   * Load a Three.js scene into a NativeScript WebView.
   *
   * CORRECT PATTERN:
   * - Pass the typed NS WebView instance (use { read: WebView } on @ViewChild).
   * - Call this from the WebView's (loaded) event handler in the template,
   *   NOT from ngAfterViewInit — the (loaded) event fires when the native
   *   view surface is actually attached and ready for loadDataWithBaseURL.
   * - No polling needed when called from (loaded).
   */
  loadScene(nsWebView: any, sceneName: string): void {
    if (!nsWebView) return;
    if (this.loaded.has(nsWebView)) return; // already loaded

    const dir      = this.scenesDir();
    const filePath = path.join(dir, sceneName);

    let html: string;
    try {
      html = File.fromPath(filePath).readTextSync();
    } catch (e) {
      console.error(`[WebGL] Cannot read ${filePath}:`, e);
      return;
    }
    if (!html?.trim()) {
      console.error(`[WebGL] Empty scene: ${filePath}`);
      return;
    }

    if (isAndroid) {
      this._loadAndroid(nsWebView, sceneName, html, dir);
    } else if (isIOS) {
      this._loadIOS(nsWebView, filePath);
    }
  }

  private _loadAndroid(nsWebView: any, sceneName: string, html: string, dir: string): void {
    try {
      // Access the raw android.webkit.WebView via .android on the typed NS WebView
      const nw = (nsWebView as any).android;
      if (!nw) {
        console.error(`[WebGL] ${sceneName}: android handle null — call from (loaded) event`);
        return;
      }

      const s = nw.getSettings();
      s.setJavaScriptEnabled(true);
      s.setAllowFileAccess(true);
      s.setAllowFileAccessFromFileURLs(true);
      s.setAllowUniversalAccessFromFileURLs(true);
      s.setSupportZoom(false);
      s.setBuiltInZoomControls(false);
      s.setDisplayZoomControls(false);
      s.setMediaPlaybackRequiresUserGesture(false);
      s.setDomStorageEnabled(true);

      if (nw.setLayerType) {
        nw.setLayerType(android.view.View.LAYER_TYPE_HARDWARE, null as any);
      }

      // baseUrl must end with '/' for relative Three.js imports to resolve
      const baseUrl = 'file://' + dir + '/';
      nw.loadDataWithBaseURL(baseUrl, html, 'text/html', 'utf-8', null);

      this.loaded.add(nsWebView);
      console.log(`[WebGL] ✓ ${sceneName}`);
    } catch (e) {
      console.error(`[WebGL] Android load failed for ${sceneName}:`, e);
    }
  }

  private _loadIOS(nsWebView: any, filePath: string): void {
    try {
      (nsWebView as any).src = 'file://' + filePath;
      this.loaded.add(nsWebView);
    } catch (e) {
      console.error(`[WebGL] iOS load failed:`, e);
    }
  }

  /**
   * Pause or resume the scene's internal requestAnimationFrame loop.
   * This is the actual fix for background-tab WebGL lag: NativeScript's
   * TabView does not make document.hidden true for inactive tabs (the
   * WebView's page is simply moved off-screen, not suspended), so every
   * scene was rendering at full framerate forever regardless of which
   * tab was visible. Call this from each component's tab-activity
   * subscription alongside the existing timer gating.
   */
  setActive(nsWebView: any | null, active: boolean): void {
    if (!nsWebView) return;
    if (!this.loaded.has(nsWebView)) return;

    const js = `(function(){try{if(typeof window.setSceneActive==='function')` +
               `{window.setSceneActive(${active});}}catch(e){}})();`;

    try {
      if (isAndroid) {
        const nw = (nsWebView as any).android;
        if (!nw) return;
        nw.evaluateJavascript(js, null as any);
      } else if (isIOS) {
        (nsWebView as any).loadUrl?.(`javascript:${js}`);
      }
    } catch (_) {}
  }

  /**
   * Push live data into the running scene via window.updateScene(data).
   */
  pushData(nsWebView: any | null, data: Record<string, any>): void {
    if (!nsWebView) return;
    if (!this.loaded.has(nsWebView)) return; // scene not ready yet

    const json = JSON.stringify(data);
    const js   = `(function(){try{if(typeof window.updateScene==='function')` +
                 `{window.updateScene(${json});}}catch(e){}})();`;

    try {
      if (isAndroid) {
        const nw = (nsWebView as any).android;
        if (!nw) return;
        nw.evaluateJavascript(js, null as any);
      } else if (isIOS) {
        (nsWebView as any).loadUrl?.(`javascript:${js}`);
      }
    } catch (_) {}
  }
}
