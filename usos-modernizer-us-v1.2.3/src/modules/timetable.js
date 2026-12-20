(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const STYLE_MARKER = 'data-usos-modernizer-style';
  const REPAIRED_MARKER = 'data-usos-modernizer-repaired';
  const TIME_RANGE_MARKER = 'data-usos-modernizer-time-range';
  const TIME_ORIGINAL_MARKER = 'data-usos-modernizer-time-original';
  const PERSON_TITLE_MARKER = 'data-usos-modernizer-person-title';
  const FORMAT_SWITCHER_MARKER = 'data-usos-modernizer-format-switcher';
  const PROFILE_MINI_MARKER = 'data-usos-modernizer-profile-mini';
  const PROFILE_MINI_ANCHOR_MARKER = 'data-usos-modernizer-profile-mini-anchor';
  const PROFILE_AGENDA_MARKER = 'data-usos-modernizer-profile-agenda';
  const OBSERVER_OPTIONS = { childList: true, subtree: true, characterData: true };

  let active = false;
  let currentSettings = {
    repairTimetable: true,
    redesignTimetable: true,
    showTimeRange: true,
    redesignEntryDialog: true,
    showAcademicTitles: true
  };
  let scanQueued = false;
  let backgroundPrefetchLogged = false;
  let documentObserver = null;
  const shadowObservers = new Map();
  const formatSwitcherOriginalDisplay = new WeakMap();
  const profileMiniOriginalDisplay = new WeakMap();
  const profileMiniAgendaStates = new WeakMap();
  let observedRoots = new WeakSet();

  const LAYOUT_SHADOW_CSS = `
    :host {
      display: block !important;
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
    }

    #layout-container {
      display: block !important;
      box-sizing: border-box !important;
      width: min(96vw, 1800px) !important;
      max-width: 1800px !important;
      min-width: 0 !important;
      margin-left: auto !important;
      margin-right: auto !important;
      left: auto !important;
      right: auto !important;
      transform: none !important;
    }

    #layout-container > #wrapper {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
    }

    #layout-container > app-header,
    #layout-container > menu-top,
    #layout-container > main-panel {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
    }

    @media (max-width: 760px) {
      #layout-container {
        width: 100% !important;
        max-width: none !important;
      }
    }
  `;

  const ENTRY_SHADOW_CSS = `
    :host {
      box-sizing: border-box !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      gap: 7px !important;
      min-width: 0 !important;
      padding: 9px 11px !important;
      overflow: hidden !important;
      border: 1px solid rgba(148, 163, 184, .24) !important;
      border-left: 3px solid var(--um-course-accent, #8ba7ff) !important;
      border-radius: 12px !important;
      background: linear-gradient(145deg, #1b2940 0%, #131e31 100%) !important;
      color: #edf3ff !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, .18) !important;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
      text-align: left !important;
      transition: transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease !important;
    }

    :host(:hover) {
      z-index: 8 !important;
      transform: translateY(-2px) !important;
      border-color: rgba(139, 167, 255, .65) !important;
      box-shadow: 0 9px 22px rgba(0, 0, 0, .28) !important;
    }

    ::slotted([slot="info"]) {
      display: block !important;
      min-width: 0 !important;
      color: #e7eefb !important;
      font-size: 12px !important;
      font-weight: 650 !important;
      line-height: 1.38 !important;
      overflow-wrap: anywhere !important;
      word-break: normal !important;
    }

    ::slotted([slot="time"]) {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 5px !important;
      width: 100% !important;
      min-width: 0 !important;
      margin-top: auto !important;
      padding: 3px 0 0 !important;
      border: 0 !important;
      border-radius: 0 !important;
      background: transparent !important;
      color: #b7c8ff !important;
      font-size: 11px !important;
      font-weight: 800 !important;
      line-height: 1.25 !important;
      white-space: nowrap !important;
      font-variant-numeric: tabular-nums !important;
      letter-spacing: .01em !important;
    }

    /* The event details dialog is rendered inside the timetable-entry root. */
    ::slotted([slot="dialog-info"]),
    ::slotted([slot="dialog-event"]),
    ::slotted([slot="dialog-person"]),
    ::slotted([slot="dialog-place"]) {
      display: block !important;
      box-sizing: border-box !important;
      margin: 5px 0 !important;
      padding: 7px 10px !important;
      border: 1px solid rgba(148, 163, 184, .13) !important;
      border-radius: 9px !important;
      background: rgba(31, 47, 70, .72) !important;
      color: #dce7f8 !important;
      font-size: 12px !important;
      line-height: 1.5 !important;
      overflow-wrap: anywhere !important;
    }

    ::slotted([slot="dialog-info"]) { border-left: 3px solid #7da8ff !important; }
    ::slotted([slot="dialog-event"]) { border-left: 3px solid #45c7b5 !important; }
    ::slotted([slot="dialog-person"]) { border-left: 3px solid #b69aff !important; }
    ::slotted([slot="dialog-place"]) { border-left: 3px solid #e8b86d !important; }

    .um-academic-title {
      display: inline-flex !important;
      align-items: center !important;
      margin-right: 6px !important;
      padding: 2px 6px !important;
      border: 1px solid rgba(182, 154, 255, .38) !important;
      border-radius: 6px !important;
      background: rgba(112, 82, 176, .22) !important;
      color: #d8caff !important;
      font-size: 10px !important;
      font-weight: 800 !important;
      line-height: 1.35 !important;
      vertical-align: 1px !important;
      white-space: nowrap !important;
    }

    dialog,
    [role="dialog"],
    .dialog,
    .modal,
    .popup,
    [class*="dialog-content"],
    [class*="modal-content"],
    [class*="popup-content"] {
      box-sizing: border-box !important;
      color: #e8eef9 !important;
      background: #101a2b !important;
      border: 1px solid rgba(139, 167, 255, .28) !important;
      border-radius: 15px !important;
      box-shadow: 0 24px 70px rgba(0, 0, 0, .58) !important;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
    }

    dialog::backdrop,
    [role="dialog"]::backdrop {
      background: rgba(3, 8, 18, .72) !important;
      backdrop-filter: blur(4px) !important;
    }

    dialog > :first-child,
    [role="dialog"] > :first-child,
    .dialog > :first-child,
    .modal > :first-child,
    .popup > :first-child,
    [class*="dialog"][class*="title"],
    [class*="modal"][class*="title"],
    [class*="popup"][class*="title"],
    header,
    .dialog-header,
    .modal-header,
    .popup-header,
    [class*="dialog-header"],
    [class*="modal-header"],
    [class*="popup-header"] {
      color: #f3f6ff !important;
      background: linear-gradient(110deg, #263d62 0%, #182940 100%) !important;
      border-color: rgba(139, 167, 255, .22) !important;
    }

    dialog h1, dialog h2, dialog h3,
    [role="dialog"] h1, [role="dialog"] h2, [role="dialog"] h3,
    .dialog h1, .dialog h2, .modal h1, .modal h2 {
      color: #f3f6ff !important;
      font-weight: 750 !important;
      letter-spacing: -.01em !important;
    }

    dialog button,
    [role="dialog"] button,
    .dialog button,
    .modal button,
    .popup button {
      border: 1px solid rgba(139, 167, 255, .28) !important;
      border-radius: 8px !important;
      color: #eaf0ff !important;
      background: #253b5d !important;
    }

    dialog button:hover,
    [role="dialog"] button:hover,
    .dialog button:hover,
    .modal button:hover,
    .popup button:hover {
      background: #34527e !important;
    }
  `;

  const ENTRY_DIALOG_CSS_START = ENTRY_SHADOW_CSS.indexOf('    /* The event details dialog is rendered inside the timetable-entry root. */');
  const ENTRY_SHADOW_BASE_CSS = ENTRY_SHADOW_CSS.slice(0, ENTRY_DIALOG_CSS_START);
  const ENTRY_DIALOG_CSS = ENTRY_SHADOW_CSS.slice(ENTRY_DIALOG_CSS_START);

  const DAY_SHADOW_CSS = `
    :host {
      box-sizing: border-box !important;
      min-width: 0 !important;
      color-scheme: dark !important;
      color: #e5edf9 !important;
      background: #101b2c !important;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
    }
    :host :where(div, section, article, table, tbody, tr, td, th) {
      border-color: rgba(139, 167, 255, .16) !important;
    }
  `;

  const TIMETABLE_SHADOW_CSS = `
    :host {
      /* Preserve the component's native display:grid layout. */
      width: 100% !important;
      min-width: 760px !important;
      max-width: none !important;
      color-scheme: dark !important;
      color: #e5edf9 !important;
      background: #0d1726 !important;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
    }

    timetable-day {
      box-sizing: border-box !important;
      min-width: 0 !important;
    }

    timetable-entry {
      box-sizing: border-box !important;
      min-width: 0 !important;
    }
  `;

  const PROFILE_PREVIEW_TIMETABLE_SHADOW_CSS = `
    :host {
      box-sizing: border-box !important;
      display: block !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      overflow: hidden !important;
      color-scheme: dark !important;
      color: #dce7f8 !important;
      background: #0f1b2b !important;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
    }

    timetable-day,
    timetable-entry {
      box-sizing: border-box !important;
      min-width: 0 !important;
      max-width: 100% !important;
    }
  `;

  const HOME_PREVIEW_TIMETABLE_SHADOW_CSS = `
    :host {
      box-sizing: border-box !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      color-scheme: dark !important;
      color: #dce7f8 !important;
      background: #0f1b2b !important;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
    }

    timetable-day,
    timetable-entry {
      box-sizing: border-box !important;
      min-width: 0 !important;
      max-width: 100% !important;
    }
  `;

  const HOME_PREVIEW_ENTRY_SHADOW_CSS = `
    :host {
      box-sizing: border-box !important;
      min-width: 0 !important;
      max-width: 100% !important;
      overflow: hidden !important;
    }
  `;

  const MAIN_PANEL_SHADOW_CSS = `
    :host {
      display: block !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
    }

    #layout-main-content {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      padding: clamp(16px, 2vw, 30px) !important;
    }

    #layout-main-content .usos-ui {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
    }

    #layout-main-content .timetable-wrapper {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      padding: clamp(10px, 1.25vw, 18px) !important;
      border: 1px solid rgba(148, 163, 184, .18) !important;
      border-radius: 18px !important;
      background: linear-gradient(160deg, #111b2c 0%, #0d1625 100%) !important;
      box-shadow: 0 12px 32px rgba(0, 0, 0, .16) !important;
    }

    #layout-main-content .timetable-wrapper usos-timetable {
      /* Do not override display: grid from the original USOS component. */
      width: 100% !important;
      min-width: 760px !important;
      max-width: none !important;
    }

    #layout-main-content .timetable-wrapper button,
    #layout-main-content .timetable-wrapper a {
      border-radius: 8px;
      transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
    }

    #layout-main-content .timetable-wrapper button:focus-visible,
    #layout-main-content .timetable-wrapper a:focus-visible {
      outline: 2px solid #8ba7ff !important;
      outline-offset: 3px !important;
    }

    @media (max-width: 760px) {
      #layout-main-content { padding: 10px !important; }
      #layout-main-content .timetable-wrapper {
        padding: 8px !important;
        border-radius: 12px !important;
        overflow-x: auto !important;
      }
    }
  `;

  function allElementsDeep(root) {
    const found = [];
    const roots = [root];
    const seenRoots = new Set();

    while (roots.length) {
      const currentRoot = roots.pop();
      if (!currentRoot || seenRoots.has(currentRoot) || !currentRoot.querySelectorAll) continue;
      seenRoots.add(currentRoot);

      let elements = [];
      try {
        elements = Array.from(currentRoot.querySelectorAll('*'));
      } catch (error) {
        namespace.warn('Nie udało się przeszukać fragmentu DOM:', error);
      }

      for (const element of elements) {
        found.push(element);
        if (element.shadowRoot) roots.push(element.shadowRoot);
      }
    }

    return found;
  }

  function queryDeep(root, selector) {
    const matches = allElementsDeep(root).filter((element) => {
      try { return element.matches(selector); } catch { return false; }
    });
    // querySelectorAll() excludes the root itself. A slotted person element
    // can itself be the anchor (<a slot="dialog-person">Name</a>), so include it.
    if (root && root.nodeType === 1 && typeof root.matches === 'function') {
      try {
        if (root.matches(selector)) matches.unshift(root);
      } catch { /* Invalid selector: descendants above already handled safely. */ }
    }
    return matches;
  }

  function normalizeUiText(value) {
    return String(value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function hideTimetableFormatSwitchers() {
    // The full timetable page lets users switch to legacy HTML and image
    // renderers. Those views are not supported by the redesigned timetable
    // and can expose the HTML markup as visible text. Keep the native format
    // picker out of the redesigned view; users can disable this module in the
    // extension popup to return to the original USOS controls.
    const wrappers = queryDeep(document, '.timetable-wrapper')
      .filter((wrapper) => !wrapper.closest?.('.local-home-table'));

    for (const wrapper of wrappers) {
      const candidates = [wrapper, ...allElementsDeep(wrapper)]
        .map((element) => ({
          element,
          text: normalizeUiText(element.textContent)
        }))
        .filter(({ element, text }) => element !== wrapper
          && !element.matches?.('#layout-main-content, .timetable-wrapper, main-panel, usos-layout')
          && !queryDeep(element, 'table, usos-timetable').length
          && text.length > 0 && text.length <= 240
          && /pokaż\s+plan\s+w\s+formacie\s*:/i.test(text)
          && /(?:\bHTML\s*\(\s*(?:stary|nowy)\s*\)|\bobrazek\b)/i.test(text));

      // Pick the smallest element containing both the label and its format
      // choices, rather than hiding the timetable wrapper or the whole form.
      candidates.sort((a, b) => {
        if (a.text.length !== b.text.length) return a.text.length - b.text.length;
        return allElementsDeep(a.element).length - allElementsDeep(b.element).length;
      });

      const target = candidates[0]?.element;
      if (!target || target.hasAttribute(FORMAT_SWITCHER_MARKER)) continue;

      formatSwitcherOriginalDisplay.set(target, {
        value: target.style.getPropertyValue('display'),
        priority: target.style.getPropertyPriority('display')
      });
      target.style.setProperty('display', 'none', 'important');
      target.setAttribute(FORMAT_SWITCHER_MARKER, 'true');
    }
  }

  function restoreTimetableFormatSwitchers() {
    for (const element of queryDeep(document, `[${FORMAT_SWITCHER_MARKER}]`)) {
      const original = formatSwitcherOriginalDisplay.get(element);
      if (original?.value) element.style.setProperty('display', original.value, original.priority);
      else element.style.removeProperty('display');
      element.removeAttribute(FORMAT_SWITCHER_MARKER);
      formatSwitcherOriginalDisplay.delete(element);
    }
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return;
    const observer = new MutationObserver(() => scheduleScan());
    try {
      observer.observe(root, OBSERVER_OPTIONS);
      observedRoots.add(root);
      shadowObservers.set(root, observer);
    } catch (error) {
      namespace.warn('Nie udało się obserwować fragmentu DOM:', error);
    }
  }

  function observeOpenShadowRoots() {
    for (const element of allElementsDeep(document)) {
      if (element.shadowRoot) observeRoot(element.shadowRoot);
    }
  }

  function addStyle(root, styleName, cssText) {
    if (!root || !root.querySelector) return;
    const existing = root.querySelector(`style[${STYLE_MARKER}="${styleName}"]`);
    if (existing) {
      if (existing.textContent !== cssText) existing.textContent = cssText;
      return;
    }
    const style = document.createElement('style');
    style.setAttribute(STYLE_MARKER, styleName);
    style.textContent = cssText;
    root.appendChild(style);
  }

  function removeShadowStyles() {
    for (const style of queryDeep(document, `style[${STYLE_MARKER}]`)) style.remove();
  }

  function updateTimetablePageClass() {
    // Mini timetable previews on the student dashboard and staff profiles are
    // not full timetable pages. They must not activate the full-page layout.
    const hasTimetable = queryDeep(document, '.timetable-wrapper usos-timetable').length > 0;
    const shouldRedesign = currentSettings.redesignTimetable && hasTimetable;
    document.documentElement.classList.toggle('usos-modernizer-timetable-page', shouldRedesign);
    return shouldRedesign;
  }

  function applyShadowStyles() {
    if (!currentSettings.redesignTimetable && !currentSettings.redesignEntryDialog) {
      removeShadowStyles();
      return;
    }

    if (!currentSettings.redesignTimetable) {
      for (const style of queryDeep(document, `style[${STYLE_MARKER}="usos-layout"], style[${STYLE_MARKER}="main-panel"], style[${STYLE_MARKER}="timetable-day"], style[${STYLE_MARKER}="usos-timetable"]`)) {
        style.remove();
      }
    }

    for (const element of allElementsDeep(document)) {
      if (!element.shadowRoot) continue;
      const tagName = element.tagName.toLowerCase();
      const isHomePreview = Boolean(element.closest?.('.local-home-table'));
      const isStaffMiniPreview = tagName === 'usos-timetable' && element.hasAttribute('mini') && isStaffProfileRoute();
      if (currentSettings.redesignTimetable && tagName === 'usos-layout') {
        addStyle(element.shadowRoot, 'usos-layout', LAYOUT_SHADOW_CSS);
      } else if (currentSettings.redesignTimetable && tagName === 'main-panel') {
        addStyle(element.shadowRoot, 'main-panel', MAIN_PANEL_SHADOW_CSS);
      } else if (tagName === 'timetable-entry') {
        const entryBaseCss = currentSettings.redesignTimetable
          ? (isHomePreview ? HOME_PREVIEW_ENTRY_SHADOW_CSS : ENTRY_SHADOW_BASE_CSS)
          : '';
        const css = entryBaseCss + (currentSettings.redesignEntryDialog ? ENTRY_DIALOG_CSS : '');
        const existing = element.shadowRoot.querySelector(`style[${STYLE_MARKER}="timetable-entry"]`);
        if (css) addStyle(element.shadowRoot, 'timetable-entry', css);
        else if (existing) existing.remove();
      } else if (currentSettings.redesignTimetable && tagName === 'timetable-day') {
        addStyle(element.shadowRoot, 'timetable-day', DAY_SHADOW_CSS);
      } else if (currentSettings.redesignTimetable && tagName === 'usos-timetable') {
        const timetableCss = isStaffMiniPreview
          ? PROFILE_PREVIEW_TIMETABLE_SHADOW_CSS
          : (isHomePreview ? HOME_PREVIEW_TIMETABLE_SHADOW_CSS : TIMETABLE_SHADOW_CSS);
        addStyle(element.shadowRoot, 'usos-timetable', timetableCss);
      }
    }
  }

  function courseAccent(value) {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0;
    return `hsl(${Math.abs(hash) % 360} 78% 72%)`;
  }

  function applyCourseAccents() {
    for (const entry of queryDeep(document, 'timetable-entry')) {
      // Tiny dashboard previews retain their compact native appearance.
      if (entry.closest?.('.local-home-table')) continue;
      const label = (entry.getAttribute('name') || entry.textContent || 'zajęcia').trim();
      entry.style.setProperty('--um-course-accent', courseAccent(label));
      entry.setAttribute('data-usos-modernizer-card', 'true');
    }
  }

  function removeCourseAccents() {
    for (const entry of queryDeep(document, 'timetable-entry[data-usos-modernizer-card="true"]')) {
      entry.style.removeProperty('--um-course-accent');
      entry.removeAttribute('data-usos-modernizer-card');
    }
  }

  function decodeBasicEntities(value) {
    return String(value || '')
      .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'").replace(/&amp;/gi, '&');
  }

  function stripTags(value) {
    return String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function extractAttribute(markup, attributeName) {
    const escapedName = attributeName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = markup.match(new RegExp(`${escapedName}\\s*=\\s*(["'])(.*?)\\1`, 'i'));
    return match ? match[2] : '';
  }

  function findClockTimes(value) {
    return Array.from(String(value || '').matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g))
      .map((match) => `${match[1].padStart(2, '0')}:${match[2]}`);
  }

  function extractTime(value) {
    const matches = findClockTimes(value);
    return matches.length ? matches[matches.length - 1] : '';
  }

  function parseGridLineTime(value) {
    const match = String(value || '').match(/\bg(\d{3,4})\b/i);
    if (!match) return '';
    const digits = match[1].padStart(4, '0');
    const hours = Number(digits.slice(0, 2));
    const minutes = Number(digits.slice(2));
    if (hours > 23 || minutes > 59) return '';
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  function addMinutes(clock, minutesToAdd) {
    const match = String(clock || '').match(/^(\d{2}):(\d{2})$/);
    if (!match) return '';
    const total = (Number(match[1]) * 60 + Number(match[2]) + minutesToAdd) % (24 * 60);
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }

  function extractEntryTimeRange(entry, timeSlot) {
    const eventSlot = queryDeep(entry, '[slot="dialog-event"]')[0];
    const eventTimes = findClockTimes(eventSlot?.textContent || '');
    if (eventTimes.length >= 2) {
      return { start: eventTimes[eventTimes.length - 2], end: eventTimes[eventTimes.length - 1] };
    }

    const styleText = entry.getAttribute('style') || '';
    const startValue = entry.style?.gridRowStart || (styleText.match(/grid-row-start\s*:\s*([^;]+)/i) || [])[1] || '';
    const endValue = entry.style?.gridRowEnd || (styleText.match(/grid-row-end\s*:\s*([^;]+)/i) || [])[1] || '';
    const gridStart = parseGridLineTime(startValue);
    const gridEnd = parseGridLineTime(endValue);
    if (gridStart && gridEnd) return { start: gridStart, end: gridEnd };

    const visibleStart = extractTime(timeSlot?.textContent || '');
    if (visibleStart) return { start: visibleStart, end: addMinutes(visibleStart, 90) };
    return null;
  }

  function isStaffProfileRoute() {
    try {
      const url = new URL(location.href);
      const action = url.searchParams.get('_action') || url.searchParams.get('action') || '';
      return action === 'katalog2/osoby/pokazOsobe' || action.endsWith('/katalog2/osoby/pokazOsobe');
    } catch {
      return false;
    }
  }

  function composedContains(ancestor, node) {
    let current = node;
    while (current) {
      if (current === ancestor) return true;
      if (current.assignedSlot) current = current.assignedSlot;
      else if (current.parentNode) current = current.parentNode;
      else current = current.getRootNode?.().host || null;
    }
    return false;
  }

  function getProfileSlotText(entry, slotName) {
    const slot = queryDeep(entry, `[slot="${slotName}"]`)[0];
    return normalizeUiText(slot?.innerText || slot?.textContent || '');
  }

  function normalizeDayText(value) {
    return normalizeUiText(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  const PROFILE_WEEKDAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
  const PROFILE_WEEKDAY_ALIASES = [
    ['poniedzialek', 'pn'], ['wtorek', 'wt'], ['sroda', 'sr'],
    ['czwartek', 'cz'], ['piatek', 'pt'], ['sobota', 'sb'], ['niedziela', 'nd']
  ];

  function getProfileDayLabel(day, index) {
    // Never inspect the day's rendered text or its shadow-root text here:
    // timetable entries (and their hidden metadata) are descendants of the
    // day component and can contain arbitrary letter pairs such as "pt".
    // Substring matching therefore misidentified every column as Friday.
    const dateValue = day.getAttribute('date') || day.getAttribute('data-date') || day.getAttribute('datetime');
    if (dateValue && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
      const date = new Date(`${dateValue.slice(0, 10)}T12:00:00`);
      if (!Number.isNaN(date.getTime())) return PROFILE_WEEKDAYS[(date.getDay() + 6) % 7];
    }

    const values = [
      day.getAttribute('aria-label'), day.getAttribute('title'), day.getAttribute('name'),
      day.getAttribute('day'), day.getAttribute('data-day'), day.getAttribute('data-weekday')
    ].filter(Boolean).join(' ');
    const normalized = normalizeDayText(values);
    for (let i = 0; i < PROFILE_WEEKDAY_ALIASES.length; i += 1) {
      for (const alias of PROFILE_WEEKDAY_ALIASES[i]) {
        // Match a whole label/token only. In particular, do not match "pt"
        // inside unrelated words found in course or lecturer metadata.
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`(?:^|[^a-z])${escaped}(?:$|[^a-z])`, 'i').test(normalized)) {
          return PROFILE_WEEKDAYS[i];
        }
      }
    }

    // The mini timetable's columns are rendered Monday-to-Friday in DOM order.
    // This is the reliable fallback for the UŚ profile component, whose day
    // elements often do not expose weekday attributes.
    return PROFILE_WEEKDAYS[index] || `Dzień ${index + 1}`;
  }

  function profileEntryTitle(entry) {
    const candidates = [
      getProfileSlotText(entry, 'info'),
      getProfileSlotText(entry, 'dialog-info'),
      getProfileSlotText(entry, 'dialog-event'),
      entry.getAttribute('aria-label'), entry.getAttribute('title'), entry.getAttribute('name')
    ].filter(Boolean).map((value) => value.replace(/\s+/g, ' ').trim());

    const useful = candidates.filter((value) => {
      if (value.length < 4 || value.length > 180) return false;
      if (/^(?:w|c|cw|wyklad|cwiczenia|lab|lektorat|lekt|sem|seminarium)$/i.test(value)) return false;
      if (/^\d{1,2}:\d{2}(?:\s*[-–]\s*\d{1,2}:\d{2})?$/.test(value)) return false;
      return /[a-ząćęłńóśźż]{3,}/i.test(value);
    });
    return useful.sort((a, b) => b.length - a.length)[0] || 'Zajęcia';
  }

  function profileEntryKind(entry) {
    const signal = `${entry.getAttribute('name') || ''} ${getProfileSlotText(entry, 'info')}`.trim().toLowerCase();
    if (/\b(w|wyk|wyklad|wykład)\b/.test(signal)) return 'Wykład';
    if (/\b(c|cw|cwiczenia|ćwiczenia)\b/.test(signal)) return 'Ćwiczenia';
    if (/\b(l|lab|laboratorium)\b/.test(signal)) return 'Laboratorium';
    if (/\b(lekt|lektorat)\b/.test(signal)) return 'Lektorat';
    if (/\b(s|sem|seminarium)\b/.test(signal)) return 'Seminarium';
    return '';
  }

  function profileEntryTime(entry) {
    const timeSlot = queryDeep(entry, '[slot="time"]')[0];
    const range = extractEntryTimeRange(entry, timeSlot);
    if (range) return `${range.start}–${range.end}`;
    const times = findClockTimes(timeSlot?.textContent || '');
    return times.length ? times.join('–') : 'Godzina według planu';
  }

  function buildProfileWeekData(host) {
    const days = queryDeep(document, 'timetable-day').filter((day) => composedContains(host, day));
    const entries = queryDeep(document, 'timetable-entry').filter((entry) => composedContains(host, entry));
    if (!entries.length) return null;

    const weekDays = days.map((day, index) => ({
      element: day,
      label: getProfileDayLabel(day, index),
      entries: []
    }));

    for (const entry of entries) {
      const item = {
        element: entry,
        title: profileEntryTitle(entry),
        kind: profileEntryKind(entry),
        time: profileEntryTime(entry),
        details: getProfileSlotText(entry, 'dialog-place')
      };
      let day = weekDays.find((candidate) => composedContains(candidate.element, entry));
      if (!day && weekDays.length) {
        const columnValue = entry.style?.gridColumnStart || (entry.getAttribute('style') || '').match(/grid-column-start\s*:\s*([^;]+)/i)?.[1] || '';
        const columnNumber = Number.parseInt(String(columnValue).replace(/[^0-9]/g, ''), 10);
        day = weekDays[Math.max(0, Math.min(weekDays.length - 1, (Number.isFinite(columnNumber) ? columnNumber - 1 : 0)))];
      }
      if (!day) {
        const index = Math.max(0, Number.parseInt(entry.style?.gridColumnStart || '1', 10) - 1 || 0);
        if (!weekDays[index]) weekDays[index] = { element: null, label: PROFILE_WEEKDAYS[index] || `Dzień ${index + 1}`, entries: [] };
        day = weekDays[index];
      }
      day.entries.push(item);
    }

    for (const day of weekDays) {
      day.entries.sort((a, b) => a.time.localeCompare(b.time, 'pl'));
    }
    return {
      days: weekDays,
      count: entries.length
    };
  }

  function createProfileAgenda(week, host, fullPlanHref = '') {
    const agenda = document.createElement('section');
    agenda.className = 'um-profile-week-agenda';
    agenda.setAttribute(PROFILE_AGENDA_MARKER, 'true');
    agenda.setAttribute('data-usos-modernizer-privacy-exempt', 'true');
    agenda.setAttribute('aria-label', 'Tygodniowy plan zajęć pracownika');

    const toolbar = document.createElement('div');
    toolbar.className = 'um-profile-week-agenda-toolbar';
    const title = document.createElement('span');
    title.className = 'um-profile-week-agenda-label';
    title.textContent = 'Plan tygodniowy';
    const count = document.createElement('span');
    count.className = 'um-profile-week-agenda-count';
    const lastTwo = week.count % 100;
    const lastDigit = week.count % 10;
    const countWord = week.count === 1 ? 'zajęcie'
      : (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'zajęcia' : 'zajęć');
    count.textContent = `${week.count} ${countWord}`;
    toolbar.append(title, count);
    if (fullPlanHref) {
      try {
        const fullPlanLink = document.createElement('a');
        fullPlanLink.className = 'um-profile-week-agenda-full-link';
        fullPlanLink.href = fullPlanHref;
        fullPlanLink.textContent = 'Pełny plan';
        toolbar.appendChild(fullPlanLink);
      } catch { /* Keep the agenda available if the source link is malformed. */ }
    }
    agenda.appendChild(toolbar);

    const daysContainer = document.createElement('div');
    daysContainer.className = 'um-profile-week-agenda-days';
    for (const day of week.days) {
      const dayCard = document.createElement('section');
      dayCard.className = 'um-profile-week-agenda-day';
      const heading = document.createElement('h3');
      heading.className = 'um-profile-week-agenda-day-title';
      heading.textContent = day.label;
      dayCard.appendChild(heading);

      const events = document.createElement('div');
      events.className = 'um-profile-week-agenda-events';
      if (!day.entries.length) {
        const empty = document.createElement('span');
        empty.className = 'um-profile-week-agenda-empty';
        empty.textContent = 'Brak zajęć';
        events.appendChild(empty);
      }

      for (const item of day.entries) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'um-profile-week-agenda-event';
        button.title = `${item.title} · ${item.time}`;
        button.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          try { item.element.click(); } catch { /* The weekly preview remains useful if USOS cannot open the source item. */ }
        });
        const head = document.createElement('span');
        head.className = 'um-profile-week-agenda-event-head';
        const time = document.createElement('span');
        time.className = 'um-profile-week-agenda-event-time';
        time.textContent = item.time;
        head.appendChild(time);
        const eventTitle = document.createElement('span');
        eventTitle.className = 'um-profile-week-agenda-event-title';
        const hasCourseTitle = item.title && item.title !== 'Zajęcia';
        const primaryLabel = hasCourseTitle ? item.title : (item.kind || 'Zajęcia');
        eventTitle.textContent = primaryLabel;
        if (item.kind && hasCourseTitle) {
          const kind = document.createElement('span');
          kind.className = 'um-profile-week-agenda-event-kind';
          kind.textContent = item.kind;
          head.appendChild(kind);
        }
        button.append(head, eventTitle);
        if (item.details) {
          const details = document.createElement('span');
          details.className = 'um-profile-week-agenda-event-details';
          details.textContent = item.details;
          button.appendChild(details);
        }
        events.appendChild(button);
      }
      dayCard.appendChild(events);
      daysContainer.appendChild(dayCard);
    }
    agenda.appendChild(daysContainer);
    return agenda;
  }

  function restoreProfileMiniTimetables() {
    for (const host of queryDeep(document, `usos-timetable[${PROFILE_MINI_MARKER}]`)) {
      const state = profileMiniAgendaStates.get(host);
      state?.agenda?.remove();
      const original = profileMiniOriginalDisplay.get(host);
      if (original?.element) {
        if (original.value) original.element.style.setProperty('display', original.value, original.priority);
        else original.element.style.removeProperty('display');
        original.element.removeAttribute(PROFILE_MINI_ANCHOR_MARKER);
        profileMiniOriginalDisplay.delete(host);
      }
      host.removeAttribute(PROFILE_MINI_MARKER);
      profileMiniAgendaStates.delete(host);
    }
    for (const agenda of document.querySelectorAll(`.um-profile-week-agenda[${PROFILE_AGENDA_MARKER}]`)) agenda.remove();
  }

  function renderProfileMiniTimetables() {
    if (!currentSettings.redesignTimetable || !currentSettings.redesignStaffProfiles || !isStaffProfileRoute()) {
      restoreProfileMiniTimetables();
      return;
    }

    const hosts = queryDeep(document, 'usos-timetable[mini]');
    const activeHosts = new Set(hosts);
    for (const oldHost of queryDeep(document, `usos-timetable[${PROFILE_MINI_MARKER}]`)) {
      if (!activeHosts.has(oldHost)) {
        const state = profileMiniAgendaStates.get(oldHost);
        state?.agenda?.remove();
        const original = profileMiniOriginalDisplay.get(oldHost);
        if (original?.element) {
          if (original.value) original.element.style.setProperty('display', original.value, original.priority);
          else original.element.style.removeProperty('display');
          original.element.removeAttribute(PROFILE_MINI_ANCHOR_MARKER);
          profileMiniOriginalDisplay.delete(oldHost);
        }
        oldHost.removeAttribute(PROFILE_MINI_MARKER);
        profileMiniAgendaStates.delete(oldHost);
      }
    }

    for (const host of hosts) {
      const week = buildProfileWeekData(host);
      if (!week) continue;

      // The USOS mini timetable is wrapped in a link. Hiding only the custom
      // element leaves its host/link layout visible in some Chromium builds,
      // which is why the old miniature grid appeared above the new agenda.
      // Hide the wrapper itself and keep its destination as a separate link.
      const anchor = host.closest('a');
      const reference = anchor || host;
      const parent = reference.parentElement;
      if (!parent) continue;
      const signature = week.days.map((day) => `${day.label}:${day.entries.map((entry) => `${entry.time}/${entry.title}/${entry.kind}/${entry.details}`).join('|')}`).join('||');
      const state = profileMiniAgendaStates.get(host);
      if (state?.agenda?.isConnected && state.signature === signature && state.reference === reference) {
        if (!profileMiniOriginalDisplay.has(host)) {
          profileMiniOriginalDisplay.set(host, {
            element: reference,
            value: reference.style.getPropertyValue('display'),
            priority: reference.style.getPropertyPriority('display')
          });
        }
        reference.style.setProperty('display', 'none', 'important');
        reference.setAttribute(PROFILE_MINI_ANCHOR_MARKER, 'true');
        if (!host.hasAttribute(PROFILE_MINI_MARKER)) host.setAttribute(PROFILE_MINI_MARKER, 'true');
        continue;
      }

      const agenda = createProfileAgenda(week, host, anchor?.href || '');
      const previousAgenda = state?.agenda;
      parent.insertBefore(agenda, reference.nextSibling);
      previousAgenda?.remove();

      if (!profileMiniOriginalDisplay.has(host)) {
        profileMiniOriginalDisplay.set(host, {
          element: reference,
          value: reference.style.getPropertyValue('display'),
          priority: reference.style.getPropertyPriority('display')
        });
      }
      reference.style.setProperty('display', 'none', 'important');
      reference.setAttribute(PROFILE_MINI_ANCHOR_MARKER, 'true');
      host.setAttribute(PROFILE_MINI_MARKER, 'true');
      profileMiniAgendaStates.set(host, { agenda, signature, reference });
    }
  }

  function createFrequencyMarkup(rawMarkup, timeRange) {
    const markup = decodeBasicEntities(rawMarkup);
    const title = extractAttribute(markup, 'title');
    const screenReaderMatch = markup.match(/class\s*=\s*(["'])[^"']*screen-reader-only[^"']*\1[^>]*>([\s\S]*?)<\/span>/i);
    const screenReaderText = screenReaderMatch ? stripTags(screenReaderMatch[2]) : '';
    const frequency = title || screenReaderText || 'Informacja o cykliczności zajęć';
    const time = timeRange ? `${timeRange.start}–${timeRange.end}` : extractTime(markup);
    const iconUrl = extractAttribute(markup, 'icon-url') || 'https://usosweb.us.edu.pl/img/plany/two.svg';

    const wrapper = document.createElement('span');
    wrapper.title = frequency;
    const accessibleText = document.createElement('span');
    accessibleText.className = 'screen-reader-only';
    accessibleText.textContent = screenReaderText || frequency;
    wrapper.appendChild(accessibleText);

    const notice = document.createElement('span');
    notice.className = 'notice';
    notice.setAttribute('aria-hidden', 'true');
    const icon = document.createElement('usos-icon');
    icon.setAttribute('icon-url', iconUrl);
    icon.setAttribute('aria-hidden', 'true');
    icon.className = 'notice';
    notice.appendChild(icon);
    wrapper.appendChild(notice);

    if (time) wrapper.appendChild(document.createTextNode(time));
    return wrapper;
  }

  function repairMalformedTimeSlots() {
    let repaired = 0;
    for (const entry of queryDeep(document, 'timetable-entry')) {
      for (const timeSlot of queryDeep(entry, '[slot="time"]')) {
        if (timeSlot.hasAttribute(REPAIRED_MARKER)) continue;
        const rawText = (timeSlot.textContent || '').trim();
        const looksLikeHtmlText = /<\/?(?:span|usos-icon)\b/i.test(rawText) || /&lt;\/?(?:span|usos-icon)\b/i.test(rawText);
        if (!looksLikeHtmlText) continue;
        const markup = decodeBasicEntities(rawText);
        if (!/screen-reader-only|icon-url|title\s*=/i.test(markup)) continue;
        const replacement = createFrequencyMarkup(rawText, null);
        if (!replacement.textContent.trim() && !replacement.title) continue;
        timeSlot.replaceChildren(replacement);
        timeSlot.setAttribute(REPAIRED_MARKER, 'true');
        repaired += 1;
      }
    }
    if (repaired) namespace.log(`Naprawiono ${repaired} błędnych elementów planu zajęć.`);
  }

  function replaceLastClockText(timeSlot, replacement) {
    const walker = document.createTreeWalker(timeSlot, NodeFilter.SHOW_TEXT);
    const clockPattern = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
    let node;
    let candidate = null;
    while ((node = walker.nextNode())) {
      clockPattern.lastIndex = 0;
      if (clockPattern.test(node.nodeValue || '')) candidate = node;
    }
    if (candidate) {
      clockPattern.lastIndex = 0;
      const matches = Array.from((candidate.nodeValue || '').matchAll(clockPattern));
      if (matches.length) {
        const last = matches[matches.length - 1];
        const start = last.index;
        candidate.nodeValue = `${candidate.nodeValue.slice(0, start)}${replacement}${candidate.nodeValue.slice(start + last[0].length)}`;
        return true;
      }
    }
    return false;
  }

  function applyTimeRanges() {
    let changed = 0;
    for (const entry of queryDeep(document, 'timetable-entry')) {
      for (const timeSlot of queryDeep(entry, '[slot="time"]')) {
        const range = extractEntryTimeRange(entry, timeSlot);
        if (!range) continue;
        const label = `${range.start}–${range.end}`;
        if (timeSlot.getAttribute(TIME_RANGE_MARKER) === label) continue;

        if (!timeSlot.hasAttribute(TIME_ORIGINAL_MARKER)) {
          timeSlot.setAttribute(TIME_ORIGINAL_MARKER, timeSlot.innerHTML);
        }

        const text = (timeSlot.textContent || '').trim();
        const looksLikeHtmlText = /<\/?(?:span|usos-icon)\b/i.test(text) || /&lt;\/?(?:span|usos-icon)\b/i.test(text);
        if (looksLikeHtmlText && currentSettings.repairTimetable) {
          timeSlot.replaceChildren(createFrequencyMarkup(text, range));
          timeSlot.setAttribute(REPAIRED_MARKER, 'true');
        } else if (!replaceLastClockText(timeSlot, label)) {
          const timeLabel = document.createElement('span');
          timeLabel.textContent = label;
          timeSlot.appendChild(timeLabel);
        }

        timeSlot.setAttribute(TIME_RANGE_MARKER, label);
        changed += 1;
      }
    }
    if (changed) namespace.log(`Wyświetlono pełny przedział godzin w ${changed} kartach zajęć.`);
  }

  function restoreTimeRanges() {
    for (const timeSlot of queryDeep(document, `[${TIME_ORIGINAL_MARKER}]`)) {
      const original = timeSlot.getAttribute(TIME_ORIGINAL_MARKER);
      if (original !== null) timeSlot.innerHTML = original;
      timeSlot.removeAttribute(TIME_ORIGINAL_MARKER);
      timeSlot.removeAttribute(TIME_RANGE_MARKER);
      timeSlot.removeAttribute(REPAIRED_MARKER);
    }
  }

  const TITLE_PATTERNS = [
    /\bprof\.?\s+dr\.?\s*hab\.?\s*(?:inż\.?)?/i,
    /\bdr\.?\s*hab\.?\s*(?:inż\.?)?/i,
    /\bprof\.?\s*(?:dr\.?\s*hab\.?)?/i,
    /\bdr\.?\s*inż\.?/i,
    /\bmgr\.?\s*inż\.?/i,
    /\bdr\.?/i,
    /\bmgr\.?/i,
    /\binż\.?/i,
    /\blic\.?/i
  ];

  // Profile titles are prefetched before the user opens a class dialog.
  // Keep both in-flight requests and resolved values so a newly-created dialog
  // can receive its title synchronously from memory.
  const academicProfileTitleCache = new Map();
  const academicProfileTitleValues = new Map();
  const academicProfileFetchQueue = [];
  let academicProfileActiveRequests = 0;
  const MAX_PARALLEL_PROFILE_REQUESTS = 3;
  // UŚ profile DOM uses the plural label "Stopnie i tytuły"; keep singular variants as fallbacks.
  const PROFILE_LABEL_PATTERN = /^(?:stopnie\s+i\s+tytuły|stopień\s+i\s+tytu(?:ł|ły))\s*[:：]?$/i;
  const PURE_TITLE_PATTERN = /^(?:(?:prof|dr|hab|mgr|inż|inz|lic|lek|doc|ucz)\.?\s*){1,8}(?:UŚ)?$/i;

  function extractAcademicTitle(value) {
    const text = String(value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    for (const pattern of TITLE_PATTERNS) {
      const match = text.match(pattern);
      if (match) return match[0].replace(/\s+/g, ' ').trim();
    }
    return '';
  }

  function getPersonTitle(personSlot) {
    const candidates = [
      personSlot.getAttribute('data-academic-title'),
      personSlot.getAttribute('data-title'),
      personSlot.getAttribute('title'),
      personSlot.getAttribute('aria-label'),
      personSlot.textContent
    ];
    for (const element of queryDeep(personSlot, 'a, [title], [aria-label], [data-academic-title], [data-title]')) {
      candidates.push(element.getAttribute('data-academic-title'));
      candidates.push(element.getAttribute('data-title'));
      candidates.push(element.getAttribute('title'));
      candidates.push(element.getAttribute('aria-label'));
      candidates.push(element.textContent);
    }
    for (const candidate of candidates) {
      const title = extractAcademicTitle(candidate);
      if (title) return title;
    }
    return '';
  }

  function isPersonSlotVisible(personSlot) {
    if (!personSlot.isConnected || personSlot.getClientRects().length === 0) return false;
    let current = personSlot;
    while (current) {
      const computed = getComputedStyle(current);
      if (computed.display === 'none' || computed.visibility === 'hidden' || Number(computed.opacity) === 0) return false;
      if (current.parentElement) {
        current = current.parentElement;
      } else {
        const root = current.getRootNode?.();
        current = root?.host || null;
      }
    }
    return true;
  }

  function normalizeOfficialTitle(value) {
    let candidate = String(value || '')
      .replace(/\u00a0/g, ' ')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^\s*[:：–—-]\s*/, '')
      .trim();

    // Profile layouts sometimes concatenate a field label and its value.
    candidate = candidate.replace(/^(?:stopnie\s+i\s+tytuły|stopień\s+i\s+tytu(?:ł|ły))\s*[:：–—-]?\s*/i, '').trim();
    candidate = candidate.replace(/[;,|]+$/, '').trim();
    if (!candidate || candidate.length > 64) return '';

    // Accept only title-like abbreviations, never a person's name or free text.
    return PURE_TITLE_PATTERN.test(candidate) ? candidate : '';
  }

  function getPersonProfileLink(personSlot) {
    const candidateNodes = [personSlot, ...queryDeep(personSlot, 'a[href], [href], [data-href], [data-url], [onclick]')];

    // Some USOS templates put the slot attribute directly on the link; others
    // wrap the link in a span. A few variants put the link one level above the
    // assigned slot, so inspect a short ancestor chain too.
    let ancestor = personSlot.parentElement;
    for (let depth = 0; ancestor && depth < 3; depth += 1, ancestor = ancestor.parentElement) {
      if (ancestor.matches?.('a[href], [href], [data-href], [data-url], [onclick]')) {
        candidateNodes.push(ancestor);
      }
    }

    const candidates = [];
    for (const element of candidateNodes) {
      for (const attribute of ['href', 'data-href', 'data-url']) {
        const value = element.getAttribute?.(attribute);
        if (value) candidates.push(value);
      }
      const onclick = element.getAttribute?.('onclick') || '';
      const onclickUrl = onclick.match(/(?:https?:\/\/[^\s"']+|\/?[^\s"']*kontroler\.php\?[^\s"']+)/i)?.[0];
      if (onclickUrl) candidates.push(onclickUrl);
    }

    const resolved = [];
    for (const href of candidates) {
      const cleaned = String(href).replace(/&amp;/gi, '&').trim();
      if (!cleaned || /^(?:mailto:|javascript:|tel:|#)/i.test(cleaned)) continue;
      try {
        const url = new URL(cleaned, location.href);
        if (url.protocol !== 'https:' || url.origin !== location.origin) continue;
        resolved.push(url.href);
      } catch { /* Ignore malformed hrefs and continue. */ }
    }

    // Prefer USOS user/profile routes over unrelated links (e.g. email or course links).
    const profileRoute = resolved.find((href) => /_action=(?:users|user)|(?:^|[/?])users?(?:[/?&]|$)|user_id|person_id/i.test(href));
    return profileRoute || resolved[0] || '';
  }

  function normalizedText(value) {
    return String(value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function extractTitleFromProfileDocument(profileDocument, personName) {
    const bodyText = normalizedText(profileDocument.body?.innerText || profileDocument.body?.textContent);

    // The UŚ profile page can render the label and value in one text node, e.g.
    // "Stopień i tytuł: dr hab. prof. UŚ". Handle that before DOM sibling heuristics.
    const explicitField = bodyText.match(/(?:stopnie\s+i\s+tytuły|stopień\s+i\s+tytu(?:ł|ły))\s*[:：–—-]?\s*((?:(?:prof|dr|hab|mgr|inż|inz|lic|lek|doc|ucz)\.?\s*){1,8}(?:UŚ)?)/i);
    if (explicitField) {
      const explicitTitle = normalizeOfficialTitle(explicitField[1]);
      if (explicitTitle) return explicitTitle;
    }

    // The UŚ profile DOM shown in DevTools is:
    // .uwb-side-defs > .uwb-clearfix > div("Stopnie i tytuły") + div("dr hab. prof. UŚ").
    // Read this exact structure first; then use the generic template fallbacks below.
    const sideDefinitionRows = Array.from(profileDocument.querySelectorAll('.uwb-side-defs .uwb-clearfix'));
    for (const row of sideDefinitionRows) {
      const cells = Array.from(row.children);
      const labelIndex = cells.findIndex((cell) => PROFILE_LABEL_PATTERN.test(normalizedText(cell.textContent)));
      if (labelIndex < 0) continue;
      for (let index = labelIndex + 1; index < cells.length; index += 1) {
        const title = normalizeOfficialTitle(cells[index].textContent);
        if (title) {
          namespace.log('Odczytano stopień i tytuł z pola profilu UŚ:', title);
          return title;
        }
      }
      const rowText = normalizedText(row.textContent);
      const rowMatch = rowText.match(/(?:stopnie\s+i\s+tytuły|stopień\s+i\s+tytu(?:ł|ły))\s*[:：–—-]?\s*(.{1,80})/i);
      if (rowMatch) {
        const title = normalizeOfficialTitle(rowMatch[1]);
        if (title) return title;
      }
    }

    const labelNodes = Array.from(profileDocument.querySelectorAll('body *'))
      .filter((element) => PROFILE_LABEL_PATTERN.test(normalizedText(element.textContent)))
      .sort((a, b) => a.children.length - b.children.length);

    for (const labelNode of labelNodes) {
      const candidates = [];
      if (labelNode.nextElementSibling) candidates.push(labelNode.nextElementSibling.textContent);

      const parent = labelNode.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children);
        const index = siblings.indexOf(labelNode);
        if (index >= 0 && siblings[index + 1]) candidates.push(siblings[index + 1].textContent);
        if (parent.nextElementSibling) candidates.push(parent.nextElementSibling.textContent);
        const parentText = normalizedText(parent.textContent);
        const labelMatch = parentText.match(/stopień\s+i\s+tytu(?:ł|ły)\s*[:：–—-]?\s*(.{1,80})/i);
        if (labelMatch) candidates.push(labelMatch[1]);
      }

      // Also inspect a small ancestor because some USOS profile templates put
      // the label and value in separate nested spans or table cells.
      let ancestor = parent;
      for (let depth = 0; ancestor && depth < 3; depth += 1, ancestor = ancestor.parentElement) {
        const ancestorText = normalizedText(ancestor.textContent);
        if (ancestorText.length > 180) break;
        const labelMatch = ancestorText.match(/stopień\s+i\s+tytu(?:ł|ły)\s*[:：–—-]?\s*(.{1,80})/i);
        if (labelMatch) candidates.push(labelMatch[1]);
      }

      for (const candidate of candidates) {
        const title = normalizeOfficialTitle(candidate);
        if (title) return title;
      }
    }

    // Fallback for profile templates whose banner contains e.g.
    // "dr hab. Lech Krzyżanowski, prof. UŚ" but no easily paired label/value.
    const name = normalizedText(personName);
    if (name) {
      const pageText = bodyText;
      const index = pageText.toLocaleLowerCase('pl-PL').indexOf(name.toLocaleLowerCase('pl-PL'));
      if (index >= 0) {
        const before = pageText.slice(Math.max(0, index - 55), index);
        const after = pageText.slice(index + name.length, index + name.length + 45);
        const prefix = before.match(/((?:(?:prof|dr|hab|mgr|inż|inz|lic|lek|doc)\.?\s*){1,6})$/i)?.[1] || '';
        const suffix = after.match(/^\s*,?\s*((?:prof|dr|hab|mgr|inż|inz|lic|lek|doc)\.?\s*(?:UŚ)?)/i)?.[1] || '';
        const combined = [prefix.trim(), suffix.trim()].filter(Boolean).join(' ');
        const title = normalizeOfficialTitle(combined);
        if (title) return title;
      }
    }

    return '';
  }

  function pumpAcademicProfileFetchQueue() {
    while (academicProfileActiveRequests < MAX_PARALLEL_PROFILE_REQUESTS && academicProfileFetchQueue.length) {
      const task = academicProfileFetchQueue.shift();
      academicProfileActiveRequests += 1;
      Promise.resolve()
        .then(task)
        .catch((error) => namespace.warn('Błąd kolejki pobierania profili:', error))
        .finally(() => {
          academicProfileActiveRequests -= 1;
          pumpAcademicProfileFetchQueue();
        });
    }
  }

  function fetchAcademicTitleFromProfile(profileUrl, personName) {
    if (academicProfileTitleValues.has(profileUrl)) {
      return Promise.resolve(academicProfileTitleValues.get(profileUrl));
    }
    if (academicProfileTitleCache.has(profileUrl)) return academicProfileTitleCache.get(profileUrl);

    let resolveRequest;
    const request = new Promise((resolve) => { resolveRequest = resolve; });
    academicProfileTitleCache.set(profileUrl, request);

    academicProfileFetchQueue.push(async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      let title = '';
      try {
        const response = await fetch(profileUrl, {
          method: 'GET',
          credentials: 'include',
          redirect: 'follow',
          headers: { Accept: 'text/html' },
          signal: controller.signal
        });
        if (!response.ok) {
          namespace.warn(`Profil prowadzącego zwrócił HTTP ${response.status}:`, profileUrl);
        } else {
          const finalUrl = new URL(response.url || profileUrl, location.href);
          if (finalUrl.origin !== location.origin) {
            namespace.warn('Profil prowadzącego przekierował poza domenę USOS UŚ:', finalUrl.href);
          } else {
            const html = await response.text();
            const profileDocument = new DOMParser().parseFromString(html, 'text/html');
            title = extractTitleFromProfileDocument(profileDocument, personName);
            if (title) {
              academicProfileTitleValues.set(profileUrl, title);
              namespace.log(`Tytuł prowadzącego przygotowany w pamięci podręcznej: ${title}`);
            } else {
              namespace.warn('Nie znaleziono pola stopnia/tytułu na profilu:', profileUrl, 'Nazwa:', personName);
            }
          }
        }
      } catch (error) {
        namespace.warn('Nie udało się odczytać tytułu z profilu prowadzącego:', error);
      } finally {
        clearTimeout(timeoutId);
        resolveRequest(title);
      }
    });

    namespace.log('Rozpoczęto wstępne pobieranie tytułu prowadzącego:', normalizedText(personName));
    pumpAcademicProfileFetchQueue();
    return request;
  }

  function addAcademicTitleBadge(personSlot, title) {
    if (!personSlot.isConnected || !currentSettings.showAcademicTitles) return;
    if (personSlot.querySelector('.um-academic-title')) return;

    const badge = document.createElement('span');
    badge.className = 'um-academic-title';
    badge.textContent = title;
    badge.setAttribute('aria-label', `Stopień i tytuł naukowy: ${title}`);
    badge.style.cssText = [
      'display:inline-flex', 'align-items:center', 'margin-right:6px',
      'padding:2px 6px', 'border:1px solid rgba(182,154,255,.38)',
      'border-radius:6px', 'background:rgba(112,82,176,.22)',
      'color:#d8caff', 'font-size:10px', 'font-weight:800',
      'line-height:1.35', 'vertical-align:1px', 'white-space:nowrap'
    ].join(';');

    const nameLink = queryDeep(personSlot, 'a[href]')[0];
    if (nameLink && nameLink.parentNode) {
      nameLink.parentNode.insertBefore(badge, nameLink);
      nameLink.parentNode.insertBefore(document.createTextNode(' '), nameLink);
    } else {
      personSlot.insertBefore(badge, personSlot.firstChild);
      personSlot.insertBefore(document.createTextNode(' '), badge.nextSibling);
    }
    personSlot.setAttribute(PERSON_TITLE_MARKER, title);
    namespace.log(`Odczytano tytuł prowadzącego: ${title}`);
  }

  function applyAcademicTitlesInEntry(entry) {
    if (!currentSettings.showAcademicTitles || !entry) return;

    for (const personSlot of queryDeep(entry, '[slot="dialog-person"]')) {
      if (personSlot.hasAttribute(PERSON_TITLE_MARKER)) continue;

      // First use any title already supplied in the timetable markup.
      const inlineTitle = getPersonTitle(personSlot);
      if (inlineTitle) {
        addAcademicTitleBadge(personSlot, inlineTitle);
        continue;
      }

      // The slot can be present but empty before USOS builds the dialog.
      // Do not mark it as processed: a later mutation may populate the link.
      const profileUrl = getPersonProfileLink(personSlot);
      if (!profileUrl) continue;

      // If the profile was prefetched earlier, inject its title synchronously.
      // This avoids the visible title popping into the dialog after it opens.
      if (academicProfileTitleValues.has(profileUrl)) {
        addAcademicTitleBadge(personSlot, academicProfileTitleValues.get(profileUrl));
        continue;
      }

      // A pending marker prevents duplicate requests across repeated scans.
      personSlot.setAttribute(PERSON_TITLE_MARKER, 'pending');
      const personLink = queryDeep(personSlot, 'a[href]')[0];
      const personName = normalizedText(personLink?.textContent || personSlot.textContent);
      fetchAcademicTitleFromProfile(profileUrl, personName).then((title) => {
        if (!personSlot.isConnected) return;
        personSlot.removeAttribute(PERSON_TITLE_MARKER);
        if (!currentSettings.showAcademicTitles) return;
        if (title) addAcademicTitleBadge(personSlot, title);
        else personSlot.setAttribute(PERSON_TITLE_MARKER, 'not-found');
      });
    }
  }

  function applyAcademicTitles() {
    if (!currentSettings.showAcademicTitles) return;

    // Prefetch all profile links already present in the timetable's hidden
    // dialog slots. They are intentionally processed even when invisible.
    let discoveredSlots = 0;
    for (const entry of queryDeep(document, 'timetable-entry')) {
      const slots = queryDeep(entry, '[slot="dialog-person"]');
      discoveredSlots += slots.filter((slot) => Boolean(getPersonProfileLink(slot))).length;
      applyAcademicTitlesInEntry(entry);
    }

    if (discoveredSlots && !backgroundPrefetchLogged) {
      backgroundPrefetchLogged = true;
      namespace.log(`Wstępne pobieranie tytułów w tle: znaleziono ${discoveredSlots} pól prowadzących w planie.`);
    }
  }

  function findTimetableEntryFromEvent(event) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    for (const node of path) {
      if (node?.tagName?.toLowerCase() === 'timetable-entry') return node;
    }
    const target = event.target;
    if (target?.closest) return target.closest('timetable-entry');
    return null;
  }

  function handleTimetableEntryPreload(event) {
    if (!currentSettings.showAcademicTitles) return;
    const entry = findTimetableEntryFromEvent(event);
    if (entry) applyAcademicTitlesInEntry(entry);
  }

  function removeAcademicTitleBadges() {
    for (const badge of queryDeep(document, '.um-academic-title')) badge.remove();
    for (const personSlot of queryDeep(document, `[${PERSON_TITLE_MARKER}]`)) personSlot.removeAttribute(PERSON_TITLE_MARKER);
  }

  function handleTimetableEntryClick(event) {
    if (findTimetableEntryFromEvent(event)) setTimeout(scheduleScan, 80);
  }

  function runScan() {
    scanQueued = false;
    if (!active) return;
    observeOpenShadowRoots();
    const redesigned = updateTimetablePageClass();
    applyShadowStyles();
    renderProfileMiniTimetables();
    if (currentSettings.redesignTimetable) hideTimetableFormatSwitchers();
    else restoreTimetableFormatSwitchers();

    if (currentSettings.repairTimetable) repairMalformedTimeSlots();
    if (currentSettings.showTimeRange) applyTimeRanges();
    else restoreTimeRanges();
    if (currentSettings.showAcademicTitles) applyAcademicTitles();
    else removeAcademicTitleBadges();

    if (redesigned) applyCourseAccents();
    else removeCourseAccents();
  }

  function scheduleScan() {
    if (!active || scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(runScan);
  }

  function start(settings = {}) {
    currentSettings = {
      repairTimetable: settings.repairTimetable !== false,
      redesignTimetable: settings.redesignTimetable !== false,
      showTimeRange: settings.showTimeRange !== false,
      redesignEntryDialog: settings.redesignEntryDialog !== false,
      showAcademicTitles: settings.showAcademicTitles !== false,
      redesignStaffProfiles: settings.redesignStaffProfiles !== false
    };

    if (!active) {
      active = true;
      documentObserver = new MutationObserver(() => scheduleScan());
      if (document.documentElement) documentObserver.observe(document.documentElement, OBSERVER_OPTIONS);
      document.addEventListener('click', handleTimetableEntryClick, true);
      // Warm up the hovered/focused card before the user clicks it. This is a
      // fallback for USOS views that only populate dialog-person lazily.
      document.addEventListener('pointerover', handleTimetableEntryPreload, true);
      document.addEventListener('focusin', handleTimetableEntryPreload, true);
    }
    scheduleScan();
  }

  function stop() {
    active = false;
    currentSettings.showAcademicTitles = false;
    document.removeEventListener('click', handleTimetableEntryClick, true);
    document.removeEventListener('pointerover', handleTimetableEntryPreload, true);
    document.removeEventListener('focusin', handleTimetableEntryPreload, true);
    if (documentObserver) {
      documentObserver.disconnect();
      documentObserver = null;
    }
    for (const observer of shadowObservers.values()) observer.disconnect();
    shadowObservers.clear();
    observedRoots = new WeakSet();
    removeShadowStyles();
    restoreProfileMiniTimetables();
    restoreTimetableFormatSwitchers();
    removeCourseAccents();
    removeAcademicTitleBadges();
    restoreTimeRanges();
    document.documentElement.classList.remove('usos-modernizer-timetable-page');
    scanQueued = false;
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.timetable = { start, stop };
})();
