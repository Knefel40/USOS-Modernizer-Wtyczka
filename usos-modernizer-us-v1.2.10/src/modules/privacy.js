(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PLACEHOLDER = '[UKRYTO]';
  const ROOT_CLASS = 'usos-modernizer-privacy-active';
  const OBSERVER_OPTIONS = {
    childList: true,
    subtree: true,
    characterData: true,
    characterDataOldValue: true,
    attributes: true,
    attributeOldValue: true,
    attributeFilter: [
      'title', 'aria-label', 'alt', 'href', 'placeholder', 'value',
      'data-name', 'data-email', 'data-phone', 'data-person-name', 'logged-user',
      'class', 'id', 'name', 'autocomplete', 'type', 'src'
    ]
  };
  const PHONE_NOTICE_OBSERVER_OPTIONS = {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class']
  };

  // Labels are intentionally explicit. Generic words such as "adres", "student"
  // or "użytkownik" are not enough to classify the following content as private.
  const NAME_LABELS = new Set([
    'imię', 'imie', 'imiona', 'nazwisko', 'imię i nazwisko', 'imie i nazwisko',
    'imię studenta', 'imie studenta', 'nazwisko studenta',
    'imię pracownika', 'imie pracownika', 'nazwisko pracownika',
    'imię wykładowcy', 'imie wykladowcy', 'nazwisko wykładowcy', 'nazwisko wykladowcy',
    'zalogowany użytkownik', 'zalogowany uzytkownik',
    'osoba prowadząca', 'osoba prowadzaca', 'prowadzący', 'prowadzacy',
    'prowadząca', 'prowadzaca', 'wykładowca', 'wykladowca'
  ]);

  const TABLE_NAME_LABELS = new Set(['student', 'studentka', 'pracownik', 'pracownica', 'osoba', 'autor', 'nadawca', 'odbiorca']);

  const SENSITIVE_LABELS = new Set([
    'numer albumu', 'nr albumu', 'nr. albumu', 'numer indeksu', 'nr indeksu', 'nr. indeksu',
    'numer pesel', 'nr pesel', 'pesel', 'nip', 'regon', 'iban',
    'numer legitymacji', 'nr legitymacji', 'numer legitymacji studenckiej', 'nr legitymacji studenckiej',
    'numer karty bibliotecznej', 'nr karty bibliotecznej', 'numer karty', 'nr karty',
    'numer dowodu', 'nr dowodu', 'numer dowodu osobistego', 'nr dowodu osobistego',
    'dowód osobisty', 'dowod osobisty', 'numer paszportu', 'nr paszportu',
    'numer dokumentu', 'nr dokumentu', 'data urodzenia',
    'login', 'nazwa użytkownika', 'nazwa uzytkownika',
    'identyfikator użytkownika', 'identyfikator uzytkownika', 'adres ip',
    'numer karty płatniczej', 'numer karty platniczej', 'nr karty płatniczej', 'nr karty platniczej',
    'telefon', 'nr telefonu', 'nr. telefonu', 'numer telefonu', 'telefon kontaktowy',
    'nr telefonu komórkowego', 'nr telefonu komorkowego', 'telefon komórkowy', 'telefon komorkowy',
    'komórka', 'komorka', 'tel', 'tel.', 'e-mail', 'email', 'adres e-mail', 'adres email',
    'adres poczty elektronicznej', 'adres zamieszkania', 'adres korespondencyjny',
    'ulica', 'kod pocztowy', 'konto bankowe', 'numer konta', 'nr konta',
    'numer rachunku bankowego', 'nr rachunku bankowego', 'rachunek bankowy'
  ]);

  const PRIVATE_ATTRIBUTES = [
    'title', 'aria-label', 'alt', 'placeholder',
    'data-name', 'data-email', 'data-phone', 'data-person-name', 'logged-user'
  ];
  const PERSON_SELECTORS = [
    '[itemprop="name"]', '[data-person-name]', '.person-name', '.user-name', '.student-name',
    '.staff-name', '.profile-name', '.lecturer-name', '.instructor-name', '.uwb-person-name',
    '.uwb-profile-name', '.uwb-user-name'
  ].join(',');
  const LABEL_SELECTORS = [
    'dt', 'th', 'label', 'marker', 'strong', 'b', 'span',
    '.field-label', '.form-label', '.label', '.uwb-side-defs .uwb-clearfix > div:first-child'
  ].join(',');

  const textRecords = new Map();
  const attributeRecords = new Map();
  const controlRecords = new Map();
  const imageRecords = new Map();
  const observers = new Map();
  const observedRoots = new Set();

  let active = false;
  let enabled = false;
  let phoneNoticeEnabled = false;
  let scheduled = false;
  let knownNames = [];

  // The replacement agenda is generated from timetable data and is already a
  // compact teaching schedule, not a person-details surface. Do not run broad
  // global-name replacement over its course titles, event labels or times.
  const PRIVACY_EXEMPT_SELECTOR = '.um-profile-week-agenda, [data-usos-modernizer-privacy-exempt="true"]';

  // Walk the composed tree, not only parentElement. A profile agenda may be
  // rendered within an open Shadow DOM; Element.closest() stops at the
  // ShadowRoot boundary and would otherwise miss the agenda's exemption.
  function isInsidePrivacyExemptRegion(element) {
    let current = element?.nodeType === 1 ? element : element?.parentElement;
    const seen = new Set();
    while (current && !seen.has(current)) {
      seen.add(current);
      if (current.matches?.(PRIVACY_EXEMPT_SELECTOR)) return true;
      if (current.parentElement) {
        current = current.parentElement;
      } else {
        const root = current.getRootNode?.();
        current = root?.host || null;
      }
    }
    return false;
  }

  function normalize(value) {
    return String(value || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('pl-PL');
  }

  function cleanLabel(value) {
    return normalize(value)
      .replace(/^[\s:*#]+|[\s:*#]+$/g, '')
      .replace(/[：:]$/u, '')
      .trim();
  }

  function stripAcademicTitles(value) {
    return String(value || '').replace(
      /^(?:(?:prof(?:esor)?|dr|mgr|inż|inz|hab|lic|ks|o\.)\.?\s*)+/iu,
      ''
    ).replace(/^(?:UŚ|US)\s+/u, '').trim();
  }

  function isLikelyPersonName(value) {
    const candidate = stripAcademicTitles(value).replace(/[;,]+$/g, '').trim();
    if (!candidate || candidate.includes(PLACEHOLDER)) return false;
    if (!/^\p{Lu}[\p{L}'’.-]+(?:\s+(?:\p{Lu}[\p{L}'’.-]+|de|van|von)){1,3}$/u.test(candidate)) return false;
    const first = candidate.split(/\s+/)[0].toLocaleLowerCase('pl-PL');
    const nonPersonStarts = new Set([
      'uniwersytet', 'wydział', 'wydzial', 'historia', 'wprowadzenie', 'podstawowe',
      'koordynowane', 'terminy', 'zainteresowania', 'przedmioty', 'grupy', 'plan',
      'moje', 'preferencje', 'katalog', 'ochrona', 'geografia', 'język', 'jezyk',
      'studia', 'ankiety', 'informacje', 'oświadczenia', 'oswiadczenia'
    ]);
    return !nonPersonStarts.has(first);
  }

  function addNameCandidate(value) {
    const candidate = stripAcademicTitles(value).replace(/[;,]+$/g, '').trim();
    // Only keep full, properly capitalized personal names as global replacements.
    if (!isLikelyPersonName(candidate)) return;
    if (!knownNames.some((entry) => normalize(entry) === normalize(candidate))) knownNames.push(candidate);
  }

  function classifyLabel(value, tableHeader = false) {
    const label = cleanLabel(value).replace(/\s*\([^)]*\)\s*$/u, '').trim();
    if (NAME_LABELS.has(label) || (tableHeader && TABLE_NAME_LABELS.has(label))) return 'name';
    if (SENSITIVE_LABELS.has(label)) return 'sensitive';
    return '';
  }

  function getOriginalText(node) {
    const record = textRecords.get(node);
    if (!record) return node.data;
    if (node.data !== record.masked) record.original = node.data;
    return record.original;
  }

  function getOriginalAttribute(element, attributeName) {
    const record = attributeRecords.get(element)?.get(attributeName);
    const current = element.getAttribute(attributeName) || '';
    if (!record) return current;
    if (current !== record.masked) record.original = current;
    return record.original;
  }

  function getOriginalTextContent(element) {
    if (!element) return '';
    const doc = element.ownerDocument || document;
    const walker = doc.createTreeWalker(element, 4);
    const chunks = [];
    let node;
    while ((node = walker.nextNode())) chunks.push(getOriginalText(node));
    if (element.matches?.('input, textarea, select')) {
      return String(element.value || element.getAttribute('value') || chunks.join(' '));
    }
    return chunks.join(' ').replace(/\s+/g, ' ').trim();
  }

  function getTableHeaderTypes(table) {
    let headerRow = table.querySelector('thead tr');
    if (!headerRow) {
      headerRow = Array.from(table.querySelectorAll('tr')).find((row) => {
        const cells = Array.from(row.children);
        return cells.length > 1 && cells.every((cell) => cell.tagName === 'TH');
      }) || null;
    }
    if (!headerRow) {
      const firstRow = table.querySelector('tr');
      if (firstRow) {
        const firstTypes = Array.from(firstRow.children).map((cell) => classifyLabel(getOriginalTextContent(cell), true));
        if (firstTypes.filter(Boolean).length >= 2) headerRow = firstRow;
      }
    }
    if (!headerRow) return { row: null, types: [], isColumnHeader: false };
    return {
      row: headerRow,
      types: Array.from(headerRow.children).map((cell) => classifyLabel(getOriginalTextContent(cell), true)),
      isColumnHeader: true
    };
  }

  function collectRoots() {
    const roots = [];
    const queue = [document];
    const seen = new Set();
    while (queue.length) {
      const root = queue.shift();
      if (!root || seen.has(root)) continue;
      seen.add(root);
      roots.push(root);
      if (!root.querySelectorAll) continue;
      for (const element of root.querySelectorAll('*')) {
        if (element.shadowRoot) queue.push(element.shadowRoot);
        if (element.tagName === 'IFRAME') {
          try {
            if (element.contentDocument) queue.push(element.contentDocument);
          } catch (_) {
            // Cross-origin frames cannot be inspected from the content script.
          }
        }
      }
    }
    return roots;
  }

  function isNonPrivateValue(value) {
    const normalized = normalize(value);
    return !normalized || /^(?:brak danych|brak|nie podano|nie dotyczy|n\/a|n\/d|none|null|[-–—])$/iu.test(normalized);
  }

  function addForcedElement(forced, element, type) {
    if (!element || element.nodeType !== 1 || isInsidePrivacyExemptRegion(element) || isNonPrivateValue(getOriginalTextContent(element))) return;
    forced.set(element, type || 'sensitive');
    if (type === 'name') addNameCandidate(getOriginalTextContent(element));
  }

  function addForcedTextNode(forcedText, node, type) {
    if (!node || node.nodeType !== 3 || isInsidePrivacyExemptRegion(node.parentElement) || isNonPrivateValue(getOriginalText(node))) return;
    forcedText.set(node, type || 'sensitive');
    if (type === 'name') addNameCandidate(getOriginalText(node));
  }

  function nextMeaningfulSibling(node) {
    let sibling = node?.nextSibling || null;
    while (sibling && sibling.nodeType === 3 && !sibling.data.trim()) sibling = sibling.nextSibling;
    return sibling;
  }

  function forceValueAfterLabel(forced, forcedText, labelNode, type) {
    const target = nextMeaningfulSibling(labelNode);
    if (!target) return;
    if (target.nodeType === 3) addForcedTextNode(forcedText, target, type);
    else if (target.nodeType === 1 && !classifyLabel(getOriginalTextContent(target))) addForcedElement(forced, target, type);
  }

  function discoverInlineLabelValues(root, forced, forcedText) {
    // Supports USOS markup where the label and value are separate direct siblings,
    // e.g. <li><marker>Numer albumu:</marker><b>372331</b></li> or
    // <span>Zalogowany użytkownik:</span><b>Jan Kowalski</b>.
    const parents = root.querySelectorAll('li, p, div, span, td, dd, dt, section, address');
    for (const parent of parents) {
      if (isInsidePrivacyExemptRegion(parent)) continue;
      const children = Array.from(parent.childNodes || []);
      for (const child of children) {
        let labelText = '';
        if (child.nodeType === 3) labelText = getOriginalText(child);
        else if (child.nodeType === 1) labelText = getOriginalTextContent(child);
        const type = classifyLabel(labelText);
        if (type) forceValueAfterLabel(forced, forcedText, child, type);
      }
    }
  }

  function discoverAcademicNames(roots) {
    const academicName = /\b(?:(?:prof(?:esor)?|dr|mgr|inż|inz|hab|lic|ks|o\.)\.?\s*)+(?:(?:UŚ|US)\s+)?([\p{Lu}][\p{L}'’.-]+(?:\s+[\p{Lu}][\p{L}'’.-]+){1,3})/gu;
    for (const root of roots) {
      if (!root.querySelectorAll) continue;
      const walker = (root.ownerDocument || document).createTreeWalker(root, 4);
      let node;
      while ((node = walker.nextNode())) {
        if (isInsidePrivacyExemptRegion(node.parentElement)) continue;
        const text = getOriginalText(node);
        academicName.lastIndex = 0;
        let match;
        while ((match = academicName.exec(text))) addNameCandidate(match[1]);
      }
    }
  }

  function discoverLoggedInUser(root, forced) {
    const host = root?.host;
    if (!host || !host.hasAttribute?.('logged-user')) return;

    // cas-bar exposes the signed-in account as a host attribute, while its
    // visible label/value pair lives in the component's open Shadow DOM.
    const loggedUser = getOriginalAttribute(host, 'logged-user');
    addNameCandidate(loggedUser);

    const userContainer = root.querySelector?.('#user');
    if (!userContainer) return;

    const value = userContainer.querySelector('b, strong, [data-user-name]');
    if (value) addForcedElement(forced, value, 'name');
  }

  function discoverStaffNavigationNames(root, forced) {
    if (!root?.querySelectorAll) return;

    // The selected person entry lives in menu-left's open Shadow DOM. Do not
    // depend on URL routing: USOS may change query parameters or navigate via
    // its internal router while the menu remains the same. A proper full name
    // is distinctive enough; ordinary selected labels (e.g. "Plan zajęć") do
    // not pass isLikelyPersonName(). Support both the component ShadowRoot and
    // light-DOM fallbacks used by some USOS layouts.
    const hostTag = root.host?.tagName?.toLowerCase() || '';
    for (const element of root.querySelectorAll('.selected.dynamic, span.selected.dynamic, [aria-current="page"].dynamic')) {
      if (isInsidePrivacyExemptRegion(element)) continue;
      const inMenuShadow = hostTag === 'menu-left' || root.host?.id === 'skip-target-menu-left';
      const inMenuLightDom = Boolean(element.closest?.('menu-left, #skip-target-menu-left, .menu-left'));
      if (!inMenuShadow && !inMenuLightDom) continue;
      const value = getOriginalTextContent(element);
      if (isLikelyPersonName(value)) addForcedElement(forced, element, 'name');
    }
  }

  function discoverForcedElements(roots) {
    const forced = new Map();
    const forcedText = new Map();
    const isStaffProfile = (() => {
      try {
        const url = new URL(location.href);
        const action = url.searchParams.get('_action') || url.searchParams.get('action') || '';
        return action.includes('katalog2/osoby/pokazOsobe');
      } catch (_) { return false; }
    })();

    for (const root of roots) {
      if (!root.querySelectorAll) continue;

      const tableHeaderRows = new Set();
      for (const table of root.querySelectorAll('table')) {
        if (isInsidePrivacyExemptRegion(table)) continue;
        const header = getTableHeaderTypes(table);
        if (header.isColumnHeader && header.types.some(Boolean)) {
          tableHeaderRows.add(header.row);
          for (const row of table.querySelectorAll('tbody tr, tr')) {
            if (row === header.row) continue;
            const cells = Array.from(row.children);
            cells.forEach((cell, index) => {
              const type = header.types[index];
              if (type) addForcedElement(forced, cell, type);
            });
          }
        }
      }

      for (const row of root.querySelectorAll('tr')) {
        if (isInsidePrivacyExemptRegion(row) || tableHeaderRows.has(row)) continue;
        const cells = Array.from(row.children);
        if (cells.length < 2 || cells.every((cell) => cell.tagName === 'TH')) continue;
        const labelType = classifyLabel(getOriginalTextContent(cells[0]), true);
        if (labelType) addForcedElement(forced, cells[1], labelType);
      }

      discoverInlineLabelValues(root, forced, forcedText);
      discoverLoggedInUser(root, forced);
      discoverStaffNavigationNames(root, forced);

      for (const labelElement of root.querySelectorAll(LABEL_SELECTORS)) {
        if (isInsidePrivacyExemptRegion(labelElement)) continue;
        const type = classifyLabel(getOriginalTextContent(labelElement));
        if (!type) continue;
        if (labelElement.tagName === 'TH' && Array.from(labelElement.parentElement?.children || []).every((cell) => cell.tagName === 'TH')) continue;
        forceValueAfterLabel(forced, forcedText, labelElement, type);
      }

      for (const link of root.querySelectorAll('a[href]')) {
        if (isInsidePrivacyExemptRegion(link)) continue;
        const href = getOriginalAttribute(link, 'href');
        if (/katalog2\/osoby|pokazOsobe/i.test(href)) {
          addForcedElement(forced, link, 'name');
        } else if (/^tel:/i.test(href) && /^(?:\+?\d[\d ().-]{5,}\d)$/u.test(getOriginalTextContent(link))) {
          // Hide a visible telephone number, but keep neutral actions such as "zadzwoń".
          addForcedElement(forced, link, 'sensitive');
        }
      }

      for (const element of root.querySelectorAll(PERSON_SELECTORS)) {
        if (!isInsidePrivacyExemptRegion(element)) addForcedElement(forced, element, 'name');
      }

      if (isStaffProfile) {
        for (const heading of root.querySelectorAll('.uwb-panel h1, .uwb-panel h2, .uwb-side-panel h1, .uwb-side-panel h2, .uwb-panel-title, .uwb-side-panel-title')) {
          if (isInsidePrivacyExemptRegion(heading)) continue;
          if (isLikelyPersonName(getOriginalTextContent(heading))) addForcedElement(forced, heading, 'name');
        }
      }

      for (const element of root.querySelectorAll('[data-email], [data-phone], [data-person-name]')) {
        if (isInsidePrivacyExemptRegion(element)) continue;
        const person = element.hasAttribute('data-person-name');
        addForcedElement(forced, element, person ? 'name' : 'sensitive');
      }
    }
    return { elements: forced, text: forcedText, isStaffProfile };
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function maskKnownNames(value) {
    let output = value;
    const candidates = [...knownNames].sort((a, b) => b.length - a.length);
    for (const name of candidates) {
      const escaped = escapeRegExp(name);
      const matcher = new RegExp(`(^|[^\\p{L}])${escaped}(?=$|[^\\p{L}])`, 'giu');
      output = output.replace(matcher, (_match, prefix) => `${prefix}${PLACEHOLDER}`);
    }
    return output;
  }

  function maskLabeledValues(value) {
    let output = String(value || '');

    // Identifiers: replace only the value token, never the rest of the sentence.
    output = output.replace(
      /(?<![\p{L}])((?:numer|nr\.?|no\.?)\s*(?:albumu|indeksu|karty(?:\s+(?:bibliotecznej|płatniczej|platniczej))?|legitymacji(?:\s+studenckiej)?|dowodu(?:\s+osobistego)?|paszportu|dokumentu|konta|rachunku(?:\s+bankowego)?)\s*[:#]\s*)([A-Z0-9/-]{3,})/giu,
      (_match, label) => `${label}${PLACEHOLDER}`
    );
    output = output.replace(
      /(?<![\p{L}])((?:PESEL|NIP|REGON|IBAN|kod pocztowy|data urodzenia|telefon(?:\s+kontaktowy|\s+kom[óo]rkowy)?|tel\.?|kom[óo]rka|login|nazwa u[żz]ytkownika|identyfikator u[żz]ytkownika)(?![\p{L}])\s*[:#]\s*)([A-Z0-9+./ -]{3,})/giu,
      (_match, label) => `${label}${PLACEHOLDER}`
    );
    output = output.replace(
      /(?<![\p{L}])((?:adres zamieszkania|adres korespondencyjny|ulica)(?![\p{L}])\s*[:#]\s*)([^\n;|]{3,})/giu,
      (_match, label) => `${label}${PLACEHOLDER}`
    );
    output = output.replace(
      /(?<![\p{L}])((?:imi[eę](?:\s+(?:i\s+nazwisko|studenta|pracownika|wyk[lł]adowcy))?|nazwisko(?:\s+(?:studenta|pracownika|wyk[lł]adowcy))?|zalogowany u[żz]ytkownik|student(?:ka)?|pracownik(?:a)?|osoba prowadząca|osoba prowadzaca|prowadzący|prowadzacy|prowadząca|prowadzaca|wykładowca|wykladowca)(?![\p{L}])\s*[:\-]\s*)(\p{Lu}[\p{L}'’.-]+(?:\s+\p{Lu}[\p{L}'’.-]+){1,3})/giu,
      (_match, label) => `${label}${PLACEHOLDER}`
    );
    return output;
  }

  function maskSensitiveText(value) {
    let output = String(value || '');
    if (!output) return output;

    output = output.replace(/[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+/giu, PLACEHOLDER);
    output = output.replace(/\bPL\s?\d{2}(?:[\s-]?\d{4}){6}\b/giu, PLACEHOLDER);
    output = output.replace(/\b\d{11}\b/gu, PLACEHOLDER); // PESEL / long personal identifier
    output = output.replace(/\b\d{4}-\d{4}-\d{4}-\d{3}[\dX]\b/giu, PLACEHOLDER); // ORCID
    output = maskLabeledValues(output);

    // Academic title + full name is a strong, domain-specific signal used by timetable entries.
    output = output.replace(
      /(?<![\p{L}])((?:(?:prof(?:esor)?|dr|mgr|inż|inz|hab|lic|ks|o\.)\.?\s*)+(?:(?:UŚ|US)\s+)?)(\p{Lu}[\p{L}'’.-]+(?:\s+\p{Lu}[\p{L}'’.-]+){1,3})/gu,
      (_match, titles) => `${titles}${PLACEHOLDER}`
    );
    return maskKnownNames(output);
  }

  function elementIsInsideForced(element, forced) {
    let current = element;
    while (current && current.nodeType === 1) {
      if (forced.has(current)) return true;
      current = current.parentElement;
    }
    return false;
  }

  function shouldSkipTextNode(node) {
    const parent = node.parentElement;
    if (!parent) return true;
    return Boolean(parent.closest('script, style, noscript, template') || isInsidePrivacyExemptRegion(parent));
  }

  function processTextNode(node, forced, forcedText) {
    if (shouldSkipTextNode(node)) return;
    const original = getOriginalText(node);
    const parent = node.parentElement;
    const forcedType = forcedText.get(node);
    const shouldForce = Boolean(forcedType) || elementIsInsideForced(parent, forced);
    let nextValue;
    if (forcedType === 'phone-notice') {
      // Match the requested USOS markup spacing around the replacement text.
      nextValue = ` ${PLACEHOLDER} `;
    } else {
      nextValue = shouldForce ? PLACEHOLDER : maskSensitiveText(original);
    }
    if (node.data === nextValue) return;

    let record = textRecords.get(node);
    if (!record) {
      record = { original, masked: node.data };
      textRecords.set(node, record);
    }
    record.original = original;
    record.masked = nextValue;
    node.data = nextValue;
  }

  function isPhoneNumberText(value) {
    const compact = String(value || '').trim().replace(/[\s().-]/gu, '');
    return /^\+?\d{7,15}$/u.test(compact);
  }

  function discoverUSOSPhoneNoticeTexts(roots, forcedText) {
    for (const root of roots) {
      if (!root.querySelectorAll) continue;
      for (const notice of root.querySelectorAll('.local-unvisible-notice')) {
        if (isInsidePrivacyExemptRegion(notice)) continue;

        // The phone is a direct text child; nested elements (including the lock
        // icon inside .local-inline-container) must be left untouched.
        for (const child of notice.childNodes || []) {
          if (child.nodeType === 3 && isPhoneNumberText(getOriginalText(child))) {
            addForcedTextNode(forcedText, child, 'phone-notice');
          }
        }
      }
    }
  }

  function processAttribute(element, attributeName) {
    if (isInsidePrivacyExemptRegion(element) || !element.hasAttribute(attributeName)) return;
    const value = getOriginalAttribute(element, attributeName);
    let elementRecords = attributeRecords.get(element);
    if (!elementRecords) {
      elementRecords = new Map();
      attributeRecords.set(element, elementRecords);
    }
    let record = elementRecords.get(attributeName);
    if (!record) {
      record = { original: value, masked: value };
      elementRecords.set(attributeName, record);
    } else if (element.getAttribute(attributeName) === record.masked) {
      return;
    } else {
      record.original = value;
    }

    let masked = maskSensitiveText(value);
    if (attributeName === 'logged-user') masked = PLACEHOLDER;
    if (attributeName === 'href' && /^(?:mailto:|tel:)/iu.test(value)) masked = '#';
    if (['data-email', 'data-phone', 'data-name', 'data-person-name'].includes(attributeName)) masked = PLACEHOLDER;
    if (masked !== value) {
      record.masked = masked;
      element.setAttribute(attributeName, masked);
    } else {
      record.masked = value;
    }
  }

  function markControl(element, forcedSensitive = false) {
    if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) && element.getAttribute('contenteditable') !== 'true') return;
    const type = (element.getAttribute('type') || 'text').toLowerCase();
    const hints = `${type} ${element.name || ''} ${element.id || ''} ${element.autocomplete || ''} ${element.getAttribute('placeholder') || ''} ${element.getAttribute('aria-label') || ''}`;
    const value = String(element.value || element.textContent || '');
    const looksSensitive = forcedSensitive || /email|e-?mail|tel|phone|pesel|album|indeks|given-name|family-name|street-address|postal-code|bday|cc-number|identity|document/i.test(hints)
      || /@|\b\d{11}\b|\b\d{4}-\d{4}-\d{4}-\d{3}[\dX]\b/i.test(value);
    if (!looksSensitive) return;

    if (!controlRecords.has(element)) {
      controlRecords.set(element, {
        webkitTextSecurity: element.style.webkitTextSecurity,
        textSecurity: element.style.textSecurity,
        filter: element.style.filter,
        webkitFilter: element.style.webkitFilter
      });
    }
    element.style.webkitTextSecurity = 'disc';
    element.style.textSecurity = 'disc';
    element.style.filter = 'blur(5px)';
    element.style.webkitFilter = 'blur(5px)';
  }

  function isLikelyAvatar(element, isStaffProfile) {
    const hints = `${element.getAttribute('alt') || ''} ${element.getAttribute('title') || ''} ${element.id || ''} ${typeof element.className === 'string' ? element.className : ''} ${element.getAttribute('src') || ''}`;
    if (/(avatar|portrait|profile.?photo|profile.?image|zdj[eę]cie|fotograf|uwb-imgcover|user.?photo|person.?photo)/iu.test(hints)) return true;
    return Boolean(isStaffProfile && element.tagName === 'IMG' && element.closest('.uwb-imcover, .uwb-panel, .uwb-side-panel'));
  }

  function blurAvatar(element) {
    if (!imageRecords.has(element)) imageRecords.set(element, { filter: element.style.filter, webkitFilter: element.style.webkitFilter });
    element.style.filter = 'blur(12px)';
    element.style.webkitFilter = 'blur(12px)';
  }

  function scanRoot(root, forced, forcedText, isStaffProfile) {
    if (!root.querySelectorAll) return;
    const walker = (root.ownerDocument || document).createTreeWalker(root, 4);
    let node;
    while ((node = walker.nextNode())) processTextNode(node, forced, forcedText);

    for (const element of root.querySelectorAll('*')) {
      if (isInsidePrivacyExemptRegion(element)) continue;
      for (const attributeName of PRIVATE_ATTRIBUTES) processAttribute(element, attributeName);
      if (element.hasAttribute('href')) processAttribute(element, 'href');
      if (element.hasAttribute('value')) processAttribute(element, 'value');
      markControl(element, forced.has(element) || elementIsInsideForced(element, forced));
      if (isLikelyAvatar(element, isStaffProfile)) blurAvatar(element);
    }
  }

  function observeRoot(root) {
    if (!root) return;
    const options = enabled ? OBSERVER_OPTIONS : PHONE_NOTICE_OBSERVER_OPTIONS;
    let observer = observers.get(root);

    try {
      if (!observer) {
        observer = new MutationObserver(() => scheduleRun());
        observers.set(root, observer);
        observedRoots.add(root);
      }
      // Re-observing the same root updates its options when the user toggles
      // broad anonymization, keeping the default phone-only mode lightweight.
      observer.observe(root, options);
    } catch (_) {
      // Some browser-provided roots are not observable.
    }
  }

  function restoreAll() {
    for (const [node, record] of textRecords) {
      if (node && node.isConnected && node.data === record.masked) node.data = record.original;
    }
    textRecords.clear();

    for (const [element, records] of attributeRecords) {
      if (!element || !element.isConnected) continue;
      for (const [attributeName, record] of records) {
        if (element.getAttribute(attributeName) === record.masked) element.setAttribute(attributeName, record.original);
      }
    }
    attributeRecords.clear();

    for (const [element, record] of controlRecords) {
      if (!element || !element.isConnected) continue;
      element.style.webkitTextSecurity = record.webkitTextSecurity;
      element.style.textSecurity = record.textSecurity;
      element.style.filter = record.filter;
      element.style.webkitFilter = record.webkitFilter;
    }
    controlRecords.clear();

    for (const [element, record] of imageRecords) {
      if (!element || !element.isConnected) continue;
      element.style.filter = record.filter;
      element.style.webkitFilter = record.webkitFilter;
    }
    imageRecords.clear();
    knownNames = [];
    document.documentElement.classList.remove(ROOT_CLASS);
  }

  function run() {
    scheduled = false;
    if (!active || (!enabled && !phoneNoticeEnabled)) return;

    const roots = collectRoots();
    roots.forEach(observeRoot);

    // This narrowly scoped USOS phone mask remains active whenever the
    // extension itself is enabled, even if broad personal-data anonymization
    // is switched off. It only replaces phone-number text in the notice class.
    const phoneNoticeText = new Map();
    if (phoneNoticeEnabled) discoverUSOSPhoneNoticeTexts(roots, phoneNoticeText);

    if (enabled) {
      knownNames = [];
      discoverAcademicNames(roots);
      const discovered = discoverForcedElements(roots);
      for (const [node, type] of phoneNoticeText) discovered.text.set(node, type);
      roots.forEach((root) => scanRoot(root, discovered.elements, discovered.text, discovered.isStaffProfile));
    } else {
      knownNames = [];
      const noForcedElements = new Map();
      for (const node of phoneNoticeText.keys()) processTextNode(node, noForcedElements, phoneNoticeText);
    }

    document.documentElement.classList.toggle(ROOT_CLASS, enabled);
  }

  function scheduleRun() {
    if (!active || (!enabled && !phoneNoticeEnabled) || scheduled) return;
    scheduled = true;
    requestAnimationFrame(run);
  }

  function handleInput() {
    scheduleRun();
  }

  function start(settings = {}) {
    const nextAnonymizationEnabled = settings.anonymizeSensitiveData === true;
    const nextPhoneNoticeEnabled = settings.enabled === true;

    // When the broad privacy switch is turned off, restore its previous edits
    // while keeping the narrowly scoped phone-notice mask active.
    if (active && enabled && !nextAnonymizationEnabled) restoreAll();

    enabled = nextAnonymizationEnabled;
    phoneNoticeEnabled = nextPhoneNoticeEnabled;
    if (!enabled && !phoneNoticeEnabled) {
      stop();
      return;
    }

    if (!active) {
      active = true;
      document.addEventListener('input', handleInput, true);
      document.addEventListener('change', handleInput, true);
      window.addEventListener('popstate', scheduleRun);
      window.addEventListener('hashchange', scheduleRun);
    }
    scheduleRun();
  }

  function stop() {
    enabled = false;
    phoneNoticeEnabled = false;
    active = false;
    document.removeEventListener('input', handleInput, true);
    document.removeEventListener('change', handleInput, true);
    window.removeEventListener('popstate', scheduleRun);
    window.removeEventListener('hashchange', scheduleRun);
    for (const observer of observers.values()) observer.disconnect();
    observers.clear();
    observedRoots.clear();
    scheduled = false;
    restoreAll();
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.privacy = { start, stop };
})();
