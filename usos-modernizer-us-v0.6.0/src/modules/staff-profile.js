(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PROFILE_ACTION = 'katalog2/osoby/pokazOsobe';
  const PROFILE_CLASS = 'usos-modernizer-profile-page';
  const SHADOW_STYLE_ID = 'usos-modernizer-profile-shadow-layout';

  let enabled = true;
  let active = false;
  let observer = null;
  let queued = false;

  function isStaffProfileRoute() {
    try {
      const url = new URL(location.href);
      const action = url.searchParams.get('_action') || url.searchParams.get('action') || '';
      return action === PROFILE_ACTION || action.endsWith(`/${PROFILE_ACTION}`);
    } catch (error) {
      return false;
    }
  }

  function syncMainPanelShadowLayout(shouldApply) {
    // USOS UŚ constrains the light-DOM profile through .main-panel-inner
    // inside main-panel's open Shadow DOM. A stylesheet in the document
    // cannot cross that boundary, so scope this small rule to the host.
    const host = document.querySelector('main-panel#main, main-panel');
    if (!host) return;

    if (!shouldApply) {
      host.removeAttribute('data-usos-modernizer-profile');
      host.shadowRoot?.getElementById(SHADOW_STYLE_ID)?.remove();
      return;
    }

    host.setAttribute('data-usos-modernizer-profile', 'true');
    if (!host.shadowRoot || host.shadowRoot.getElementById(SHADOW_STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = SHADOW_STYLE_ID;
    style.textContent = `
      :host([data-usos-modernizer-profile="true"]) {
        --main-panel-inner-width: 100%;
        --main-panel-padding-length: clamp(16px, 2vw, 32px);
      }
      :host([data-usos-modernizer-profile="true"]) .main-panel-inner,
      :host([data-usos-modernizer-profile="true"]) #main-panel-inner {
        box-sizing: border-box !important;
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;
        margin-inline: auto !important;
        padding-inline: clamp(16px, 2vw, 32px) !important;
      }
    `;
    host.shadowRoot.appendChild(style);
  }

  function syncPageClass() {
    const shouldApply = enabled && isStaffProfileRoute();
    document.documentElement.classList.toggle(PROFILE_CLASS, shouldApply);

    if (shouldApply) {
      const layout = document.querySelector('#layout-c22, .uwb-panels-layout');
      if (layout) layout.setAttribute('data-usos-modernizer-profile', 'true');
      syncMainPanelShadowLayout(true);
    } else {
      for (const element of document.querySelectorAll('[data-usos-modernizer-profile]')) {
        element.removeAttribute('data-usos-modernizer-profile');
      }
      syncMainPanelShadowLayout(false);
    }
  }

  function scheduleSync() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      syncPageClass();
    });
  }

  function start(settings = {}) {
    enabled = settings.redesignStaffProfiles !== false;
    if (!enabled) {
      stop();
      return;
    }

    if (!active) {
      active = true;
      observer = new MutationObserver(scheduleSync);
      if (document.documentElement) {
        observer.observe(document.documentElement, { childList: true, subtree: true });
      }
      window.addEventListener('popstate', scheduleSync);
      window.addEventListener('hashchange', scheduleSync);
    }

    syncPageClass();
  }

  function stop() {
    active = false;
    enabled = false;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    window.removeEventListener('popstate', scheduleSync);
    window.removeEventListener('hashchange', scheduleSync);
    document.documentElement.classList.remove(PROFILE_CLASS);
    for (const element of document.querySelectorAll('[data-usos-modernizer-profile]')) {
      element.removeAttribute('data-usos-modernizer-profile');
    }
    syncMainPanelShadowLayout(false);
    queued = false;
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.staffProfile = { start, stop };
})();
