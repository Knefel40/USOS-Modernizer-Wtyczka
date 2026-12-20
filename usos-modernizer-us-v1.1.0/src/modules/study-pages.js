(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PAGE_CLASSES = [
    'usos-modernizer-groups-page',
    'usos-modernizer-attachments-page',
    'usos-modernizer-stage-overview-page',
    'usos-modernizer-stage-detail-page',
    'usos-modernizer-catalog-results-page',
    'usos-modernizer-assessments-page',
    'usos-modernizer-applications-page',
    'usos-modernizer-decisions-page'
  ];
  const MARKERS = [
    'data-usos-modernizer-group-section',
    'data-usos-modernizer-group-table',
    'data-usos-modernizer-group-row',
    'data-usos-modernizer-attachment-table',
    'data-usos-modernizer-stage-layout',
    'data-usos-modernizer-stage-layout-ancestor',
    'data-usos-modernizer-stage-meta',
    'data-usos-modernizer-stage-section',
    'data-usos-modernizer-catalog-query',
    'data-usos-modernizer-catalog-notice',
    'data-usos-modernizer-catalog-results',
    'data-usos-modernizer-assessment-table',
    'data-usos-modernizer-assessment-toolbar',
    'data-usos-modernizer-assessment-status',
    'data-usos-modernizer-workflow-table',
    'data-usos-modernizer-workflow-form',
    'data-usos-modernizer-workflow-notice',
    'data-usos-modernizer-workflow-detail',
    'data-usos-modernizer-workflow-status'
  ];

  let active = false;
  let enabled = true;
  let observer = null;
  let queued = false;
  let currentPageClass = '';
  const marked = new Map();
  const CODE_PATTERN = /\[[A-Z0-9][A-Z0-9-]{3,}\]/i;

  function normalize(value) {
    return String(value || '')
      .replace(/[łŁ]/g, (character) => character === 'Ł' ? 'L' : 'l')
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

  function getPageRoot() {
    return document.querySelector('.usos-ui') || document.querySelector('#layout-main-content') || document.body;
  }

  function findHeading(root, predicate) {
    const selector = 'h1,h2,h3,h4,h5,[role="heading"],.page-title,.tytul';
    return Array.from(root.querySelectorAll(selector)).find((element) => {
      if (!element.isConnected) return false;
      const value = normalize(textOf(element));
      return value && predicate(value);
    }) || null;
  }

  function classifyPage(root) {
    const headings = Array.from(root.querySelectorAll('h1,h2,h3,h4,h5,[role="heading"],.page-title,.tytul'))
      .map((element) => normalize(textOf(element)))
      .filter(Boolean);
    const title = headings.slice(0, 5).join(' | ');

    if (/szczegolowe informacje o zaliczeniu etapu/.test(title)) return 'usos-modernizer-stage-detail-page';
    if (/zaliczenia etapow/.test(title)) return 'usos-modernizer-stage-overview-page';
    if (/podpiecia/.test(title)) return 'usos-modernizer-attachments-page';
    if (/moje zajecia/.test(title)) return 'usos-modernizer-groups-page';
    if (/wyniki wyszukiwania/.test(title)) return 'usos-modernizer-catalog-results-page';
    if (/sprawdzian/.test(title) || isAssessmentRoute()) return 'usos-modernizer-assessments-page';
    if (headings.some((value) => /podan|wniosk/.test(value)) || isApplicationsRoute()) {
      return 'usos-modernizer-applications-page';
    }
    if (headings.some((value) => /decyzj/.test(value)) || isDecisionsRoute()) {
      return 'usos-modernizer-decisions-page';
    }
    return '';
  }

  function getActionRoute() {
    try {
      const url = new URL(location.href);
      return normalize(`${url.searchParams.get('_action') || ''} ${url.searchParams.get('action') || ''} ${url.pathname}`);
    } catch {
      return '';
    }
  }

  function isApplicationsRoute() {
    return /(?:^|[\s/])(?:podania|wnioski)(?:[\s/]|$)/i.test(getActionRoute());
  }

  function isDecisionsRoute() {
    return /(?:^|[\s/])decyzje(?:[\s/]|$)/i.test(getActionRoute());
  }

  function isAssessmentRoute() {
    try {
      const url = new URL(location.href);
      const action = url.searchParams.get('_action') || url.searchParams.get('action') || '';
      // Restrict route matching to the dedicated student assessment area. In
      // particular, do not classify exam registration pages as assessments.
      return /(?:^|\/)sprawdziany(?:\/|$)/i.test(action);
    } catch {
      return false;
    }
  }

  function setMarker(element, name, value = 'true') {
    if (!element || !element.isConnected) return;
    if (!marked.has(element)) marked.set(element, new Set());
    const markerSet = marked.get(element);
    if (!markerSet.has(name)) markerSet.add(name);
    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  }

  function clearMarkers() {
    for (const [element, names] of marked.entries()) {
      for (const name of names) element.removeAttribute(name);
    }
    marked.clear();
  }

  function setPageClass(pageClass) {
    if (pageClass === currentPageClass) return;
    document.documentElement.classList.remove(...PAGE_CLASSES);
    if (pageClass) document.documentElement.classList.add(pageClass);
    currentPageClass = pageClass;
    clearMarkers();
  }

  function markGroupList(root) {
    const heading = findHeading(root, (value) => value.includes('grupy, ktorych jestem uczestnikiem'));
    if (!heading) return;

    setMarker(heading, 'data-usos-modernizer-group-section');

    // Prefer the actual table when the USOS view uses tabular rows.
    let ancestor = heading;
    for (let depth = 0; depth < 9 && ancestor; depth += 1, ancestor = ancestor.parentElement) {
      const table = ancestor.matches?.('table') ? ancestor : ancestor.querySelector?.('table');
      if (table) {
        const rows = Array.from(table.querySelectorAll('tr')).filter((row) => CODE_PATTERN.test(textOf(row)));
        if (rows.length >= 2) {
          setMarker(table, 'data-usos-modernizer-group-table');
          for (const row of rows) setMarker(row, 'data-usos-modernizer-group-row');
          return;
        }
      }

      const items = Array.from(ancestor.children || []).filter((child) =>
        CODE_PATTERN.test(textOf(child)) && textOf(child).length > 45
      );
      if (items.length >= 2) {
        setMarker(ancestor, 'data-usos-modernizer-group-section');
        for (const item of items) setMarker(item, 'data-usos-modernizer-group-row', 'block');
        return;
      }
    }
  }

  function markAttachmentTables(root) {
    const tables = Array.from(root.querySelectorAll('table'));
    for (const table of tables) {
      const value = normalize(textOf(table));
      if (value.includes('podpiecie pod program') || value.includes('podpiecie pod etap')) {
        setMarker(table, 'data-usos-modernizer-attachment-table');
      }
    }
  }

  function markStageDetail(root) {
    const heading = findHeading(root, (value) => value.includes('szczegolowe informacje o zaliczeniu etapu'));
    if (!heading) return;

    // The legacy stage-detail view constrains not only the content node but
    // also one or more of its parent wrappers (typically to about 700px).
    // Expanding only the innermost node therefore cannot use the main panel.
    // Find the narrow common container that owns all three sections, then
    // mark every ancestor up to .usos-ui so CSS can release the full chain.
    const layoutCandidates = Array.from(root.querySelectorAll('div,section,article,main,fieldset'))
      .filter((element) => {
        const value = normalize(textOf(element));
        if (!value.includes('wymagania punktowe') || !value.includes('wymagania przedmiotowe') || !value.includes('podsumowanie')) return false;
        const rect = element.getBoundingClientRect?.();
        return Boolean(rect && rect.width > 0 && rect.height > 260);
      })
      .sort((a, b) => {
        function depthValue(element) {
          let count = 0;
          let current = element;
          while (current && current !== root) { count += 1; current = current.parentElement; }
          return count;
        }
        return depthValue(b) - depthValue(a);
      });

    const stageLayout = layoutCandidates[0] || root;
    if (stageLayout === root) {
      setMarker(root, 'data-usos-modernizer-stage-layout');
    } else {
      setMarker(stageLayout, 'data-usos-modernizer-stage-layout');
      for (let ancestor = stageLayout.parentElement; ancestor; ancestor = ancestor.parentElement) {
        setMarker(ancestor, 'data-usos-modernizer-stage-layout-ancestor');
        if (ancestor === root) break;
      }
    }

    const metaCandidates = Array.from(root.querySelectorAll('div,section,article,fieldset,table'))
      .filter((element) => {
        const value = normalize(textOf(element));
        return value.includes('program:') && value.includes('etap:') && value.includes('cykl realizacji:');
      })
      .sort((a, b) => textOf(a).length - textOf(b).length);
    if (metaCandidates[0]) setMarker(metaCandidates[0], 'data-usos-modernizer-stage-meta');

    const sectionNames = [
      ['wymagania punktowe', 'points'],
      ['wymagania przedmiotowe', 'subjects'],
      ['podsumowanie', 'summary']
    ];
    const textCandidates = Array.from(root.querySelectorAll('h2,h3,h4,h5,legend,th,strong,b,div,section,article'));
    for (const [needle, type] of sectionNames) {
      const label = textCandidates.find((element) => normalize(textOf(element)) === needle);
      if (!label) continue;
      const container = label.closest('section,article,fieldset') || label.parentElement;
      if (container && container !== root) setMarker(container, 'data-usos-modernizer-stage-section', type);
    }
  }

  function markCatalogResults(root) {
    const queryLabel = Array.from(root.querySelectorAll('h2,h3,h4,legend,th,td,strong,b,div,span,label,p'))
      .find((element) => normalize(textOf(element)) === 'twoje zapytanie:');
    if (queryLabel) {
      let ancestor = queryLabel;
      for (let depth = 0; depth < 6 && ancestor && ancestor !== root; depth += 1, ancestor = ancestor.parentElement) {
        if (ancestor.querySelector?.('input,textarea')) {
          setMarker(ancestor, 'data-usos-modernizer-catalog-query');
          break;
        }
      }
    }

    const notice = Array.from(root.querySelectorAll('[role="alert"],[role="status"],info-box,.info-box,.alert,.notice,.notification,div,section'))
      .find((element) => {
        const value = normalize(textOf(element));
        return value.includes('znaleziono wiele osob') || value.includes('znaleziono wiele wynikow') || value.includes('ponizsza lista zawiera');
      });
    if (notice) setMarker(notice, 'data-usos-modernizer-catalog-notice');

    const tables = Array.from(root.querySelectorAll('table'));
    const resultTable = tables
      .map((table) => ({ table, rows: table.querySelectorAll('tr').length, textLength: textOf(table).length }))
      .filter((entry) => entry.rows >= 3 && entry.textLength > 120)
      .sort((a, b) => (b.rows * 100 + b.textLength) - (a.rows * 100 + a.textLength))[0]?.table;
    if (resultTable) setMarker(resultTable, 'data-usos-modernizer-catalog-results');
  }

  function markAssessmentView(root) {
    const tables = Array.from(root.querySelectorAll('table'));
    for (const table of tables) {
      const value = normalize(textOf(table));
      const rowCount = table.querySelectorAll('tbody tr, tr').length;
      const headerText = normalize(Array.from(table.querySelectorAll('thead th, thead td, tr:first-child th, tr:first-child td'))
        .map(textOf).join(' '));
      const assessmentTerms = /sprawdzian|zadanie|egzamin|termin|ocena|punkty|przedmiot|data/.test(`${headerText} ${value}`);
      if (rowCount >= 2 && assessmentTerms && textOf(table).length > 45) {
        setMarker(table, 'data-usos-modernizer-assessment-table');
      }
    }

    const forms = Array.from(root.querySelectorAll('form'));
    for (const form of forms) {
      const controls = form.querySelectorAll('input:not([type="hidden"]), select, textarea');
      if (!controls.length) continue;
      const value = normalize(textOf(form));
      if (/szukaj|filtr|status|przedmiot|termin|sprawdzian|egzamin/.test(value)) {
        setMarker(form, 'data-usos-modernizer-assessment-toolbar');
      }
    }

    // Mark only compact, leaf-like status labels. Text and form values remain
    // untouched; the marker is used solely to add a visual status treatment.
    const statusMap = new Map([
      ['zapisany', 'success'],
      ['zarejestrowany', 'success'],
      ['zaliczony', 'success'],
      ['zakończony', 'success'],
      ['zrealizowany', 'success'],
      ['oddany', 'success'],
      ['w trakcie', 'active'],
      ['otwarty', 'active'],
      ['oczekuje', 'pending'],
      ['oczekuje na wpis', 'pending'],
      ['niezaliczony', 'danger'],
      ['nieoddany', 'danger'],
      ['anulowany', 'muted'],
      ['niezapisany', 'muted'],
      ['brak oceny', 'muted']
    ]);
    for (const element of root.querySelectorAll('td,span,strong,b,em,small,div')) {
      if (element.children.length > 2) continue;
      const value = normalize(textOf(element));
      if (!value || value.length > 30) continue;
      const status = statusMap.get(value);
      if (status) setMarker(element, 'data-usos-modernizer-assessment-status', status);
    }
  }

  function markWorkflowView(root, kind) {
    const kindTerms = kind === 'applications'
      ? /wniosek|wnioski|podanie|podania|zloz|zlozenie|zalacznik|formularz/
      : /decyzja|decyzje|rozstrzygniecie|uzasadnienie|odwolanie|status/;

    const tables = Array.from(root.querySelectorAll('table'));
    for (const table of tables) {
      const rows = table.querySelectorAll('tr').length;
      const value = normalize(textOf(table));
      const headers = normalize(Array.from(table.querySelectorAll('thead th, thead td, tr:first-child th, tr:first-child td'))
        .map(textOf).join(' '));
      if (rows >= 2 && value.length > 35 && (kindTerms.test(`${headers} ${value}`) || rows >= 3)) {
        setMarker(table, 'data-usos-modernizer-workflow-table');
      }
    }

    const forms = Array.from(root.querySelectorAll('form'));
    for (const form of forms) {
      const controls = form.querySelectorAll('input:not([type="hidden"]), select, textarea, button');
      if (!controls.length) continue;
      const value = normalize(textOf(form));
      const labels = normalize(Array.from(form.querySelectorAll('label, legend, th, h2, h3, h4, strong'))
        .map(textOf).join(' '));
      if (kindTerms.test(`${value} ${labels}`) || form.querySelector('input[type="file"], textarea')) {
        setMarker(form, 'data-usos-modernizer-workflow-form');
      }
    }

    const noticeTerms = kind === 'applications'
      ? /brak (?:wniosk|podan)|nie (?:zlozono|wyslano|znaleziono)|wniosek.*(?:oczekuje|zostal)|podanie.*(?:oczekuje|zostal)|informacj.*wniosk/
      : /brak decyzj|nie (?:wydano|znaleziono)|decyzj.*(?:oczekuje|wydan|zostal)|informacj.*decyzj/;
    const noticeCandidates = Array.from(root.querySelectorAll('[role="alert"],[role="status"],info-box,.info-box,.alert,.notice,.notification,div,section,p'))
      .filter((element) => {
        if (element.children.length > 5) return false;
        const value = normalize(textOf(element));
        return value.length >= 15 && value.length <= 420 && noticeTerms.test(value);
      })
      .sort((a, b) => textOf(a).length - textOf(b).length);
    if (noticeCandidates[0]) setMarker(noticeCandidates[0], 'data-usos-modernizer-workflow-notice');

    // Detail views often contain label/value pairs rather than a table.
    // Mark the smallest useful container that groups several of those fields.
    const detailTerms = kind === 'applications'
      ? /numer wniosku|numer podania|data zlozenia|status wniosku|status podania|uzasadnienie|zalaczniki|tresc wniosku/
      : /numer decyzji|data decyzji|status decyzji|uzasadnienie|rozstrzygniecie|data wydania/;
    const detailCandidates = Array.from(root.querySelectorAll('dl, fieldset, section, article, table, div'))
      .filter((element) => {
        const value = normalize(textOf(element));
        if (!value || value.length < 45 || value.length > 2200) return false;
        const rect = element.getBoundingClientRect?.();
        if (rect && (rect.width === 0 || rect.height === 0)) return false;
        return detailTerms.test(value);
      })
      .sort((a, b) => textOf(a).length - textOf(b).length);
    if (detailCandidates[0]) setMarker(detailCandidates[0], 'data-usos-modernizer-workflow-detail');

    const statusMap = new Map([
      ['zlozony', 'success'],
      ['zlozona', 'success'],
      ['zaakceptowana', 'success'],
      ['wyslany', 'success'],
      ['zaakceptowany', 'success'],
      ['pozytywna', 'success'],
      ['pozytywnie rozpatrzony', 'success'],
      ['pozytywna decyzja', 'success'],
      ['wydana', 'success'],
      ['w trakcie', 'active'],
      ['rozpatrywany', 'active'],
      ['w rozpatrywaniu', 'active'],
      ['oczekuje', 'pending'],
      ['oczekuje na rozpatrzenie', 'pending'],
      ['uzupelnij', 'pending'],
      ['odrzucony', 'danger'],
      ['odrzucona', 'danger'],
      ['negatywna', 'danger'],
      ['cofniety', 'muted'],
      ['wycofany', 'muted'],
      ['wycofana', 'muted'],
      ['anulowany', 'muted'],
      ['brak decyzji', 'muted']
    ]);
    for (const element of root.querySelectorAll('td, span, strong, b, em, small, div')) {
      if (element.children.length > 2) continue;
      const value = normalize(textOf(element));
      if (!value || value.length > 42) continue;
      const status = statusMap.get(value);
      if (status) setMarker(element, 'data-usos-modernizer-workflow-status', status);
    }
  }

  function scan() {
    if (!active || !enabled) return;
    const root = getPageRoot();
    if (!root?.querySelectorAll) return;

    const pageClass = classifyPage(root);
    setPageClass(pageClass);
    if (!pageClass) return;

    if (pageClass === 'usos-modernizer-groups-page') markGroupList(root);
    if (pageClass === 'usos-modernizer-attachments-page') markAttachmentTables(root);
    if (pageClass === 'usos-modernizer-stage-detail-page') markStageDetail(root);
    if (pageClass === 'usos-modernizer-catalog-results-page') markCatalogResults(root);
    if (pageClass === 'usos-modernizer-assessments-page') markAssessmentView(root);
    if (pageClass === 'usos-modernizer-applications-page') markWorkflowView(root, 'applications');
    if (pageClass === 'usos-modernizer-decisions-page') markWorkflowView(root, 'decisions');
  }

  function scheduleScan() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scan();
    });
  }

  function start(nextSettings = {}) {
    enabled = nextSettings.enabled !== false && nextSettings.redesignStudyPages !== false;
    if (!enabled) return;
    if (active) {
      scheduleScan();
      return;
    }
    active = true;
    scan();
    observer = new MutationObserver(scheduleScan);
    if (document.documentElement) {
      observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    }
    namespace.log?.('Aktywowano dopracowanie podstron studenckich UŚ.');
  }

  function stop() {
    if (!active && !currentPageClass && marked.size === 0) return;
    active = false;
    queued = false;
    observer?.disconnect();
    observer = null;
    document.documentElement.classList.remove(...PAGE_CLASSES);
    currentPageClass = '';
    clearMarkers();
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.studyPages = { start, stop };
})();
