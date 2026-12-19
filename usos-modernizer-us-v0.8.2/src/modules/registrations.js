(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PAGE_CLASS = 'usos-modernizer-registration-page';
  const HEADING_MARKER = 'data-usos-modernizer-registration-heading';
  const TABLE_MARKER = 'data-usos-modernizer-registration-table';
  const HIDDEN_MARKER = 'data-usos-modernizer-registration-hidden';
  const TOOLBAR_CLASS = 'um-registration-toolbar';
  const TOOLBAR_MARKER = 'data-usos-modernizer-registration-toolbar';
  const INFO_FOOTER_CLASS = 'um-registration-info-footer';
  const INFO_FOOTER_MARKER = 'data-usos-modernizer-registration-info-footer';
  const INFO_ITEM_CLASS = 'um-registration-info-item';
  const INFO_ITEM_MARKER = 'data-usos-modernizer-registration-info-item';
  const INFO_MOVED_MARKER = 'data-usos-modernizer-registration-info-moved';
  const INFO_DUPLICATE_MARKER = 'data-usos-modernizer-registration-info-duplicate';

  const CONTEXT_WORDS = /przedmiot|grup|rejestr|egzamin|koszyk|zapis|termin|limit|miejsc|student|kurs|zaj[eę]ci/i;
  const CALENDAR_WORDS = /poniedzia[lł]ek|wtorek|[śs]roda|czwartek|pi[aą]tek|sobota|niedziela/i;
  const INFORMATION_PATTERNS = [
    /ponizsza lista uwzglednia/,
    /na tej stronie widzisz liste przedmiotow/,
    /lista uwzglednia rowniez te przedmioty/,
    /w tej chwili usosweb nie udostepnia/,
    /informacj(?:e|i) o terminach i zasadach rejestracji/,
    /pelna lista wszystkich rejestracji jest dostepna/
  ];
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
  let movedInformation = new Map();
  let informationFooter = null;
  let informationFooterRoot = null;
  let currentRouteUrl = null;
  let nextControlId = 0;
  const informationByFingerprint = new Map();
  const duplicateInformation = new Map();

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
    // USOS UŚ renders the page body inside .usos-ui. Prefer this stable host
    // rather than sorting candidates by text length: adding the information
    // footer changes text length and could otherwise select a different root
    // on every MutationObserver pass.
    const pageBody = deepQuery(document, '.usos-ui').find((element) => element.isConnected);
    if (pageBody) return pageBody;

    const mainContent = deepQuery(document, '#layout-main-content').find((element) => element.isConnected);
    if (mainContent) return mainContent;

    const main = deepQuery(document, 'main').find((element) => element.isConnected && textOf(element).length > 20);
    return main || document.body;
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

  function isInsideInformationFooter(element) {
    let current = element;
    while (current) {
      if (current.nodeType === Node.ELEMENT_NODE && current.classList?.contains(INFO_FOOTER_CLASS)) return true;
      const root = current.getRootNode?.();
      current = current.parentElement || root?.host || null;
    }
    return false;
  }

  function isInsideInfoBox(element) {
    let current = element;
    while (current) {
      if (current.nodeType === Node.ELEMENT_NODE && current.tagName?.toLowerCase() === 'info-box') return true;
      const root = current.getRootNode?.();
      current = current.parentElement || root?.host || null;
    }
    return false;
  }

  function matchesInformationText(element) {
    const value = normalize(textOf(element));
    return value.length >= 45 && INFORMATION_PATTERNS.some((pattern) => pattern.test(value));
  }

  function isSafeInformationContainer(element, root) {
    if (!element?.isConnected || element === root || isInsideInformationFooter(element) || isInsideInfoBox(element)) return false;
    if (element.closest?.('table,form,fieldset,.um-registration-toolbar,.um-registration-info-footer')) return false;
    if (element.querySelector?.('table,form,fieldset')) return false;
    if (element.matches?.('main,#layout-main-content,.usos-ui,table,form,fieldset')) return false;
    return true;
  }

  function findInformationalElements(root) {
    const found = new Set();

    // USOS UŚ uses an <info-box> web component for the longer explanatory
    // notices visible on the registration calendar, basket and course views.
    for (const element of deepQuery(root, 'info-box')) {
      if (element.isConnected && !isInsideInformationFooter(element)) found.add(element);
    }

    // Some registration details use a regular alert/notice container instead
    // of <info-box>. Match only known explanatory messages, not action panels,
    // filters, tables, forms or registration controls.
    const semanticCandidates = deepQuery(root,
      '[role="alert"],[role="status"],.alert,.notice,.notification,.komunikat,.info-message,.uwb-alert,.uwb-info'
    );
    for (const element of semanticCandidates) {
      if (!isSafeInformationContainer(element, root)) continue;
      if (matchesInformationText(element)) found.add(element);
    }

    // Fallback for USOS notices without a stable class or ARIA role. Select
    // the smallest block-level container carrying one of the known messages.
    const textCandidates = deepQuery(root, 'div,section,aside,article')
      .filter((element) => {
        if (!isSafeInformationContainer(element, root)) return false;
        if (element.matches?.('.um-registration-info-item')) return false;
        const value = textOf(element);
        return value.length >= 45 && value.length <= 1800 && matchesInformationText(element);
      })
      .sort((a, b) => textOf(a).length - textOf(b).length);

    // When a notice includes a dismiss button or supporting link, move the
    // surrounding notice block so that its complete message stays together.
    for (const candidate of textCandidates) {
      const hasRelatedControl = Boolean(candidate.querySelector?.('a[href],button,[role="button"]'));
      if (!hasRelatedControl) continue;
      const alreadyCovered = Array.from(found).some((element) => element !== candidate && element.contains(candidate));
      const coversSelected = Array.from(found).some((element) => element !== candidate && candidate.contains(element));
      if (!alreadyCovered && !coversSelected) found.add(candidate);
    }

    for (const candidate of textCandidates) {
      // Do not move a nested piece of a notice when a semantic notice wrapper
      // has already been selected, and never move a page-level ancestor.
      const alreadyCovered = Array.from(found).some((element) => element !== candidate && element.contains(candidate));
      const coversSelected = Array.from(found).some((element) => element !== candidate && candidate.contains(element));
      if (!alreadyCovered && !coversSelected) found.add(candidate);
    }

    // Keep document order when several notices are found on the same page.
    return Array.from(found).sort((a, b) => {
      if (a === b) return 0;
      const position = a.compareDocumentPosition(b);
      if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
  }

  function isWithinRoot(element, root) {
    let current = element;
    while (current) {
      if (current === root) return true;
      const treeRoot = current.getRootNode?.();
      current = current.parentElement || treeRoot?.host || null;
    }
    return false;
  }

  function informationFingerprint(element) {
    // <info-box> renders its message in an open Shadow DOM, so the host's
    // textContent can be empty. Read the rendered shadow content when present
    // and use deepQuery for links embedded in the same component.
    const source = element.shadowRoot || element;
    const text = normalize(textOf(source) || source.textContent || textOf(element));
    const links = deepQuery(element, 'a[href]')
      .map((link) => link.getAttribute('href') || '')
      .filter(Boolean)
      .sort()
      .join('|');
    return `${text}::${links}`;
  }

  function createInformationFooter(root) {
    // Reuse a connected footer anywhere inside this page root. A single
    // page-level destination prevents one footer per nested USOS wrapper.
    if (informationFooter?.isConnected && isWithinRoot(informationFooter, root)) {
      informationFooterRoot = root;
      return informationFooter;
    }

    const existing = deepQuery(root, `.${INFO_FOOTER_CLASS}`)
      .find((element) => element.isConnected);
    if (existing) {
      informationFooter = existing;
      informationFooterRoot = root;
      return existing;
    }

    // Clean up a stale footer from a previous content root before creating a
    // new one. It should never remain visible beside the current footer.
    if (informationFooter?.isConnected) informationFooter.remove();

    const footer = document.createElement('section');
    footer.className = INFO_FOOTER_CLASS;
    footer.setAttribute(INFO_FOOTER_MARKER, 'true');
    footer.setAttribute('role', 'region');
    footer.setAttribute('aria-label', 'Informacje i objaśnienia dotyczące rejestracji');

    const header = document.createElement('div');
    header.className = 'um-registration-info-footer-heading';
    const title = document.createElement('h2');
    title.textContent = 'Informacje i objaśnienia';
    const description = document.createElement('p');
    description.textContent = 'Komunikaty systemowe i wskazówki dotyczące bieżącego widoku.';
    header.append(title, description);

    const content = document.createElement('div');
    content.className = 'um-registration-info-footer-content';
    footer.append(header, content);
    root.appendChild(footer);

    informationFooter = footer;
    informationFooterRoot = root;
    return footer;
  }

  function relocateInformation(root) {
    const elements = findInformationalElements(root).filter((element) =>
      !element.hasAttribute(INFO_MOVED_MARKER) &&
      !element.hasAttribute(INFO_DUPLICATE_MARKER) &&
      !isInsideInformationFooter(element)
    );
    if (!elements.length) return;

    const footer = createInformationFooter(root);
    const content = footer.querySelector('.um-registration-info-footer-content');
    if (!content) return;

    for (const element of elements) {
      if (!element.isConnected || movedInformation.has(element) || !element.parentNode) continue;
      if (element === root || element.contains(footer) || footer.contains(element)) continue;

      const fingerprint = informationFingerprint(element);
      const existing = informationByFingerprint.get(fingerprint);
      if (existing?.element?.isConnected && footer.contains(existing.element)) {
        // USOS may re-render the same notice after a framework update. Hide
        // that duplicate instead of appending another copy to the footer.
        duplicateInformation.set(element, { hidden: element.hidden });
        element.hidden = true;
        element.setAttribute(INFO_DUPLICATE_MARKER, 'true');
        continue;
      }

      const placeholder = document.createComment('USOS Modernizer: original information position');
      element.parentNode.insertBefore(placeholder, element);

      const item = document.createElement('div');
      item.className = INFO_ITEM_CLASS;
      item.setAttribute(INFO_ITEM_MARKER, 'true');
      element.setAttribute(INFO_MOVED_MARKER, 'true');
      item.appendChild(element);
      content.appendChild(item);

      const state = { placeholder, item, fingerprint };
      movedInformation.set(element, state);
      informationByFingerprint.set(fingerprint, { element, item });
    }
  }

  function restoreInformation() {
    for (const [element, state] of movedInformation) {
      const placeholder = state?.placeholder;
      if (element.isConnected && placeholder?.parentNode) {
        placeholder.parentNode.insertBefore(element, placeholder);
      }
      element.removeAttribute(INFO_MOVED_MARKER);
      placeholder?.remove();
      state?.item?.remove();
    }
    movedInformation.clear();
    informationByFingerprint.clear();

    for (const [element, state] of duplicateInformation) {
      if (element.isConnected) {
        element.hidden = Boolean(state?.hidden);
        element.removeAttribute(INFO_DUPLICATE_MARKER);
      }
    }
    duplicateInformation.clear();

    // There may be a stale footer left by an earlier page-root instance.
    // Remove every extension-owned footer, not only the most recently tracked.
    for (const footer of deepQuery(document, `.${INFO_FOOTER_CLASS}`)) footer.remove();
    informationFooter?.remove();
    informationFooter = null;
    informationFooterRoot = null;
  }

  function markHeadings(root) {
    const headings = deepQuery(root, 'h1,h2,h3,h4,h5,[role="heading"]');
    for (const heading of headings) {
      if (heading.closest?.(`.${INFO_FOOTER_CLASS}`)) continue;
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
    search.id = `um-registration-search-${++nextControlId}`;
    searchLabel.htmlFor = search.id;
    search.placeholder = 'Nazwa przedmiotu, kod, grupa…';
    search.autocomplete = 'off';
    search.setAttribute('aria-label', 'Szukaj w rejestracji');
    searchLabel.appendChild(search);

    const filterLabel = document.createElement('label');
    filterLabel.className = 'um-registration-filter';
    filterLabel.textContent = 'Status';
    const filter = document.createElement('select');
    filter.id = `um-registration-filter-${++nextControlId}`;
    filterLabel.htmlFor = filter.id;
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

    const routeUrl = location.href;
    if (currentRouteUrl !== null && currentRouteUrl !== routeUrl) restoreAll();
    currentRouteUrl = routeUrl;

    // Keep the same page root for the lifetime of a route. Re-selecting the
    // smallest text node after every mutation was the source of repeated
    // footer creation when the footer itself changed the text length.
    let root = currentRoot?.isConnected ? currentRoot : findPageRoot();
    if (!routeMatches(root)) {
      restoreAll();
      currentRouteUrl = routeUrl;
      return;
    }

    if (currentRoot && currentRoot !== root) {
      restoreAll();
      currentRouteUrl = routeUrl;
    }
    currentRoot = root;
    document.documentElement.classList.add(PAGE_CLASS);
    markHeadings(root);
    applyFormStyles(root);
    decorateTables(root);
    relocateInformation(root);
  }

  function scheduleRefresh() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(refresh);
  }

  function restoreAll() {
    restoreInformation();
    for (const [table, state] of Array.from(tableStates.entries())) restoreTable(table, state);
    for (const heading of markedHeadings) heading.removeAttribute(HEADING_MARKER);
    markedHeadings.clear();
    for (const element of deepQuery(document, '[data-usos-modernizer-registration-form="true"]')) {
      element.removeAttribute('data-usos-modernizer-registration-form');
    }
    document.documentElement.classList.remove(PAGE_CLASS);
    currentRoot = null;
    currentRouteUrl = null;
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
