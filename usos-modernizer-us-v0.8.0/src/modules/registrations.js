(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PAGE_CLASS = 'usos-modernizer-registration-page';
  const HEADING_MARKER = 'data-usos-modernizer-registration-heading';
  const TABLE_MARKER = 'data-usos-modernizer-registration-table';
  const HIDDEN_MARKER = 'data-usos-modernizer-registration-hidden';
  const TOOLBAR_CLASS = 'um-registration-toolbar';
  const TOOLBAR_MARKER = 'data-usos-modernizer-registration-toolbar';

  const CONTEXT_WORDS = /przedmiot|grup|rejestr|egzamin|koszyk|zapis|termin|limit|miejsc|student|kurs|zaj[eę]ci/i;
  const CALENDAR_WORDS = /poniedzia[lł]ek|wtorek|[śs]roda|czwartek|pi[aą]tek|sobota|niedziela/i;
  const STATUS_RULES = [
    { key: 'registered', label: 'Zarejestrowane', pattern: /zarejestrowan|zapisano|zosta[lł].{0,18}zapis|wpisany do grupy|zapisany(?: do grupy)?|registration confirmed/i },
    { key: 'waitlist', label: 'Lista rezerwowa', pattern: /lista rezerwowa|lista oczekuj[aą]cych|oczekuj[aą]c[ay]/i },
    { key: 'full', label: 'Brak miejsc', pattern: /brak (?:wolnych )?miejsc|limit miejsc.{0,30}(osi[aą]gni[eę]t|wyczerpan)|miejsca wyczerpane/i },
    { key: 'closed', label: 'Rejestracja zamknięta', pattern: /rejestracj[ai].{0,24}(zako[nń]czon|zamkni[eę]t)|zapisy zako[nń]czone|niedost[eę]pn[ay]/i },
    { key: 'available', label: 'Dostępne miejsca', pattern: /wolne miejsca|dost[eę]pne miejsca|zapisy otwarte|rejestracja (?:otwarta|aktywna)|mo[zż]na si[eę] zapisa[cć]/i }
  ];

  let active = false;
  let enabled = true;
  let observer = null;
  let queued = false;
  let currentRoot = null;
  let tableStates = new Map();
  let markedHeadings = new Set();

  function normalize(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function textOf(element) {
    return String(element?.innerText || element?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function deepQuery(root, selector) {
    const results = [];
    const seen = new Set();
    const pending = [root];
    const visitedRoots = new Set();

    while (pending.length) {
      const current = pending.pop();
      if (!current || visitedRoots.has(current)) continue;
      visitedRoots.add(current);

      try {
        if (current.nodeType === Node.ELEMENT_NODE && current.matches?.(selector) && !seen.has(current)) {
          results.push(current);
          seen.add(current);
        }
        const elements = current.querySelectorAll ? Array.from(current.querySelectorAll('*')) : [];
        for (const element of elements) {
          if (element.matches?.(selector) && !seen.has(element)) {
            results.push(element);
            seen.add(element);
          }
          if (element.shadowRoot) pending.push(element.shadowRoot);
        }
      } catch (error) {
        namespace.warn?.('Nie udało się przeanalizować fragmentu strony rejestracji.', error);
      }
    }
    return results;
  }

  function getAction() {
    try {
      const url = new URL(location.href);
      return normalize(url.searchParams.get('_action') || url.searchParams.get('action') || '');
    } catch {
      return '';
    }
  }

  function findPageRoot() {
    const candidates = deepQuery(document, '.usos-ui, #layout-main-content, main')
      .filter((element) => element.isConnected && textOf(element).length > 20);
    if (!candidates.length) return document.body;

    // Prefer the smallest meaningful content root to avoid styling the whole shell.
    return candidates.sort((a, b) => textOf(a).length - textOf(b).length)[0];
  }

  function routeMatches(root) {
    const action = getAction();
    if (/rejestr|egzamin|koszyk|registration|enrol/.test(action)) return true;

    const headings = deepQuery(root || document, 'h1,h2,h3,h4,h5,[role="heading"],.page-title,.tytul');
    return headings.some((heading) => {
      const value = normalize(textOf(heading));
      return /rejestracj|koszyk rejestr|kalendarz rejestr|rejestracje na egzaminy|bezposrednio do grup|preferencje grup/.test(value);
    });
  }

  function markHeadings(root) {
    const headings = deepQuery(root, 'h1,h2,h3,h4,h5,[role="heading"]');
    for (const heading of headings) {
      const text = textOf(heading);
      if (!text || text.length > 150) continue;
      heading.setAttribute(HEADING_MARKER, 'true');
      markedHeadings.add(heading);
    }
  }

  function isCalendarTable(table, rows, text) {
    const normalized = normalize(text);
    const weekdayMatches = (normalized.match(/poniedzialek|wtorek|sroda|czwartek|piatek|sobota|niedziela/g) || []).length;
    const columnCount = Math.max(0, ...rows.slice(0, 3).map((row) => row.querySelectorAll(':scope > th, :scope > td').length));
    return weekdayMatches >= 3 || (rows.length >= 6 && columnCount >= 5 && CALENDAR_WORDS.test(normalized));
  }

  function isEnhanceableTable(table) {
    if (!table?.isConnected || table.closest('usos-timetable, .um-week-agenda, .um-dashboard-shell')) return false;
    const rows = Array.from(table.querySelectorAll('tr')).filter((row) => row.closest('table') === table);
    if (rows.length < 3) return false;

    const text = textOf(table);
    if (text.length < 30 || isCalendarTable(table, rows, text)) return false;

    const interactive = Boolean(table.querySelector('a,button,input,select,[role="button"]'));
    const hasRegistrationContext = CONTEXT_WORDS.test(text);
    const hasStructuredRows = rows.some((row) => row.querySelectorAll(':scope > td').length >= 2);
    return hasStructuredRows && (hasRegistrationContext || interactive);
  }

  function getDataRows(table) {
    return Array.from(table.querySelectorAll('tr')).filter((row) => {
      if (row.closest('table') !== table) return false;
      const cells = Array.from(row.children).filter((cell) => /^(TD|TH)$/.test(cell.tagName));
      if (!cells.length || cells.every((cell) => cell.tagName === 'TH')) return false;
      if (cells.length === 1 && Number(cells[0].getAttribute('colspan') || 1) > 1) return false;
      return textOf(row).length > 3;
    });
  }

  function getRowStatus(row) {
    const text = textOf(row);
    const normalized = normalize(text);
    // Avoid treating explicit negative wording as a confirmed registration.
    if (/niezarejestrowan|nie\s+zapisano|niezapisany|nie\s+jest\s+zapisany/.test(normalized)) return 'unknown';
    for (const rule of STATUS_RULES) {
      if (rule.pattern.test(text)) return rule.key;
    }
    return 'unknown';
  }

  function createToolbar(table, state) {
    const toolbar = document.createElement('section');
    toolbar.className = TOOLBAR_CLASS;
    toolbar.setAttribute(TOOLBAR_MARKER, 'true');
    toolbar.setAttribute('aria-label', 'Wyszukiwanie i filtrowanie rejestracji');

    const heading = document.createElement('div');
    heading.className = 'um-registration-toolbar-heading';
    const title = document.createElement('strong');
    title.textContent = 'Przegląd pozycji';
    const description = document.createElement('span');
    description.textContent = 'Wyszukuj przedmioty, grupy i terminy w bieżącym zestawieniu.';
    heading.append(title, description);

    const controls = document.createElement('div');
    controls.className = 'um-registration-toolbar-controls';

    const searchLabel = document.createElement('label');
    searchLabel.className = 'um-registration-search';
    searchLabel.textContent = 'Szukaj';
    const search = document.createElement('input');
    search.type = 'search';
    search.placeholder = 'Nazwa przedmiotu, kod, grupa…';
    search.autocomplete = 'off';
    search.setAttribute('aria-label', 'Szukaj w rejestracji');
    searchLabel.appendChild(search);

    const filterLabel = document.createElement('label');
    filterLabel.className = 'um-registration-filter';
    filterLabel.textContent = 'Status';
    const filter = document.createElement('select');
    filter.setAttribute('aria-label', 'Filtruj po statusie rejestracji');
    const allOption = document.createElement('option');
    allOption.value = 'all';
    allOption.textContent = 'Wszystkie pozycje';
    filter.appendChild(allOption);
    for (const rule of STATUS_RULES) {
      const option = document.createElement('option');
      option.value = rule.key;
      option.textContent = rule.label;
      filter.appendChild(option);
    }
    filterLabel.appendChild(filter);

    const count = document.createElement('span');
    count.className = 'um-registration-result-count';
    count.setAttribute('aria-live', 'polite');

    controls.append(searchLabel, filterLabel);
    toolbar.append(heading, controls, count);

    const parent = table.parentNode;
    if (parent) parent.insertBefore(toolbar, table);

    state.toolbar = toolbar;
    state.search = search;
    state.filter = filter;
    state.count = count;
    search.addEventListener('input', () => applyTableFilter(state));
    // The toolbar can be inserted inside a native USOS form. Enter in a
    // search field must never submit that form or trigger a registration action.
    search.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') event.preventDefault();
    });
    filter.addEventListener('change', () => applyTableFilter(state));
  }

  function applyTableFilter(state) {
    if (!state?.table?.isConnected) return;
    const query = normalize(state.search?.value || '');
    const status = state.filter?.value || 'all';
    let visibleCount = 0;

    for (const row of state.rows) {
      if (!row.isConnected) continue;
      const matchesText = !query || normalize(textOf(row)).includes(query);
      const matchesStatus = status === 'all' || row.dataset.umRegistrationStatus === status;
      const shouldHide = !(matchesText && matchesStatus);
      if (shouldHide) row.setAttribute(HIDDEN_MARKER, 'true');
      else row.removeAttribute(HIDDEN_MARKER);
      if (!shouldHide) visibleCount += 1;
    }

    const total = state.rows.filter((row) => row.isConnected).length;
    if (state.count) {
      const label = `Wyświetlono ${visibleCount} z ${total} pozycji`;
      if (state.count.textContent !== label) state.count.textContent = label;
    }
  }

  function syncTable(table) {
    let state = tableStates.get(table);
    if (!state) {
      state = { table, rows: [], toolbar: null, search: null, filter: null, count: null };
      tableStates.set(table, state);
      table.setAttribute(TABLE_MARKER, 'true');
      createToolbar(table, state);
    }

    const rows = getDataRows(table);
    for (const row of rows) {
      const status = getRowStatus(row);
      if (row.dataset.umRegistrationStatus !== status) row.dataset.umRegistrationStatus = status;
      if (!state.rows.includes(row)) state.rows.push(row);
    }
    state.rows = state.rows.filter((row) => row.isConnected && row.closest('table') === table);
    applyTableFilter(state);
  }

  function decorateTables(root) {
    const tables = deepQuery(root, 'table').filter(isEnhanceableTable);
    const activeTables = new Set(tables);
    for (const table of tables) syncTable(table);

    for (const [table, state] of tableStates) {
      if (!activeTables.has(table) || !table.isConnected) restoreTable(table, state);
    }
  }

  function restoreTable(table, state) {
    state?.toolbar?.remove();
    for (const row of state?.rows || []) {
      row.removeAttribute(HIDDEN_MARKER);
      delete row.dataset.umRegistrationStatus;
    }
    table?.removeAttribute(TABLE_MARKER);
    tableStates.delete(table);
  }

  function applyFormStyles(root) {
    // Mark native controls and field groups without changing names, values,
    // submit handlers, form ownership, or the order of native controls.
    for (const element of deepQuery(root, 'fieldset,form')) {
      if (element.closest('.um-registration-toolbar')) continue;
      element.setAttribute('data-usos-modernizer-registration-form', 'true');
    }
  }

  function refresh() {
    queued = false;
    if (!active || !enabled) return;

    const root = findPageRoot();
    if (!routeMatches(root)) {
      restoreAll();
      return;
    }

    if (currentRoot && currentRoot !== root) restoreAll();
    currentRoot = root;
    document.documentElement.classList.add(PAGE_CLASS);
    markHeadings(root);
    applyFormStyles(root);
    decorateTables(root);
  }

  function scheduleRefresh() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(refresh);
  }

  function restoreAll() {
    for (const [table, state] of Array.from(tableStates.entries())) restoreTable(table, state);
    for (const heading of markedHeadings) heading.removeAttribute(HEADING_MARKER);
    markedHeadings.clear();
    for (const element of deepQuery(document, '[data-usos-modernizer-registration-form="true"]')) {
      element.removeAttribute('data-usos-modernizer-registration-form');
    }
    document.documentElement.classList.remove(PAGE_CLASS);
    currentRoot = null;
  }

  function start(settings = {}) {
    enabled = settings.redesignRegistrations !== false;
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
    restoreAll();
    queued = false;
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.registrations = { start, stop };
})();
