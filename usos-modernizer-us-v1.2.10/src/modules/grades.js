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

  // Read text through open Shadow DOM as well as ordinary light DOM. USOS UŚ
  // renders its explanatory note and some actions as custom elements.
  function deepTextOf(element) {
    if (!element) return '';
    const parts = [];
    const visited = new Set();

    function visit(node) {
      if (!node || visited.has(node)) return;
      visited.add(node);
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.nodeValue) parts.push(node.nodeValue);
        return;
      }
      if (node.shadowRoot) visit(node.shadowRoot);
      for (const child of Array.from(node.childNodes || [])) visit(child);
    }

    visit(element);
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  function getAccessibleText(element, root) {
    const parts = [textOf(element), deepTextOf(element)];
    for (const attribute of ['aria-label', 'title', 'value', 'alt']) {
      const value = element?.getAttribute?.(attribute);
      if (value) parts.push(value);
    }

    const idMap = new Map(deepQuery(root, '[id]').map((node) => [node.id, node]));
    const labelledBy = (element?.getAttribute?.('aria-labelledby') || '').split(/\s+/).filter(Boolean);
    for (const id of labelledBy) {
      const label = idMap.get(id) || document.getElementById(id);
      if (label) parts.push(deepTextOf(label), textOf(label));
    }

    // A visible control inside a web component can refer to an accessible
    // label stored on the component host.
    let tree = element?.getRootNode?.();
    while (tree?.host) {
      parts.push(deepTextOf(tree.host), textOf(tree.host));
      tree = tree.host.getRootNode?.();
    }
    return normalize(parts.join(' '));
  }

  function findGradesInfo(root, table) {
    const tableRect = table?.getBoundingClientRect?.();
    const pageInfoBoxes = deepQuery(document, 'info-box')
      .filter((element) => isVisible(element))
      .map((element) => {
        const rect = element.getBoundingClientRect?.();
          // Quotes around the word "stare" are present in the official UŚ
        // wording. Remove punctuation before matching so both forms match.
        const rawText = deepTextOf(element) || element.shadowRoot?.textContent || textOf(element);
        const text = normalize(rawText).replace(/[\u201e\u201d\u201c\"'`]/g, '').replace(/\s+/g, ' ').trim();
        return { element, rect, text };
      })
      .filter((item) => item.rect && item.rect.width > 0 && item.rect.height > 0);

    // UŚ renders the explanatory note as an <info-box> web component. The
    // host, not a child inside its Shadow DOM, must be moved so the complete
    // note and its internal layout travel together. Prefer its identifying
    // text, then use its position immediately above the grades table as a
    // robust fallback for minor wording/markup changes on USOS.
    const semanticMatches = pageInfoBoxes.filter(({ text }) =>
      text.includes('w tabeli') && text.includes('wszystkie przedmioty') &&
      text.includes('stare oceny')
    );
    if (semanticMatches.length) {
      const beforeTable = tableRect
        ? semanticMatches.filter(({ rect }) => rect.bottom <= tableRect.top + 8)
        : [];
      const pool = beforeTable.length ? beforeTable : semanticMatches;
      pool.sort((a, b) => {
        const distanceA = tableRect ? Math.abs(tableRect.top - a.rect.bottom) : 0;
        const distanceB = tableRect ? Math.abs(tableRect.top - b.rect.bottom) : 0;
        return distanceA - distanceB;
      });
      return pool[0].element;
    }

    // A wording-independent fallback: on the grades page the explanatory
    // info-box is the visible information panel immediately before the table.
    // Do not select info-box elements that belong to the table itself or sit
    // below it (for example help panels in other page sections).
    if (tableRect) {
      const preceding = pageInfoBoxes
        .filter(({ rect, text }) => rect.bottom <= tableRect.top + 8 &&
          (text.includes('przedmiot') || text.length > 100))
        .sort((a, b) => (tableRect.top - a.rect.bottom) - (tableRect.top - b.rect.bottom));
      if (preceding.length) return preceding[0].element;
    }

    // Last resort for installations that render the note as ordinary markup.
    // Exclude descendants of info-box so that we never detach only a fragment
    // from a web component's Shadow DOM.
    const matchesText = (element) => {
      if (element.closest?.('info-box')) return false;
      const text = normalize(deepTextOf(element) || textOf(element));
      return text.includes('w tabeli') && text.includes('wszystkie przedmioty') && text.includes('stare oceny');
    };
    return deepQuery(root, 'div,section,blockquote,aside')
      .filter(matchesText)
      .sort((a, b) => deepTextOf(a).length - deepTextOf(b).length)[0] || null;
  }

  function isBeforeElement(element, anchor) {
    if (!element || !anchor || element === anchor) return false;
    try {
      const position = element.compareDocumentPosition(anchor);
      if (!(position & Node.DOCUMENT_POSITION_DISCONNECTED)) {
        if (position & Node.DOCUMENT_POSITION_FOLLOWING) return true;
        if (position & Node.DOCUMENT_POSITION_PRECEDING) return false;
      }
    } catch (_) {
      // Elements inside different Shadow DOM trees are compared by geometry below.
    }
    const elementRect = element.getBoundingClientRect?.();
    const anchorRect = anchor.getBoundingClientRect?.();
    return Boolean(elementRect && anchorRect && elementRect.width > 0 && elementRect.height > 0 && elementRect.top < anchorRect.top);
  }

  function promoteToActionHost(element) {
    const tree = element?.getRootNode?.();
    const host = tree?.host;
    if (!host) return element;

    const tag = String(host.tagName || '').toLowerCase();
    if (!['usos-dialog', 'usos-button', 'usos-link'].includes(tag)) return element;
    const hostRect = host.getBoundingClientRect?.();
    const controlRect = element.getBoundingClientRect?.();
    // Only move the component host if it represents the visible control,
    // not a screen-reader-only label wrapper.
    if (hostRect && controlRect && hostRect.width >= 60 && hostRect.height >= 18) return host;
    return element;
  }

  function isVisibleAction(element) {
    if (!isVisible(element) || element.matches?.('.screen-reader-only,[hidden],[aria-hidden="true"]')) return false;
    const rect = element.getBoundingClientRect?.();
    if (!rect || rect.width < 55 || rect.height < 15) return false;
    try {
      const style = window.getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    } catch (_) {
      // Geometry is enough in older embedded webviews.
    }
    return true;
  }

  function findTopTranscriptAction(root, info, table) {
    if (!info || !table) return null;
    const infoRect = info.getBoundingClientRect?.();
    const tableRect = table.getBoundingClientRect?.();
    if (!infoRect || !tableRect || !infoRect.height || !tableRect.height) return null;

    const selector = 'usos-dialog,usos-button,usos-link,a,button,input[type="button"],input[type="submit"],[role="button"]';
    const candidates = [];
    const seen = new Set();
    for (const element of deepQuery(root, selector)) {
      const candidate = promoteToActionHost(element);
      if (!candidate || seen.has(candidate) || !isVisibleAction(candidate)) continue;
      seen.add(candidate);
      const rect = candidate.getBoundingClientRect();
      // This is the small, original action area directly between the USOS
      // explanatory note and the grades table. Do not select actions inside
      // the grades frame itself.
      if (rect.top < infoRect.bottom - 8 || rect.top >= tableRect.top) continue;
      if (!isBeforeElement(candidate, table)) continue;
      candidates.push({ element: candidate, label: getAccessibleText(candidate, root), distance: rect.top - infoRect.bottom });
    }

    const labelled = candidates.filter((item) => /pobierz|karta|przebiegu studiow/.test(item.label));
    const pool = labelled.length ? labelled : candidates.length === 1 ? candidates : [];
    pool.sort((a, b) => a.distance - b.distance);
    return pool[0]?.element || null;
  }

  function findTranscriptAction(root, table, excluded = []) {
    const actionText = 'pobierz karte przebiegu studiow';
    const selector = 'a,button,input[type="button"],input[type="submit"],[role="button"],usos-dialog,usos-button,usos-link';
    const excludedSet = new Set(excluded.filter(Boolean));
    const candidates = [];
    const seen = new Set();

    for (const element of deepQuery(root, selector)) {
      if (element.closest?.('.um-grades-secondary')) continue;
      const label = getAccessibleText(element, root);
      if (!label.includes(actionText)) continue;
      const candidate = promoteToActionHost(element);
      if (!candidate || seen.has(candidate)) continue;
      seen.add(candidate);
      if (excludedSet.has(candidate) || excludedSet.has(element)) continue;
      if (excludedSet.size && [...excludedSet].some((node) => node.contains?.(candidate) || candidate.contains?.(node))) continue;
      if (!isVisibleAction(candidate)) continue;
      candidates.push(candidate);
    }

    // Prefer the original PDF action in/after the grade frame. A separate
    // top-of-page dialog trigger is treated as redundant when this action exists.
    const afterTable = candidates.filter((candidate) => !isBeforeElement(candidate, table));
    const pool = afterTable.length ? afterTable : candidates;
    pool.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
    return pool[0] || null;
  }

  function captureOriginalPosition(node, commentText) {
    if (!node?.parentNode) return { marker: null, parent: null, nextSibling: null };
    const parent = node.parentNode;
    const nextSibling = node.nextSibling;
    const marker = document.createComment(commentText);
    parent.insertBefore(marker, node);
    return { marker, parent, nextSibling };
  }

  function restoreOriginalPosition(node, position) {
    if (!node) return;
    if (position?.marker?.isConnected) {
      position.marker.replaceWith(node);
      return;
    }
    if (position?.parent?.isConnected) {
      const next = position.nextSibling?.parentNode === position.parent ? position.nextSibling : null;
      position.parent.insertBefore(node, next);
    }
  }

  function decorateInfo(root, table) {
    const info = findGradesInfo(root, table);
    if (info) info.classList.add('um-grades-info');

    const heading = deepQuery(root, 'h1,h2,h3,h4,h5,[role="heading"]')
      .find((element) => normalize(textOf(element)) === TITLE) || null;
    if (heading) heading.classList.add('um-grades-page-title');

    const detectedTopAction = findTopTranscriptAction(root, info, table);
    let download = findTranscriptAction(root, table, [detectedTopAction]);
    // Some semesters only expose a single transcript action. In that case
    // move it to the secondary section rather than hiding the only download.
    const topAction = download ? detectedTopAction : null;
    if (!download && detectedTopAction) download = detectedTopAction;
    if (download) download.classList.add('um-grades-transcript-action');

    return { info, heading, topAction, download };
  }

  function buildSecondaryInfo(table, info, download, redundantTopAction) {
    if (!info && !download && !redundantTopAction) return { section: null, infoPosition: null, topActionPosition: null, downloadPosition: null };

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

    let infoPosition = null;
    if (info) {
      const noteCard = document.createElement('div');
      noteCard.className = 'um-grades-secondary-note';
      const noteTitle = document.createElement('h3');
      noteTitle.textContent = 'Jak czytać zestawienie?';
      noteCard.appendChild(noteTitle);
      infoPosition = captureOriginalPosition(info, 'USOS Modernizer: original grade information position');
      noteCard.appendChild(info);
      section.appendChild(noteCard);
    }

    let topActionPosition = null;
    let downloadPosition = null;

    // The top button opens the legacy transcript action and duplicates the
    // direct PDF download now presented below the table. Park that redundant
    // control off-DOM, retaining a marker so it can be restored on teardown.
    if (redundantTopAction) {
      topActionPosition = captureOriginalPosition(redundantTopAction, 'USOS Modernizer: original redundant transcript action position');
      document.createDocumentFragment().appendChild(redundantTopAction);
    }

    if (download) {
      const documentCard = document.createElement('div');
      documentCard.className = 'um-grades-secondary-document';
      const documentTitle = document.createElement('h3');
      documentTitle.textContent = 'Karta przebiegu studiów';
      const documentDescription = document.createElement('p');
      documentDescription.textContent = 'Pobierz oficjalny dokument z przebiegiem studiów.';
      documentCard.append(documentTitle, documentDescription);
      downloadPosition = captureOriginalPosition(download, 'USOS Modernizer: original transcript download position');
      documentCard.appendChild(download);
      section.appendChild(documentCard);
    }

    if (table.parentNode) table.parentNode.insertBefore(section, table.nextSibling);
    return { section, infoPosition, topActionPosition, downloadPosition };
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
    restoreOriginalPosition(state.info, state.infoPosition);
    restoreOriginalPosition(state.topAction, state.topActionPosition);
    restoreOriginalPosition(state.download, state.downloadPosition);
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
    const infoParts = decorateInfo(root, table);
    const decorated = decorateTable(table);
    if (!decorated.rows.length) return;

    const controls = buildToolbar(table, decorated.rows);
    const secondary = buildSecondaryInfo(table, infoParts.info, infoParts.download, infoParts.topAction);

    state = {
      root, table, rows: decorated.rows, semesterRows: decorated.semesterRows,
      toolbar: controls.toolbar, search: controls.search, filter: controls.filter,
      result: controls.result, heading: infoParts.heading, info: infoParts.info,
      download: infoParts.download, topAction: infoParts.topAction, secondarySection: secondary.section,
      infoPosition: secondary.infoPosition, topActionPosition: secondary.topActionPosition, downloadPosition: secondary.downloadPosition
    };
    controls.search.addEventListener('input', applyFilters);
    controls.filter.addEventListener('change', applyFilters);
    applyFilters();

    namespace.log?.('Aktywowano moduł ocen końcowych UŚ.', {
      przedmioty: decorated.rows.length,
      zOcena: countStates(decorated.rows).graded,
      oczekujace: countStates(decorated.rows).pending,
      informacjaPrzeniesiona: Boolean(infoParts.info),
      typInformacji: infoParts.info?.tagName?.toLowerCase() || null,
      staryPrzyciskUsunietyZGory: Boolean(infoParts.topAction),
      akcjaPobieraniaNaDole: Boolean(infoParts.download)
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
