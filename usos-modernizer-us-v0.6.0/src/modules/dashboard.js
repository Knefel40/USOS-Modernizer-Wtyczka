(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const HOME_ROOT_SELECTOR = '.local-home-table';
  const HOME_CLASS = 'usos-modernizer-home-page';
  const ROOT_MARKER = 'data-usos-modernizer-dashboard';
  const CARD_MARKER = 'data-usos-modernizer-home-card';
  const HEADING_MARKER = 'data-usos-modernizer-home-heading';
  const HERO_ID = 'usos-modernizer-home-hero';
  const SHADOW_STYLE_ID = 'usos-modernizer-dashboard-shadow-layout';

  const SECTION_RULES = [
    { key: 'surveys', test: (text) => /^ankiety(?:\s*\(\d+\))?$/.test(text) },
    { key: 'subscriptions', test: (text) => /^podpi[eę]cia$/.test(text) },
    { key: 'student-courses', test: (text) => /^zaj[eę]cia studenta$/.test(text) },
    { key: 'user-info', test: (text) => /^informacje o u[żz]ytkowniku$/.test(text) },
    { key: 'privacy', test: (text) => /^preferencje prywatno[śs]ci$/.test(text) },
    { key: 'usos-preferences', test: (text) => /^preferencje usosweb$/.test(text) },
    { key: 'catalog', test: (text) => /^katalog$/.test(text) },
    { key: 'plans', test: (text) => /^plany$/.test(text) },
    { key: 'week-current', test: (text) => /^plan zaj[eę]c\s*[-–:]\s*aktualny tydzie[nń]$/.test(text) },
    { key: 'week-next', test: (text) => /^plan zaj[eę]c\s*[-–:]\s*nast[eę]pny tydzie[nń]$/.test(text) }
  ];

  const SHADOW_LAYOUT_CSS = `
    :host([data-usos-modernizer-dashboard="true"]) {
      --main-panel-inner-width: 100%;
      --main-panel-padding-length: clamp(14px, 1.8vw, 28px);
    }

    :host([data-usos-modernizer-dashboard="true"]) .main-panel-inner,
    :host([data-usos-modernizer-dashboard="true"]) #main-panel-inner {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      margin-inline: auto !important;
      padding-inline: clamp(14px, 1.8vw, 28px) !important;
    }

    :host([data-usos-modernizer-dashboard="true"]) #layout-main-content {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
    }
  `;

  let enabled = true;
  let active = false;
  let observer = null;
  let queued = false;
  let currentRoot = null;
  let currentScope = null;

  function normalize(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function visible(element) {
    if (!element || !element.isConnected) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isStaffProfile() {
    try {
      const url = new URL(location.href);
      const action = url.searchParams.get('_action') || url.searchParams.get('action') || '';
      return action === 'katalog2/osoby/pokazOsobe' || action.endsWith('/katalog2/osoby/pokazOsobe');
    } catch {
      return false;
    }
  }

  function findHomeRoot() {
    if (isStaffProfile()) return null;
    const candidates = Array.from(document.querySelectorAll(HOME_ROOT_SELECTOR));
    return candidates.find((candidate) => visible(candidate) && candidate.textContent.trim().length > 40) || null;
  }

  function getRule(text) {
    return SECTION_RULES.find((rule) => rule.test(text)) || null;
  }

  function isHeadingCandidate(element) {
    if (!element || !element.textContent) return false;
    const text = normalize(element.innerText || element.textContent);
    if (!text || text.length > 100 || !getRule(text)) return false;

    // Prefer the smallest node that actually contains the heading text. This
    // avoids styling both a heading <span> and its wrapping <div> as headers.
    for (const child of element.children) {
      if (normalize(child.innerText || child.textContent) === text) return false;
    }
    return true;
  }

  function getKnownHeadingCount(element) {
    if (!element) return 0;
    const nodes = [element, ...Array.from(element.querySelectorAll('h1,h2,h3,h4,h5,strong,b,span,div,td,th,a,label'))];
    const matched = new Set();
    for (const node of nodes) {
      if (isHeadingCandidate(node)) matched.add(getRule(normalize(node.innerText || node.textContent))?.key);
    }
    matched.delete(undefined);
    return matched.size;
  }

  function findCardWrapper(heading, scope) {
    let candidate = heading;
    let best = heading;

    for (let depth = 0; depth < 6; depth += 1) {
      const parent = candidate.parentElement;
      if (!parent || parent === scope || parent === document.body || parent === document.documentElement) break;

      const siblings = Array.from(parent.children).filter((child) => !child.contains(heading));
      const hasBody = siblings.some((sibling) => {
        const bodyText = (sibling.innerText || sibling.textContent || '').trim();
        return bodyText.length > 0 || Boolean(sibling.querySelector('a,button,input,select,iframe,usos-frame'));
      });
      const rect = parent.getBoundingClientRect();
      const onlyOneSection = getKnownHeadingCount(parent) <= 1;

      if (hasBody && onlyOneSection && rect.width >= 150 && rect.height >= 35) {
        best = parent;
        break;
      }

      best = parent;
      candidate = parent;
    }

    return best !== scope ? best : heading;
  }

  function markSections(scope) {
    if (!scope) return new Map();
    const selector = 'h1,h2,h3,h4,h5,strong,b,span,div,td,th,a,label';
    const nodes = [scope, ...Array.from(scope.querySelectorAll(selector))];
    const cards = new Map();

    for (const node of nodes) {
      if (!isHeadingCandidate(node)) continue;
      const rule = getRule(normalize(node.innerText || node.textContent));
      if (!rule) continue;
      node.setAttribute(HEADING_MARKER, rule.key);
      const card = findCardWrapper(node, scope);
      if (card && card !== scope) {
        card.setAttribute(CARD_MARKER, rule.key);
        if (!cards.has(rule.key)) cards.set(rule.key, card);
      }
    }

    return cards;
  }


  function ensureHero(root) {
    const host = root.closest('.autoscroll') || root.parentElement;
    if (!host) return;

    let hero = host.querySelector(`#${HERO_ID}`);
    if (!hero) {
      hero = document.createElement('section');
      hero.id = HERO_ID;
      hero.className = 'um-home-hero';
      hero.setAttribute('aria-label', 'Pulpit studenta');
      hero.innerHTML = `
        <div class="um-home-hero-copy">
          <span class="um-home-eyebrow">UNIWERSYTET ŚLĄSKI · STREFA STUDENTA</span>
          <h1>Pulpit studenta</h1>
          <p>Najważniejsze informacje, zajęcia i skróty w jednym miejscu.</p>
        </div>
        <div class="um-home-hero-mark" aria-hidden="true"><span>UŚ</span><small>USOS<br>MODERNIZER</small></div>
      `;
      host.insertBefore(hero, host.firstChild);
    }
  }

  function applyDashboardMarkers(root) {
    root.setAttribute(ROOT_MARKER, 'true');
    document.documentElement.classList.add(HOME_CLASS);

    const scope = root.closest('.autoscroll') || root.parentElement || root;
    markSections(scope);
    ensureHero(root);

    const mainPanel = document.querySelector('main-panel#main, main-panel');
    if (mainPanel) {
      mainPanel.setAttribute('data-usos-modernizer-dashboard', 'true');
      if (mainPanel.shadowRoot && !mainPanel.shadowRoot.getElementById(SHADOW_STYLE_ID)) {
        const style = document.createElement('style');
        style.id = SHADOW_STYLE_ID;
        style.textContent = SHADOW_LAYOUT_CSS;
        mainPanel.shadowRoot.appendChild(style);
      }
    }

    currentRoot = root;
    currentScope = scope;
  }

  function removeDashboardMarkers() {
    document.documentElement.classList.remove(HOME_CLASS);
    for (const element of document.querySelectorAll(`[${ROOT_MARKER}], [${CARD_MARKER}], [${HEADING_MARKER}]`)) {
      element.removeAttribute(ROOT_MARKER);
      element.removeAttribute(CARD_MARKER);
      element.removeAttribute(HEADING_MARKER);
    }
    document.getElementById(HERO_ID)?.remove();

    const mainPanel = document.querySelector('main-panel#main, main-panel');
    if (mainPanel) {
      mainPanel.removeAttribute('data-usos-modernizer-dashboard');
      mainPanel.shadowRoot?.getElementById(SHADOW_STYLE_ID)?.remove();
    }

    currentRoot = null;
    currentScope = null;
  }

  function refresh() {
    queued = false;
    if (!active || !enabled) return;

    const root = findHomeRoot();
    if (!root) {
      if (currentRoot) removeDashboardMarkers();
      return;
    }

    if (root !== currentRoot || !root.hasAttribute(ROOT_MARKER)) {
      removeDashboardMarkers();
      applyDashboardMarkers(root);
      namespace.log('Aktywowano nowy pulpit studenta UŚ.');
    } else {
      // USOS can refresh dashboard panels without navigating away.
      markSections(currentScope || root);
      ensureHero(root);
    }
  }

  function scheduleRefresh() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(refresh);
  }

  function start(settings = {}) {
    enabled = settings.redesignDashboard !== false;
    if (!enabled) {
      stop();
      return;
    }

    if (!active) {
      active = true;
      observer = new MutationObserver(scheduleRefresh);
      if (document.documentElement) {
        observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
      }
      window.addEventListener('popstate', scheduleRefresh);
      window.addEventListener('hashchange', scheduleRefresh);
    }

    scheduleRefresh();
  }

  function stop() {
    active = false;
    enabled = false;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    window.removeEventListener('popstate', scheduleRefresh);
    window.removeEventListener('hashchange', scheduleRefresh);
    removeDashboardMarkers();
    queued = false;
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.dashboard = { start, stop };
})();
