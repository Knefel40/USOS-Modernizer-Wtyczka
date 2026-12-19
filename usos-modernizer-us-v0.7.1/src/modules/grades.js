(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PAGE_CLASS = 'usos-modernizer-grades-page';
  const TABLE_CLASS = 'um-grades-table';
  const TOOLBAR_CLASS = 'um-grades-toolbar';
  const ROW_MARKER = 'data-usos-modernizer-grade-row';
  const FILTERED_MARKER = 'data-usos-modernizer-grade-filtered';
  const SEMESTER_MARKER = 'data-usos-modernizer-grade-semester';
  const TITLE = 'oceny koncowe z przedmiotow';
  // USOS UŚ includes Polish letters in some course codes (for example JŁ).
  const COURSE_CODE = /\[[A-ZĄĆĘŁŃÓŚŹŻ0-9][A-ZĄĆĘŁŃÓŚŹŻ0-9-]{2,}\]/i;
  const GRADE_SIGNAL = /brak ocen|brak oceny|ocena\s*:|\b[wc]\s*:|\blekt(?:orat)?\s*:/i;

  let active = false;
  let enabled = true;
  let observer = null;
  let queued = false;
  let state = null;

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

  function isVisible(element) {
    if (!element?.isConnected) return false;
    const rect = element.getBoundingClientRect?.();
    return !rect || (rect.width > 0 && rect.height > 0);
  }

  function deepQuery(root, selector) {
    const results = [];
    const seenResults = new Set();
    const pending = [root];
    const seenRoots = new Set();

    while (pending.length) {
      const current = pending.pop();
      if (!current || seenRoots.has(current)) continue;
      seenRoots.add(current);

      try {
        if (current.nodeType === Node.ELEMENT_NODE && current.matches?.(selector) && !seenResults.has(current)) {
          results.push(current);
          seenResults.add(current);
        }
        const elements = current.querySelectorAll ? Array.from(current.querySelectorAll('*')) : [];
        for (const element of elements) {
          if (element.matches?.(selector) && !seenResults.has(element)) {
            results.push(element);
            seenResults.add(element);
          }
          if (element.shadowRoot) pending.push(element.shadowRoot);
        }
      } catch (error) {
        namespace.warn?.('Nie udało się przeszukać fragmentu strony ocen.', error);
      }
    }

    return results;
  }

  function findPageRoot() {
    const preferred = deepQuery(document, '.usos-ui')
      .filter((element) => isVisible(element) && normalize(textOf(element)).includes(TITLE));
    if (preferred.length) {
      return preferred.sort((a, b) => textOf(a).length - textOf(b).length)[0];
    }

    const headings = deepQuery(document, 'h1,h2,h3,h4,h5,[role="heading"]')
      .filter((element) => normalize(textOf(element)) === TITLE && isVisible(element));
    for (const heading of headings) {
      const root = heading.closest('.usos-ui, #layout-main-content, main') || heading.parentElement;
      if (root && normalize(textOf(root)).includes(TITLE)) return root;
    }

    return null;
  }

  function isCourseRow(row) {
    const text = textOf(row);
    const normalized = normalize(text);
    if (!text || normalized.includes('oceny koncowe z przedmiotow')) return false;

    const cells = getCells(row);
    const hasDetails = deepQuery(row, 'a,button,[role="link"]').some((element) => {
      const label = normalize(`${textOf(element)} ${element.getAttribute('aria-label') || ''} ${element.getAttribute('title') || ''}`);
      return label.includes('szczegoly') || label.includes('details');
    });
    const hasCourseCode = COURSE_CODE.test(text);
    const hasGradeSignal = GRADE_SIGNAL.test(text);
    const hasGradeCell = cells.some((cell) => GRADE_SIGNAL.test(textOf(cell)));
    const hasCourseLikeFirstCell = cells.length >= 3 && textOf(cells[0]).length > 5;

    // Some UŚ rows use a non-anchor details control, and codes such as JŁ
    // contain Polish letters. Grade markers in a structured 3+ cell row are
    // therefore also a reliable signal that this is a course row.
    return hasDetails || (hasCourseCode && hasGradeSignal) || (hasGradeCell && hasCourseLikeFirstCell);
  }

  function getCells(row) {
    return Array.from(row.children || []).filter((element) => /^(TD|TH)$/.test(element.tagName));
  }

  function getGradeCell(row) {
    const cells = getCells(row);
    const labelled = cells.find((cell) => GRADE_SIGNAL.test(textOf(cell)));
    if (labelled) return labelled;
    if (cells.length >= 3) return cells[cells.length - 2];
    return null;
  }

  function getCourseName(row) {
    const cells = getCells(row);
    const firstCell = cells[0];
    const value = textOf(firstCell || row);
    return value.replace(/\s*\[[A-ZĄĆĘŁŃÓŚŹŻ0-9][A-ZĄĆĘŁŃÓŚŹŻ0-9-]{2,}\]\s*/ig, ' ').replace(/\s+/g, ' ').trim();
  }

  function getGradeState(row) {
    const cell = getGradeCell(row);
    const value = textOf(cell || row);
    const normalized = normalize(value);
    const hasMissing = /brak ocen|brak oceny|nie wystawiono|oczekuje na wpis/.test(normalized);

    // Only inspect the grade column; course codes and semester identifiers must
    // never be mistaken for marks. Multiple components (W/C/Lekt) may have
    // different states, so mixed cells are marked as partially graded.
    const hasGradeValue = /(?:^|\b)(?:[2-5](?:[,.][0-5])?|zal(?:icz\w*)?\.?|niezal(?:icz\w*)?\.?|zw\.?)(?:\b|$)/i.test(value);
    if (hasMissing && hasGradeValue) return 'partial';
    if (hasMissing) return 'pending';
    if (hasGradeValue) return 'graded';
    return 'unknown';
  }

  function addStatusBadge(row, gradeState) {
    const cell = getGradeCell(row);
    if (!cell) return;

    let badge = cell.querySelector(':scope > .um-grade-status');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'um-grade-status';
      cell.appendChild(badge);
    }
    badge.dataset.state = gradeState;
    const label = gradeState === 'pending'
      ? 'Oczekuje na wpis'
      : gradeState === 'graded'
        ? 'Ocena wystawiona'
        : gradeState === 'partial'
          ? 'Częściowo wystawiono'
          : 'Brak informacji';
    if (badge.textContent !== label) badge.textContent = label;
    badge.setAttribute('aria-label', label);
  }

  function findCourseRows(table) {
    return deepQuery(table, 'tr').filter((row) => row.closest?.('table') === table && isCourseRow(row));
  }

  function findBestTable(root) {
    const tables = deepQuery(root, 'table');
    let best = null;
    let bestScore = 0;

    for (const table of tables) {
      const rows = findCourseRows(table);
      if (!rows.length) continue;
      const text = normalize(textOf(table));
      const score = rows.length * 10 + (text.includes('brak ocen') ? 4 : 0) + (text.includes('szczegoly') ? 2 : 0);
      if (score > bestScore) {
        best = table;
        bestScore = score;
      }
    }
    return best;
  }

  function addStat(parent, label, value, tone) {
    const card = document.createElement('div');
    card.className = 'um-grades-stat';
    card.dataset.tone = tone;
    const number = document.createElement('strong');
    number.className = 'um-grades-stat-value';
    number.textContent = String(value);
    const caption = document.createElement('span');
    caption.className = 'um-grades-stat-label';
    caption.textContent = label;
    card.append(number, caption);
    parent.appendChild(card);
  }

  function buildToolbar(table, rows) {
    const toolbar = document.createElement('section');
    toolbar.className = TOOLBAR_CLASS;
    toolbar.setAttribute('aria-label', 'Narzędzia zestawienia ocen końcowych');

    const intro = document.createElement('div');
    intro.className = 'um-grades-toolbar-intro';
    const eyebrow = document.createElement('span');
    eyebrow.className = 'um-grades-eyebrow';
    eyebrow.textContent = 'TWOJE WYNIKI';
    const heading = document.createElement('h2');
    heading.textContent = 'Przegląd ocen końcowych';
    const description = document.createElement('p');
    description.textContent = 'Zestawienie ocen wystawianych na zakończenie przedmiotów. Szczegóły pozostają dostępne w oryginalnym widoku USOS.';
    intro.append(eyebrow, heading, description);

    const stats = document.createElement('div');
    stats.className = 'um-grades-stats';
    const counts = countStates(rows);
    addStat(stats, 'Przedmioty', rows.length, 'total');
    addStat(stats, 'Z wystawioną oceną', counts.graded, 'graded');
    addStat(stats, 'Częściowo ocenione', counts.partial, 'partial');
    addStat(stats, 'Oczekujące na wpis', counts.pending, 'pending');
    if (counts.unknown) addStat(stats, 'Nieustalony status', counts.unknown, 'unknown');

    const controls = document.createElement('div');
    controls.className = 'um-grades-controls';

    const searchLabel = document.createElement('label');
    searchLabel.className = 'um-grades-search';
    searchLabel.textContent = 'Szukaj przedmiotu';
    const search = document.createElement('input');
    search.type = 'search';
    search.placeholder = 'Wpisz nazwę lub kod przedmiotu';
    search.autocomplete = 'off';
    search.setAttribute('aria-label', 'Szukaj przedmiotu lub kodu');
    searchLabel.appendChild(search);

    const filterLabel = document.createElement('label');
    filterLabel.className = 'um-grades-filter';
    filterLabel.textContent = 'Pokaż';
    const filter = document.createElement('select');
    filter.setAttribute('aria-label', 'Filtruj przedmioty według statusu oceny');
    for (const option of [
      ['all', 'Wszystkie przedmioty'],
      ['pending', 'Oczekuje na wpis'],
      ['partial', 'Częściowo wystawiono'],
      ['graded', 'Ocena wystawiona'],
      ['unknown', 'Nieustalony status']
    ]) {
      const node = document.createElement('option');
      node.value = option[0];
      node.textContent = option[1];
      filter.appendChild(node);
    }
    filterLabel.appendChild(filter);

    const result = document.createElement('span');
    result.className = 'um-grades-result-count';
    result.setAttribute('aria-live', 'polite');

    controls.append(searchLabel, filterLabel, result);
    toolbar.append(intro, stats, controls);

    const parent = table.parentNode;
    if (parent) parent.insertBefore(toolbar, table);

    return { toolbar, stats, search, filter, result };
  }

  function countStates(rows) {
    const counts = { pending: 0, partial: 0, graded: 0, unknown: 0 };
    for (const row of rows) {
      const key = row.dataset.umGradesState || 'unknown';
      counts[key in counts ? key : 'unknown'] += 1;
    }
    return counts;
  }

  function updateToolbarStats(toolbar, rows) {
    const stats = toolbar.querySelector('.um-grades-stats');
    if (!stats) return;
    const counts = countStates(rows);
    stats.replaceChildren();
    addStat(stats, 'Przedmioty', rows.length, 'total');
    addStat(stats, 'Z wystawioną oceną', counts.graded, 'graded');
    addStat(stats, 'Częściowo ocenione', counts.partial, 'partial');
    addStat(stats, 'Oczekujące na wpis', counts.pending, 'pending');
    if (counts.unknown) addStat(stats, 'Nieustalony status', counts.unknown, 'unknown');
  }

  function applyFilters() {
    if (!state) return;
    const term = normalize(state.search.value);
    const filter = state.filter.value;
    let visibleCount = 0;

    for (const row of state.rows) {
      if (!row.isConnected) continue;
      const matchesText = !term || normalize(`${getCourseName(row)} ${textOf(row)}`).includes(term);
      const matchesState = filter === 'all' || row.dataset.umGradesState === filter;
      const show = matchesText && matchesState;
      row.toggleAttribute(FILTERED_MARKER, !show);
      if (show) visibleCount += 1;
    }

    // Hide semester labels only when every course row in that semester is filtered out.
    for (const row of state.semesterRows) {
      const followingRows = [];
      let sibling = row.nextElementSibling;
      while (sibling && !sibling.hasAttribute(SEMESTER_MARKER)) {
        if (sibling.hasAttribute(ROW_MARKER)) followingRows.push(sibling);
        sibling = sibling.nextElementSibling;
      }
      const shouldHide = followingRows.length > 0 && followingRows.every((courseRow) => courseRow.hasAttribute(FILTERED_MARKER));
      row.toggleAttribute(FILTERED_MARKER, shouldHide);
    }

    state.result.textContent = `Wyświetlono ${visibleCount} z ${state.rows.length} przedmiotów`;
  }

  function decorateInfo(root) {
    const info = deepQuery(root, 'div,section,blockquote,aside')
      .filter((element) => {
        const text = normalize(textOf(element));
        return text.includes('w tabeli wyswietlane sa wszystkie przedmioty') && text.includes('stare oceny');
      })
      .sort((a, b) => textOf(a).length - textOf(b).length)[0] || null;
    if (info) info.classList.add('um-grades-info');

    const heading = deepQuery(root, 'h1,h2,h3,h4,h5,[role="heading"]')
      .find((element) => normalize(textOf(element)) === TITLE) || null;
    if (heading) heading.classList.add('um-grades-page-title');

    const download = deepQuery(root, 'a,button,input[type="submit"]')
      .find((element) => normalize(textOf(element) || element.value || '').includes('pobierz karte przebiegu studiow')) || null;
    if (download) download.classList.add('um-grades-transcript-action');

    return { info, heading, download };
  }

  function buildSecondaryInfo(table, info, download) {
    if (!info && !download) return { section: null, infoMarker: null, downloadMarker: null };

    const section = document.createElement('section');
    section.className = 'um-grades-secondary';
    section.setAttribute('aria-label', 'Dodatkowe informacje o ocenach');

    const heading = document.createElement('div');
    heading.className = 'um-grades-secondary-heading';
    const title = document.createElement('h2');
    title.textContent = 'Dodatkowe informacje';
    const description = document.createElement('p');
    description.textContent = 'Objaśnienia do zestawienia i dokumenty dotyczące przebiegu studiów.';
    heading.append(title, description);
    section.appendChild(heading);

    let infoMarker = null;
    if (info) {
      const noteCard = document.createElement('div');
      noteCard.className = 'um-grades-secondary-note';
      const noteTitle = document.createElement('h3');
      noteTitle.textContent = 'Jak czytać zestawienie?';
      noteCard.appendChild(noteTitle);
      infoMarker = document.createComment('USOS Modernizer: original grade information position');
      info.parentNode?.insertBefore(infoMarker, info);
      noteCard.appendChild(info);
      section.appendChild(noteCard);
    }

    let downloadMarker = null;
    if (download) {
      const documentCard = document.createElement('div');
      documentCard.className = 'um-grades-secondary-document';
      const documentTitle = document.createElement('h3');
      documentTitle.textContent = 'Karta przebiegu studiów';
      const documentDescription = document.createElement('p');
      documentDescription.textContent = 'Pobierz oficjalny dokument z przebiegiem studiów.';
      documentCard.append(documentTitle, documentDescription);
      downloadMarker = document.createComment('USOS Modernizer: original transcript action position');
      download.parentNode?.insertBefore(downloadMarker, download);
      documentCard.appendChild(download);
      section.appendChild(documentCard);
    }

    if (table.parentNode) table.parentNode.insertBefore(section, table.nextSibling);
    return { section, infoMarker, downloadMarker };
  }

  function decorateTable(table) {
    table.classList.add(TABLE_CLASS);
    const allRows = deepQuery(table, 'tr').filter((row) => row.closest?.('table') === table);
    const courseRows = allRows.filter(isCourseRow);
    const semesterRows = allRows.filter((row) => {
      const value = normalize(textOf(row));
      return value.includes('semestr') && !isCourseRow(row);
    });

    for (const row of semesterRows) {
      row.setAttribute(SEMESTER_MARKER, 'true');
    }

    for (const row of courseRows) {
      row.setAttribute(ROW_MARKER, 'true');
      const gradeState = getGradeState(row);
      row.dataset.umGradesState = gradeState;
      addStatusBadge(row, gradeState);
      const cells = getCells(row);
      const gradeCell = getGradeCell(row);
      const detailCell = cells.find((cell) => deepQuery(cell, 'a,button').some((element) => {
        const label = normalize(`${textOf(element)} ${element.getAttribute('aria-label') || ''}`);
        return label.includes('szczegoly') || label.includes('details');
      })) || cells[cells.length - 1];
      cells.forEach((cell, index) => {
        cell.dataset.umGradesColumn = index === 0 ? 'course' : cell === gradeCell ? 'grade' : cell === detailCell ? 'details' : 'meta';
      });
      deepQuery(row, 'a,button').forEach((element) => {
        const label = normalize(`${textOf(element)} ${element.getAttribute('aria-label') || ''}`);
        if (label.includes('szczegoly') || label.includes('details')) element.classList.add('um-grades-details-link');
      });
    }

    return { rows: courseRows, semesterRows };
  }

  function cleanDecorations() {
    if (!state) return;
    state.toolbar?.remove();
    state.table?.classList.remove(TABLE_CLASS);
    for (const element of state.rows || []) {
      element.removeAttribute(ROW_MARKER);
      element.removeAttribute(FILTERED_MARKER);
      delete element.dataset.umGradesState;
      for (const cell of getCells(element)) delete cell.dataset.umGradesColumn;
      element.querySelectorAll('.um-grade-status').forEach((badge) => badge.remove());
      deepQuery(element, '.um-grades-details-link').forEach((link) => link.classList.remove('um-grades-details-link'));
    }
    for (const row of state.semesterRows || []) {
      row.removeAttribute(SEMESTER_MARKER);
      row.removeAttribute(FILTERED_MARKER);
    }
    state.heading?.classList.remove('um-grades-page-title');
    state.info?.classList.remove('um-grades-info');
    state.download?.classList.remove('um-grades-transcript-action');

    // Restore native USOS nodes at their original positions when the module
    // is disabled or the view changes. Nodes are moved, never cloned, so
    // original event handlers and form behaviour remain intact.
    if (state.info && state.infoMarker?.isConnected) state.infoMarker.replaceWith(state.info);
    if (state.download && state.downloadMarker?.isConnected) state.downloadMarker.replaceWith(state.download);
    state.secondarySection?.remove();
    state = null;
  }

  function refresh() {
    queued = false;
    if (!active || !enabled) return;

    const root = findPageRoot();
    if (!root) {
      if (state) cleanDecorations();
      document.documentElement.classList.remove(PAGE_CLASS);
      return;
    }

    const table = findBestTable(root);
    if (!table) {
      if (state) cleanDecorations();
      document.documentElement.classList.add(PAGE_CLASS);
      return;
    }

    if (state?.table === table && state.toolbar?.isConnected) {
      const latestRows = findCourseRows(table);
      const sameRows = latestRows.length === state.rows.length && latestRows.every((row, index) => row === state.rows[index]);
      if (sameRows) {
        let statusChanged = false;
        for (const row of latestRows) {
          const nextState = getGradeState(row);
          if (row.dataset.umGradesState !== nextState) {
            row.dataset.umGradesState = nextState;
            statusChanged = true;
          }
          addStatusBadge(row, nextState);
        }
        if (statusChanged) {
          updateToolbarStats(state.toolbar, state.rows);
          applyFilters();
        }
        return;
      }
    }

    cleanDecorations();
    document.documentElement.classList.add(PAGE_CLASS);
    const infoParts = decorateInfo(root);
    const decorated = decorateTable(table);
    if (!decorated.rows.length) return;

    const controls = buildToolbar(table, decorated.rows);
    const secondary = buildSecondaryInfo(table, infoParts.info, infoParts.download);

    state = {
      root, table, rows: decorated.rows, semesterRows: decorated.semesterRows,
      toolbar: controls.toolbar, search: controls.search, filter: controls.filter,
      result: controls.result, heading: infoParts.heading, info: infoParts.info,
      download: infoParts.download, secondarySection: secondary.section,
      infoMarker: secondary.infoMarker, downloadMarker: secondary.downloadMarker
    };
    controls.search.addEventListener('input', applyFilters);
    controls.filter.addEventListener('change', applyFilters);
    applyFilters();

    namespace.log?.('Aktywowano moduł ocen końcowych UŚ.', {
      przedmioty: decorated.rows.length,
      zOcena: countStates(decorated.rows).graded,
      oczekujace: countStates(decorated.rows).pending
    });
  }

  function scheduleRefresh() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(refresh);
  }

  function start(settings = {}) {
    enabled = settings.redesignGrades !== false;
    if (!enabled) {
      stop();
      return;
    }

    if (!active) {
      active = true;
      observer = new MutationObserver(scheduleRefresh);
      if (document.documentElement) observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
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
    cleanDecorations();
    document.documentElement.classList.remove(PAGE_CLASS);
    queued = false;
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.grades = { start, stop };
})();
