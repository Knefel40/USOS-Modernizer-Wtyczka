(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const HOME_ROOT_SELECTOR = '.local-home-table';
  const HOME_CLASS = 'usos-modernizer-home-page';
  const ROOT_MARKER = 'data-usos-modernizer-dashboard';
  const CARD_MARKER = 'data-usos-modernizer-home-card';
  const HEADING_MARKER = 'data-usos-modernizer-home-heading';
  const EMPTY_SOURCE_MARKER = 'data-usos-modernizer-empty-source';
  const HIDDEN_PREVIEW_MARKER = 'data-usos-modernizer-hidden-preview';
  const HERO_ID = 'usos-modernizer-home-hero';
  const SHELL_CLASS = 'um-dashboard-shell';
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

  const WEEKDAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
  const hiddenPreviewStyles = new Map();

  let enabled = true;
  let active = false;
  let observer = null;
  let queued = false;
  let currentRoot = null;
  let currentScope = null;
  let layoutState = null;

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
    if (currentRoot?.isConnected && currentRoot.hasAttribute(ROOT_MARKER)) return currentRoot;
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
    let bestSingleSectionParent = null;

    for (let depth = 0; depth < 11; depth += 1) {
      const parent = candidate.parentElement;
      if (!parent || parent === scope || parent === document.body || parent === document.documentElement) break;

      // Stop before crossing into a legacy column that contains other dashboard
      // sections. Within the section itself, keep climbing so table-based cards
      // (header row + body row) are moved as one complete unit.
      if (getKnownHeadingCount(parent) > 1) break;

      const siblings = Array.from(parent.children).filter((child) => !child.contains(heading));
      const hasBodySibling = siblings.some((sibling) => {
        const bodyText = (sibling.innerText || sibling.textContent || '').trim();
        return bodyText.length > 0 || Boolean(sibling.querySelector('a,button,input,select,textarea,iframe,usos-frame,usos-timetable,img,svg'));
      });
      const hasUsefulContent = Boolean(parent.querySelector('a,button,input,select,textarea,iframe,usos-frame,usos-timetable,img,svg,canvas')) ||
        (parent.innerText || parent.textContent || '').trim().length > normalize(heading.innerText || heading.textContent).length + 4;
      const rect = parent.getBoundingClientRect();

      if ((hasBodySibling || hasUsefulContent) && rect.width >= 120 && rect.height >= 28) {
        bestSingleSectionParent = parent;
      }
      candidate = parent;
    }

    return bestSingleSectionParent || heading.parentElement || heading;
  }

  function markSections(scope) {
    if (!scope) return new Map();
    const selector = 'h1,h2,h3,h4,h5,strong,b,span,div,td,th,a,label';
    const nodes = [scope, ...Array.from(scope.querySelectorAll(selector))];
    const cards = new Map();
    const usedWrappers = new Set();

    for (const node of nodes) {
      if (!isHeadingCandidate(node)) continue;
      const rule = getRule(normalize(node.innerText || node.textContent));
      if (!rule) continue;
      node.setAttribute(HEADING_MARKER, rule.key);
      const card = findCardWrapper(node, scope);
      if (!card || card === scope) continue;
      card.setAttribute(CARD_MARKER, rule.key);
      if (!cards.has(rule.key) && !usedWrappers.has(card)) {
        cards.set(rule.key, card);
        usedWrappers.add(card);
      }
    }

    // The survey notice on USOS UŚ may sit immediately above .local-home-table,
    // outside the normal scroll wrapper. Search for this one known heading on
    // the page and move its complete card when it can be identified safely.
    if (!cards.has('surveys')) {
      const surveyHeading = Array.from(document.body.querySelectorAll(selector))
        .find((node) => isHeadingCandidate(node) && getRule(normalize(node.innerText || node.textContent))?.key === 'surveys');
      if (surveyHeading) {
        const surveyCard = findCardWrapper(surveyHeading, document.body);
        if (surveyCard && surveyCard !== scope && !surveyCard.contains(scope) && !usedWrappers.has(surveyCard)) {
          surveyHeading.setAttribute(HEADING_MARKER, 'surveys');
          surveyCard.setAttribute(CARD_MARKER, 'surveys');
          cards.set('surveys', surveyCard);
        }
      }
    }

    return cards;
  }

  function createElement(tag, className, parent) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (parent) parent.appendChild(element);
    return element;
  }

  function buildShell(root) {
    const shell = createElement('section', SHELL_CLASS);
    shell.setAttribute('aria-label', 'Pulpit studenta');

    const hero = createElement('header', 'um-home-hero', shell);
    hero.id = HERO_ID;
    hero.innerHTML = `
      <div class="um-home-hero-copy">
        <span class="um-home-eyebrow">UNIWERSYTET ŚLĄSKI · STREFA STUDENTA</span>
        <h1>Pulpit studenta</h1>
        <p>Najważniejsze sprawy, zajęcia i skróty zebrane w jednym miejscu.</p>
      </div>
      <div class="um-home-hero-mark" aria-hidden="true"><span>UŚ</span><small>STREFA<br>STUDENTA</small></div>
    `;

    const surveySlot = createElement('div', 'um-dashboard-survey-slot', shell);
    const grid = createElement('div', 'um-dashboard-grid', shell);
    const primary = createElement('main', 'um-dashboard-primary', grid);
    const sidebar = createElement('aside', 'um-dashboard-sidebar', grid);

    const schedules = createElement('section', 'um-dashboard-schedules', primary);
    schedules.setAttribute('aria-label', 'Aktualny plan zajęć');
    const currentWeekSlot = createElement('div', 'um-dashboard-week-current-slot', schedules);
    const topPair = createElement('div', 'um-dashboard-primary-top', primary);
    const subscriptionsSlot = createElement('section', 'um-dashboard-subscriptions-slot', topPair);
    const coursesSlot = createElement('section', 'um-dashboard-courses-slot', topPair);
    const nextWeekSlot = createElement('section', 'um-dashboard-week-next-slot', primary);

    const userSlot = createElement('section', 'um-dashboard-user-slot', sidebar);
    const preferencesSlot = createElement('section', 'um-dashboard-preferences-slot', sidebar);
    const catalogSlot = createElement('section', 'um-dashboard-catalog-slot', sidebar);
    const plansSlot = createElement('section', 'um-dashboard-plans-slot', sidebar);

    root.insertBefore(shell, root.firstChild);
    return {
      shell,
      targets: {
        surveys: surveySlot,
        subscriptions: subscriptionsSlot,
        'student-courses': coursesSlot,
        'week-current': currentWeekSlot,
        'week-next': nextWeekSlot,
        'user-info': userSlot,
        privacy: preferencesSlot,
        'usos-preferences': preferencesSlot,
        catalog: catalogSlot,
        plans: plansSlot
      }
    };
  }

  function moveCard(key, card, target, state) {
    if (!card || !target || state.movedNodes.has(card)) return;
    if (card === state.root || card.contains(state.root) || state.shell.contains(card)) return;
    const parent = card.parentNode;
    if (!parent) return;
    state.moved.push({ node: card, parent, nextSibling: card.nextSibling });
    state.movedNodes.add(card);
    target.appendChild(card);
    card.setAttribute(CARD_MARKER, key);
  }

  function isEffectivelyEmpty(element) {
    if (!element || !element.isConnected) return true;
    if ((element.textContent || '').trim()) return false;
    return !element.querySelector('a,button,input,select,textarea,iframe,usos-frame,usos-timetable,img,svg,canvas,video,audio');
  }

  function hideEmptySourceWrappers(state) {
    const candidates = new Set();
    for (const moved of state.moved) {
      let parent = moved.parent;
      while (parent && parent !== state.root && parent !== state.scope && parent !== document.body && parent !== document.documentElement) {
        if (parent.nodeType === Node.ELEMENT_NODE && !state.shell.contains(parent)) candidates.add(parent);
        parent = parent.parentElement;
      }
    }

    const depth = (element) => {
      let count = 0;
      let node = element;
      while (node?.parentElement) { count += 1; node = node.parentElement; }
      return count;
    };

    Array.from(candidates).sort((a, b) => depth(b) - depth(a)).forEach((element) => {
      if (isEffectivelyEmpty(element)) {
        if (!element.hasAttribute(EMPTY_SOURCE_MARKER)) {
          element.setAttribute(EMPTY_SOURCE_MARKER, 'true');
          state.hiddenSources.push(element);
        }
      }
    });
  }

  function saveMainPanelStyle() {
    const mainPanel = document.querySelector('main-panel#main, main-panel');
    if (!mainPanel) return;
    mainPanel.setAttribute('data-usos-modernizer-dashboard', 'true');
    if (mainPanel.shadowRoot && !mainPanel.shadowRoot.getElementById(SHADOW_STYLE_ID)) {
      const style = document.createElement('style');
      style.id = SHADOW_STYLE_ID;
      style.textContent = SHADOW_LAYOUT_CSS;
      mainPanel.shadowRoot.appendChild(style);
    }
  }

  function deepQuery(root, selector) {
    const found = [];
    const foundSet = new Set();
    const roots = [root];
    const seenRoots = new Set();

    while (roots.length) {
      const current = roots.pop();
      if (!current || seenRoots.has(current)) continue;
      seenRoots.add(current);

      if (current.nodeType === Node.ELEMENT_NODE && current.matches?.(selector) && !foundSet.has(current)) {
        found.push(current);
        foundSet.add(current);
      }

      let elements = [];
      try { elements = Array.from(current.querySelectorAll ? current.querySelectorAll('*') : []); } catch { elements = []; }
      for (const element of elements) {
        if (element.matches?.(selector) && !foundSet.has(element)) {
          found.push(element);
          foundSet.add(element);
        }
        if (element.shadowRoot) roots.push(element.shadowRoot);
        if (element.tagName === 'IFRAME') {
          try { if (element.contentDocument) roots.push(element.contentDocument); } catch { /* Cross-origin frame: leave untouched. */ }
        }
      }
    }

    return found;
  }

  function composedContains(ancestor, node) {
    let current = node;
    while (current) {
      if (current === ancestor) return true;
      if (current.parentNode) current = current.parentNode;
      else {
        const root = current.getRootNode?.();
        current = root?.host || null;
      }
    }
    return false;
  }

  function getSlotText(entry, slotName) {
    const slot = deepQuery(entry, `[slot="${slotName}"]`)[0];
    return (slot?.innerText || slot?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function parseClockValues(value) {
    return Array.from(String(value || '').matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g))
      .map((match) => `${match[1].padStart(2, '0')}:${match[2]}`);
  }

  function parseGridClock(value) {
    const match = String(value || '').match(/\bg(\d{3,4})\b/i);
    if (!match) return '';
    const digits = match[1].padStart(4, '0');
    const hour = Number(digits.slice(0, 2));
    const minute = Number(digits.slice(2));
    if (hour > 23 || minute > 59) return '';
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }

  function addMinutes(clock, minutes) {
    const match = String(clock || '').match(/^(\d{2}):(\d{2})$/);
    if (!match) return '';
    const total = (Number(match[1]) * 60 + Number(match[2]) + minutes) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }

  function getEntryRange(entry) {
    const dialogEvent = getSlotText(entry, 'dialog-event');
    const eventTimes = parseClockValues(dialogEvent);
    if (eventTimes.length >= 2) return `${eventTimes[eventTimes.length - 2]}–${eventTimes[eventTimes.length - 1]}`;

    const timeText = getSlotText(entry, 'time');
    const visibleTimes = parseClockValues(timeText);
    if (visibleTimes.length >= 2) return `${visibleTimes[visibleTimes.length - 2]}–${visibleTimes[visibleTimes.length - 1]}`;

    const styleText = entry.getAttribute('style') || '';
    const startRaw = entry.style?.gridRowStart || (styleText.match(/grid-row-start\s*:\s*([^;]+)/i) || [])[1] || '';
    const endRaw = entry.style?.gridRowEnd || (styleText.match(/grid-row-end\s*:\s*([^;]+)/i) || [])[1] || '';
    const start = parseGridClock(startRaw);
    const end = parseGridClock(endRaw);
    if (start && end) return `${start}–${end}`;
    if (visibleTimes.length) return `${visibleTimes[0]}–${addMinutes(visibleTimes[0], 90)}`;
    return 'Godzina według planu';
  }

  function getDayLabel(day, index) {
    // Prefer a concrete calendar date when the component exposes one.
    // Parse at local noon to avoid timezone/DST rollover around midnight.
    const dateValue = day.getAttribute('date') || day.getAttribute('data-date') || day.getAttribute('datetime');
    if (dateValue && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
      const date = new Date(`${dateValue.slice(0, 10)}T12:00:00`);
      if (!Number.isNaN(date.getTime())) return WEEKDAYS[(date.getDay() + 6) % 7];
    }

    // Only inspect attributes that identify the day itself. Never inspect
    // textContent or shadowRoot text: slotted timetable entries contain
    // arbitrary metadata which can accidentally include short aliases like
    // "pt" and make every column appear to be Friday.
    const values = [
      day.getAttribute('aria-label'), day.getAttribute('title'), day.getAttribute('name'),
      day.getAttribute('day'), day.getAttribute('data-day'), day.getAttribute('data-weekday'),
      day.getAttribute('weekday')
    ].filter(Boolean).join(' ');
    const normalized = normalize(values);
    const aliases = [
      ['poniedzialek', 'pn'], ['wtorek', 'wt'], ['sroda', 'sr'],
      ['czwartek', 'cz'], ['piatek', 'pt'], ['sobota', 'sb'], ['niedziela', 'nd']
    ];

    for (let i = 0; i < aliases.length; i += 1) {
      for (const alias of aliases[i]) {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`(?:^|[^a-z])${escaped}(?:$|[^a-z])`, 'i').test(normalized)) {
          return WEEKDAYS[i];
        }
      }
    }

    // UŚ dashboard mini-timetables render weekday columns Monday-to-Friday
    // in DOM order and often expose no day-specific metadata.
    return WEEKDAYS[index] || `Dzień ${index + 1}`;
  }

  function courseRecordsFromCard(card) {
    if (!card) return [];
    const raw = String(card.innerText || card.textContent || '')
      .replace(/(?=\b20\d{2}\/20\d{2}\b)/g, '\n');
    const records = [];
    const seen = new Set();
    const codePattern = /\b[A-Z0-9]{1,}(?:-[A-Z0-9]{1,}){2,}\b/g;

    for (const line of raw.split(/\n+/).map((part) => part.replace(/\s+/g, ' ').trim()).filter(Boolean)) {
      const match = codePattern.exec(line);
      codePattern.lastIndex = 0;
      if (!match) continue;
      const code = match[0];
      const name = line.slice(0, match.index).replace(/^\d{4}\/\d{4}\s*/, '').replace(/^[-•\s]+/, '').trim();
      if (name.length < 4 || name.length > 130) continue;
      const key = `${code}|${name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      records.push({ code: code.toUpperCase(), name, suffix: code.split('-').at(-1).toUpperCase() });
    }

    // Some USOS views expose each course as a separate link instead of a text line.
    for (const link of deepQuery(card, 'a')) {
      const text = (link.innerText || link.textContent || '').replace(/\s+/g, ' ').trim();
      const href = link.getAttribute('href') || '';
      const codes = `${text} ${href}`.match(codePattern) || [];
      for (const code of codes) {
        const name = text.replace(code, '').replace(/^\d{4}\/\d{4}\s*/, '').trim();
        if (name.length < 4 || name.length > 130) continue;
        const key = `${code}|${name}`;
        if (seen.has(key)) continue;
        seen.add(key);
        records.push({ code: code.toUpperCase(), name, suffix: code.split('-').at(-1).toUpperCase() });
      }
    }

    return records;
  }

  function isUsefulCourseTitle(value) {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    if (text.length < 8 || text.length > 160) return false;
    const normalized = normalize(text).replace(/[.,:;()[\]{}]/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^(w|c|cw|cwiczenia|wyklad|lab|laboratorium|lekt|lektorat|sem|seminarium|konw|konwersatorium|zajecia)(\s+gr\.?\s*\d+)?$/.test(normalized)) return false;
    if (/^(w|c|cw|wyklad|cwiczenia|lab|lekt|lektorat)\s*[,.;:–-]?\s*(gr\.?|grupa|sala|bud\.?|zajecia|s\.\s*\d)/i.test(text)) return false;
    if (/^[A-Z0-9]+(?:-[A-Z0-9]+){2,}$/i.test(text)) return false;
    if (/^\d{1,2}:\d{2}/.test(text)) return false;
    return /[a-ząćęłńóśźż]{3,}/i.test(text);
  }

  function shortClassLabel(value) {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    const normalized = normalize(text).replace(/[.,:;()[\]]/g, ' ').trim();
    if (/^(w|wyk|wyklad)$/.test(normalized)) return 'Wykład';
    if (/^(c|cw|cwiczenia)$/.test(normalized)) return 'Ćwiczenia';
    if (/^(l|lekt|lehit|lektorat)$/.test(normalized)) return 'Lektorat';
    if (/^(s|sem|seminarium)$/.test(normalized)) return 'Seminarium';
    if (/^(lab|laboratorium)$/.test(normalized)) return 'Laboratorium';
    return text && text.length <= 18 ? text : '';
  }

  function getEntrySignals(entry) {
    const attributes = ['name', 'name-id', 'title', 'aria-label', 'data-name', 'data-title', 'data-course', 'data-course-code', 'data-id'];
    const values = [];
    for (const attribute of attributes) {
      const value = entry.getAttribute(attribute);
      if (value) values.push(value.trim());
    }
    for (const slotName of ['info', 'dialog-info', 'dialog-event']) {
      const value = getSlotText(entry, slotName);
      if (value) values.push(value);
    }
    for (const node of deepQuery(entry, 'a[title],a[aria-label],[data-course-code],[data-title]')) {
      for (const attribute of ['title', 'aria-label', 'data-course-code', 'data-title', 'href']) {
        const value = node.getAttribute?.(attribute);
        if (value) values.push(value);
      }
      const text = (node.innerText || node.textContent || '').trim();
      if (text) values.push(text);
    }
    return values;
  }

  function getEntryClassType(entry) {
    const signals = [entry.getAttribute('name'), getSlotText(entry, 'info'), getSlotText(entry, 'dialog-info')].filter(Boolean);
    for (const signal of signals) {
      const first = signal.split(/[|,;\s]+/)[0];
      const label = shortClassLabel(first);
      if (label) return label;
      const normalized = normalize(signal);
      if (/\bwyklad\b/.test(normalized)) return 'Wykład';
      if (/\bcwiczenia\b/.test(normalized)) return 'Ćwiczenia';
      if (/\blektorat\b|\blekt\b|\blehit\b/.test(normalized)) return 'Lektorat';
      if (/\bseminarium\b/.test(normalized)) return 'Seminarium';
      if (/\blaboratorium\b/.test(normalized)) return 'Laboratorium';
    }
    return '';
  }

  function resolveEntryTitle(entry, courseRecords) {
    const nameAttribute = entry.getAttribute('name') || '';
    const info = getSlotText(entry, 'info');
    const dialogInfo = getSlotText(entry, 'dialog-info');
    const candidates = [nameAttribute, info, dialogInfo, entry.getAttribute('title'), entry.getAttribute('aria-label')]
      .filter(Boolean)
      .map((value) => String(value).replace(/\s+/g, ' ').trim());

    // A one-letter name such as W or C is the type of class, not its course name.
    const directTitle = candidates
      .filter(isUsefulCourseTitle)
      .sort((a, b) => {
        const score = (value) => {
          const normalized = normalize(value);
          let result = Math.min(value.length, 110);
          if (normalized.includes('grupa') || normalized.includes('bud ') || normalized.includes('sala ')) result -= 35;
          if (/^(w|c|cw|lekt)\b/i.test(value)) result -= 30;
          if (/\d{1,2}:\d{2}/.test(value)) result -= 40;
          return result;
        };
        return score(b) - score(a);
      })[0];
    if (directTitle) return directTitle;

    const signalText = getEntrySignals(entry).join(' ');
    const codeMatches = signalText.match(/\b[A-Z0-9]{1,}(?:-[A-Z0-9]{1,}){2,}\b/gi) || [];
    const entrySuffixes = new Set(codeMatches.map((code) => code.split('-').at(-1).toUpperCase()).filter((suffix) => suffix.length >= 3));
    const entryCodes = new Set(codeMatches.map((code) => code.toUpperCase()));

    if (entryCodes.size || entrySuffixes.size) {
      const matched = courseRecords.find((record) => entryCodes.has(record.code) || entrySuffixes.has(record.suffix));
      if (matched) return matched.name;
    }

    // Fall back to an expanded class type instead of exposing cryptic W/C/Lekt abbreviations.
    const typeLabel = getEntryClassType(entry);
    return typeLabel || 'Zajęcia';
  }

  function buildWeekData(card, coursesCard) {
    const timetableHosts = deepQuery(card, 'usos-timetable');
    const allDays = [];
    const allEntries = [];
    const courseRecords = courseRecordsFromCard(coursesCard);
    for (const host of timetableHosts) {
      for (const day of deepQuery(host, 'timetable-day')) if (!allDays.includes(day)) allDays.push(day);
      for (const entry of deepQuery(host, 'timetable-entry')) if (!allEntries.includes(entry)) allEntries.push(entry);
    }
    if (!allEntries.length) return null;

    const makeEntry = (entry) => ({
      element: entry,
      title: resolveEntryTitle(entry, courseRecords),
      details: getSlotText(entry, 'info') || getSlotText(entry, 'dialog-info'),
      kind: getEntryClassType(entry),
      time: getEntryRange(entry)
    });

    const days = allDays.slice(0, 7).map((day, index) => ({
      label: getDayLabel(day, index),
      entries: allEntries.filter((entry) => composedContains(day, entry)).map(makeEntry)
    }));

    const assigned = new Set(days.flatMap((day) => day.entries.map((entry) => entry.element)));
    const unassigned = allEntries.filter((entry) => !assigned.has(entry));
    if (!days.length && allEntries.length) {
      days.push({ label: 'Zajęcia w tygodniu', entries: allEntries.map(makeEntry) });
      unassigned.length = 0;
    }

    for (const entry of unassigned) {
      let target = days[0];
      if (!target) {
        target = { label: 'Pozostałe zajęcia', entries: [] };
        days.push(target);
      }
      target.entries.push(makeEntry(entry));
    }

    for (const day of days) day.entries.sort((a, b) => a.time.localeCompare(b.time, 'pl'));
    return { hosts: timetableHosts, days: days.filter((day) => day.entries.length), count: allEntries.length };
  }

  function cleanCourseDetails(title, details) {
    let result = String(details || '').trim();
    const cleanTitle = String(title || '').trim();
    if (!result || result === cleanTitle) return '';
    if (cleanTitle && result.toLowerCase().startsWith(cleanTitle.toLowerCase())) {
      result = result.slice(cleanTitle.length).replace(/^\s*[|,:;–-]?\s*/, '');
    }
    result = result.replace(/^(?:w|c|cw|wyklad|cwiczenia|lab|lektorat|lekt)\s*[,.;:–-]?\s*/i, '');
    return result;
  }

  function renderWeekAgenda(card, key, coursesCard) {
    if (!card) return false;
    const week = buildWeekData(card, coursesCard);
    if (!week) return false;

    const signature = week.days.map((day) => `${day.label}:${day.entries.map((entry) => `${entry.time}/${entry.title}/${entry.kind}/${entry.details}`).join('|')}`).join('||');
    const existing = card.querySelector(':scope > .um-week-agenda');
    if (existing?.getAttribute('data-signature') === signature) return true;
    existing?.remove();

    const agenda = createElement('div', 'um-week-agenda');
    agenda.setAttribute('data-signature', signature);
    agenda.setAttribute('data-week-kind', key);

    const toolbar = createElement('div', 'um-week-agenda-toolbar', agenda);
    const label = createElement('span', 'um-week-agenda-label', toolbar);
    label.textContent = 'Przegląd zajęć';
    const count = createElement('span', 'um-week-agenda-count', toolbar);
    count.textContent = `${week.count} ${week.count === 1 ? 'zajęcia' : 'zajęć'}`;

    const dayGrid = createElement('div', 'um-week-agenda-days', agenda);
    week.days.forEach((day) => {
      const dayCard = createElement('section', 'um-week-agenda-day', dayGrid);
      const heading = createElement('h3', 'um-week-agenda-day-title', dayCard);
      heading.textContent = day.label;
      const list = createElement('div', 'um-week-agenda-events', dayCard);

      day.entries.forEach((entry) => {
        const item = createElement('button', 'um-week-agenda-event', list);
        item.type = 'button';
        item.title = `${entry.title} · ${entry.time}`;
        item.addEventListener('click', () => {
          try { entry.element.click(); } catch { /* Agenda remains informational if the source item is unavailable. */ }
        });

        const head = createElement('span', 'um-week-agenda-event-head', item);
        const time = createElement('span', 'um-week-agenda-event-time', head);
        time.textContent = entry.time;
        if (entry.kind) {
          const kind = createElement('span', 'um-week-agenda-event-kind', head);
          kind.textContent = entry.kind;
        }
        const title = createElement('span', 'um-week-agenda-event-title', item);
        title.textContent = entry.title;
        const detailsText = cleanCourseDetails(entry.title, entry.details);
        if (detailsText) {
          const details = createElement('span', 'um-week-agenda-event-details', item);
          details.textContent = detailsText;
        }
      });
    });

    card.appendChild(agenda);
    for (const host of week.hosts) {
      if (!hiddenPreviewStyles.has(host)) {
        hiddenPreviewStyles.set(host, { display: host.style.display, priority: host.style.getPropertyPriority('display') });
      }
      host.setAttribute(HIDDEN_PREVIEW_MARKER, 'true');
      host.style.setProperty('display', 'none', 'important');
    }

    return true;
  }

  function enhanceWeekCards(cards) {
    const coursesCard = cards.get('student-courses');
    renderWeekAgenda(cards.get('week-current'), 'current', coursesCard);
    renderWeekAgenda(cards.get('week-next'), 'next', coursesCard);
  }

  function restorePreviewHosts() {
    for (const [host, original] of hiddenPreviewStyles.entries()) {
      if (!host?.isConnected) continue;
      host.removeAttribute(HIDDEN_PREVIEW_MARKER);
      if (original.display) host.style.setProperty('display', original.display, original.priority);
      else host.style.removeProperty('display');
    }
    hiddenPreviewStyles.clear();
  }

  function applyDashboardMarkers(root) {
    const scope = root.closest('.autoscroll') || root.parentElement || root;
    const cards = markSections(scope);
    root.setAttribute(ROOT_MARKER, 'true');
    document.documentElement.classList.add(HOME_CLASS);

    const structure = buildShell(root);
    const state = {
      root, scope, shell: structure.shell, cards,
      moved: [], movedNodes: new Set(), hiddenSources: []
    };
    layoutState = state;

    const order = [
      'surveys', 'week-current', 'subscriptions', 'student-courses', 'week-next',
      'user-info', 'privacy', 'usos-preferences', 'catalog', 'plans'
    ];
    for (const key of order) moveCard(key, cards.get(key), structure.targets[key], state);

    hideEmptySourceWrappers(state);
    enhanceWeekCards(cards);
    saveMainPanelStyle();

    currentRoot = root;
    currentScope = scope;
  }

  function restoreLayout() {
    if (!layoutState) return;
    const state = layoutState;

    restorePreviewHosts();
    for (const element of state.hiddenSources) element.removeAttribute(EMPTY_SOURCE_MARKER);

    for (const moved of [...state.moved].reverse()) {
      if (!moved.node || !moved.parent?.isConnected) continue;
      const reference = moved.nextSibling?.parentNode === moved.parent ? moved.nextSibling : null;
      moved.parent.insertBefore(moved.node, reference);
    }

    state.shell?.remove();
    state.root?.removeAttribute(ROOT_MARKER);
    for (const element of document.querySelectorAll(`[${CARD_MARKER}], [${HEADING_MARKER}]`)) {
      element.removeAttribute(CARD_MARKER);
      element.removeAttribute(HEADING_MARKER);
    }
    for (const agenda of document.querySelectorAll('.um-week-agenda')) agenda.remove();

    const mainPanel = document.querySelector('main-panel#main, main-panel');
    if (mainPanel) {
      mainPanel.removeAttribute('data-usos-modernizer-dashboard');
      mainPanel.shadowRoot?.getElementById(SHADOW_STYLE_ID)?.remove();
    }

    layoutState = null;
    currentRoot = null;
    currentScope = null;
  }

  function refresh() {
    queued = false;
    if (!active || !enabled) return;

    const root = findHomeRoot();
    if (!root) {
      if (currentRoot) restoreLayout();
      return;
    }

    if (root !== currentRoot || !layoutState?.shell?.isConnected || layoutState.moved.some((entry) => !entry.node.isConnected)) {
      if (layoutState) restoreLayout();
      applyDashboardMarkers(root);
      namespace.log('Aktywowano przeprojektowany pulpit studenta UŚ.', { sekcje: Array.from(layoutState?.cards?.keys() || []) });
    } else {
      // Miniature timetable components can finish loading after the page cards.
      enhanceWeekCards(layoutState.cards);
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
    restoreLayout();
    document.documentElement.classList.remove(HOME_CLASS);
    queued = false;
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.dashboard = { start, stop };
})();
