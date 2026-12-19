(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PAGE_CLASSES = [
    'usos-modernizer-groups-page',
    'usos-modernizer-attachments-page',
    'usos-modernizer-stage-overview-page',
    'usos-modernizer-stage-detail-page',
    'usos-modernizer-catalog-results-page'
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
    'data-usos-modernizer-catalog-results'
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
    return '';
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
