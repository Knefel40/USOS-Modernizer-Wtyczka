(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PROFILE_ACTION = 'katalog2/osoby/pokazOsobe';
  const PROFILE_CLASS = 'usos-modernizer-profile-page';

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

  function syncPageClass() {
    const shouldApply = enabled && isStaffProfileRoute();
    document.documentElement.classList.toggle(PROFILE_CLASS, shouldApply);

    if (shouldApply) {
      const layout = document.querySelector('#layout-c22, .uwb-panels-layout');
      if (layout) layout.setAttribute('data-usos-modernizer-profile', 'true');
    } else {
      for (const element of document.querySelectorAll('[data-usos-modernizer-profile]')) {
        element.removeAttribute('data-usos-modernizer-profile');
      }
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
    queued = false;
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.staffProfile = { start, stop };
})();
