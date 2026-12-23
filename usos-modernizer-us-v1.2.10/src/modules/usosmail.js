(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const PAGE_CLASS = 'usos-modernizer-usosmail-page';
  const ROOT_MARKER = 'data-usos-modernizer-mail-root';
  const FORM_MARKER = 'data-usos-modernizer-mail-form';
  const SUBJECT_MARKER = 'data-usos-modernizer-mail-subject';
  const CONTROL_MARKER = 'data-usos-modernizer-mail-control';
  const BUTTON_MARKER = 'data-usos-modernizer-mail-button';
  const RECIPIENTS_MARKER = 'data-usos-modernizer-mail-recipients';
  const DIALOG_MARKER = 'data-usos-modernizer-mail-recipient-dialog';
  const TABLE_MARKER = 'data-usos-modernizer-mail-table';
  const ROW_HIDDEN_MARKER = 'data-usos-modernizer-mail-row-hidden';
  const TOOLBAR_MARKER = 'data-usos-modernizer-mail-toolbar';
  const EMPTY_PAGER_MARKER = 'data-usos-modernizer-mail-empty-pager';
  const NOTICE_MARKER = 'data-usos-modernizer-mail-notice';
  const HEADING_MARKER = 'data-usos-modernizer-mail-heading';
  const SHADOW_STYLE_ID = 'usos-modernizer-mail-shadow-style';
  const EDITOR_FRAME_STYLE_ID = 'usos-modernizer-mail-editor-document-style';

  const MAIL_ACTION = /usos.?mail|u.?mail|wiadom|komunikat|mail/i;
  const MAIL_HEADING = /usos.?mail|nowa wiadomosc|wyslane wiadomosci|historia wiadomosci|szkice wiadomosci|historia wysylania/i;
  const COMPOSE_SIGNALS = {
    subject: /\btemat\b/,
    send: /\bwyslij\b/,
    recipients: /dodaj odbiorcow|odbiorcy indywidualni/,
    body: /edycja|tresc wiadomości|tresc wiadomosci/
  };
  const RECIPIENT_TABS = /odbiorcy indywidualni|grupy zajeciowe|grupy egzaminacyjne|moje grupy|grupy pierwotne/;

  const SHADOW_CSS = `
    .um-mail-form-surface {
      box-sizing: border-box !important;
      max-width: 1180px !important;
      margin: 0 auto 22px !important;
      padding: clamp(16px, 2vw, 26px) !important;
      border: 1px solid rgba(139,167,255,.2) !important;
      border-radius: 16px !important;
      background: linear-gradient(145deg,#14243a 0%,#101b2c 100%) !important;
      color: #e8effb !important;
      box-shadow: 0 12px 30px rgba(0,0,0,.18) !important;
    }
    .um-mail-control,
    .um-mail-subject {
      box-sizing: border-box !important;
      max-width: 100% !important;
      min-height: 38px !important;
      padding: 9px 11px !important;
      border: 1px solid rgba(139,167,255,.28) !important;
      border-radius: 8px !important;
      background: #0c1728 !important;
      color: #edf3ff !important;
    }
    .um-mail-editor-frame { max-width:100% !important; border:1px solid rgba(139,167,255,.25) !important; border-radius:10px !important; }
    .um-mail-action-send { border-radius:9px !important; font-weight:800 !important; }
    .um-mail-action-save,.um-mail-action-recipients,.um-mail-action-attach { border-radius:8px !important; }
    .um-mail-recipient-dialog { border:1px solid rgba(139,167,255,.28) !important; border-radius:12px !important; background:#101d30 !important; color:#e8effb !important; box-shadow:0 18px 48px rgba(0,0,0,.32) !important; }
    :host([data-usos-modernizer-mail-notice="true"]) { display:block !important; margin:14px 0 !important; border-radius:9px !important; background:#14243a !important; color:#dce7f8 !important; }
    table[data-usos-modernizer-mail-table="true"] { width:100% !important; border-collapse:separate !important; border-spacing:0 5px !important; color:#e5edfb !important; }
    table[data-usos-modernizer-mail-table="true"] th { padding:11px 13px !important; background:#203653 !important; color:#e8f0ff !important; text-align:left !important; }
    table[data-usos-modernizer-mail-table="true"] td { padding:11px 13px !important; background:#121f32 !important; border-block:1px solid rgba(145,169,210,.13) !important; color:#e2ebf9 !important; }
    [data-usos-modernizer-mail-row-hidden="true"] { display:none !important; }
    .um-mail-history-toolbar { display:flex !important; gap:12px !important; align-items:end !important; flex-wrap:wrap !important; margin:14px 0 9px !important; padding:13px 15px !important; border:1px solid rgba(139,167,255,.2) !important; border-radius:12px !important; background:#122139 !important; color:#e8effb !important; }
    .um-mail-history-toolbar label { display:flex !important; flex-direction:column !important; gap:5px !important; min-width:min(100%,260px) !important; color:#b9c9e1 !important; font-size:11px !important; }
    .um-mail-history-toolbar input { min-height:36px !important; padding:8px 10px !important; border:1px solid rgba(139,167,255,.25) !important; border-radius:8px !important; background:#0b1728 !important; color:#edf3ff !important; }
  `;

  let active = false;
  let enabled = true;
  let observer = null;
  let queued = false;
  let currentRoot = null;
  let currentUrl = '';
  let idCounter = 0;
  const marked = new Map();
  const classMarks = new Map();
  const tableStates = new Map();
  const shadowRootsStyled = new Set();
  const emptyPagerElements = new Map();
  const editorFrameDocuments = new Map();
  const editorFrameLoadHandlers = new Map();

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
        namespace.warn?.('Nie udało się przeanalizować widoku USOSmail.', error);
      }
    }
    return results;
  }

  function composedParent(element) {
    if (!element) return null;
    if (element.parentElement) return element.parentElement;
    const tree = element.getRootNode?.();
    return tree?.host || null;
  }

  function mark(element, attribute, value = 'true') {
    if (!element || !element.isConnected) return;
    if (!marked.has(element)) marked.set(element, new Set());
    const keys = marked.get(element);
    if (keys.has(attribute) && element.getAttribute(attribute) === value) return;
    if (!keys.has(attribute)) keys.add(attribute);
    element.setAttribute(attribute, value);
  }

  function addClass(element, className) {
    if (!element?.classList || element.classList.contains(className)) return;
    if (!classMarks.has(element)) classMarks.set(element, new Set());
    classMarks.get(element).add(className);
    element.classList.add(className);
  }

  function getAction() {
    try {
      const url = new URL(location.href);
      return normalize(`${url.searchParams.get('_action') || ''} ${url.searchParams.get('action') || ''}`);
    } catch {
      return '';
    }
  }

  function findPageRoot() {
    const preferred = deepQuery(document, '.usos-ui').filter((element) => element.isConnected);
    if (preferred.length) {
      return preferred.sort((a, b) => textOf(b).length - textOf(a).length)[0];
    }
    return deepQuery(document, '#layout-main-content').find((element) => element.isConnected)
      || deepQuery(document, 'main').find((element) => element.isConnected)
      || document.body;
  }

  function getControlLabel(control, root) {
    const parts = [
      control.getAttribute('aria-label'),
      control.getAttribute('placeholder'),
      control.getAttribute('name'),
      control.getAttribute('id'),
      control.getAttribute('title')
    ].filter(Boolean);

    const label = control.closest?.('label');
    if (label) parts.push(textOf(label));

    const id = control.id;
    if (id) {
      for (const item of deepQuery(root, 'label[for]')) {
        if (item.getAttribute('for') === id) parts.push(textOf(item));
      }
    }

    const parentText = textOf(control.parentElement);
    if (parentText.length < 180) parts.push(parentText);
    return normalize(parts.join(' '));
  }

  function collectComposeSignals(root) {
    const text = normalize(textOf(root));
    const controls = deepQuery(root, 'input,textarea,select,[contenteditable="true"],iframe');
    const buttons = deepQuery(root, 'button,input[type="button"],input[type="submit"],a[role="button"]');
    const labels = controls.map((control) => getControlLabel(control, root)).join(' ');
    const buttonText = buttons.map((button) => normalize(`${textOf(button)} ${button.value || ''} ${button.getAttribute('aria-label') || ''}`)).join(' ');

    const subject = COMPOSE_SIGNALS.subject.test(`${labels} ${text}`) && controls.some((control) => {
      const label = getControlLabel(control, root);
      return /temat/.test(label) || /subject/.test(label);
    });
    const send = COMPOSE_SIGNALS.send.test(buttonText);
    const recipients = COMPOSE_SIGNALS.recipients.test(`${text} ${buttonText}`);
    const editor = controls.some((control) => {
      const tag = control.tagName?.toLowerCase();
      const label = getControlLabel(control, root);
      return tag === 'textarea' || control.isContentEditable || tag === 'iframe' || /tresc|edycja|editor|message/i.test(label);
    });

    return { subject, send, recipients, editor, text, controls, buttons };
  }

  function isComposePage(root) {
    const signals = collectComposeSignals(root);
    return signals.subject && (signals.send || signals.recipients) && signals.editor;
  }

  function isRecipientDialog(root) {
    const text = normalize(textOf(root));
    const hasTabs = /odbiorcy indywidualni/.test(text) && /grupy zajeciowe/.test(text);
    const hasAction = /zapisz i zamknij|dodaj|anuluj/.test(text);
    return hasTabs && hasAction;
  }

  function getHistoryTables(root) {
    return deepQuery(root, 'table').filter((table) => {
      if (!table.isConnected) return false;
      const rows = deepQuery(table, 'tr').filter((row) => row.closest?.('table') === table);
      const header = rows.slice(0, 3).map((row) => textOf(row)).join(' ');
      const normalizedHeader = normalize(header);
      const pageText = normalize(textOf(root));
      const hasSubject = /temat|wiadomosc/.test(normalizedHeader);
      const hasDateOrRecipient = /data|wyslano|odbiorca|adresat|status/.test(normalizedHeader);
      const historyContext = /historia|wyslane|szkice|wiadomosci wyslane/.test(pageText) || /historia|wyslane|szkice/.test(getAction());
      return hasSubject && hasDateOrRecipient && historyContext && rows.some((row) => row.querySelector('td'));
    });
  }

  function isMailPage(root) {
    const signals = collectComposeSignals(root);
    if (signals.subject && (signals.send || signals.recipients) && signals.editor) return true;
    if (isRecipientDialog(root)) return true;
    if (getHistoryTables(root).length) return true;

    const action = getAction();
    const titleText = deepQuery(root, 'h1,h2,h3,h4,[role="heading"]')
      .map((heading) => normalize(textOf(heading))).join(' ');
    return MAIL_ACTION.test(action) && MAIL_HEADING.test(`${titleText} ${normalize(textOf(root)).slice(0, 600)}`);
  }

  function findComposerForm(root) {
    const forms = deepQuery(root, 'form').filter((form) => form.isConnected);
    const candidates = forms.map((form) => {
      const text = normalize(textOf(form));
      const controls = deepQuery(form, 'input,textarea,select,[contenteditable="true"],iframe');
      const buttons = deepQuery(form, 'button,input[type="submit"],input[type="button"]');
      const hasSubject = /temat/.test(text) || controls.some((control) => /temat|subject/.test(getControlLabel(control, form)));
      const hasSend = buttons.some((button) => /wyslij/.test(normalize(`${textOf(button)} ${button.value || ''}`)));
      const hasRecipients = /dodaj odbiorcow/.test(text);
      const hasEditor = controls.some((control) => control.tagName === 'TEXTAREA' || control.isContentEditable || control.tagName === 'IFRAME');
      const score = (hasSubject ? 3 : 0) + (hasSend ? 2 : 0) + (hasRecipients ? 2 : 0) + (hasEditor ? 2 : 0);
      return { form, score };
    }).filter((candidate) => candidate.score >= 6).sort((a, b) => b.score - a.score);

    return candidates[0]?.form || null;
  }

  function isComposedDescendant(ancestor, node) {
    let current = node;
    while (current) {
      if (current === ancestor) return true;
      current = composedParent(current);
    }
    return false;
  }

  function findComposeSurface(root, form) {
    if (form) return form;
    const controls = deepQuery(root, 'input,textarea,select,[contenteditable="true"],iframe');
    const subject = controls.find((control) => /temat|subject/.test(getControlLabel(control, root)));
    const send = deepQuery(root, 'button,input[type="button"],input[type="submit"],a[role="button"]')
      .find((button) => /wyslij/.test(normalize(`${textOf(button)} ${button.value || ''}`)));
    const editor = controls.find((control) => control.tagName === 'TEXTAREA' || control.isContentEditable || control.tagName === 'IFRAME');
    if (!subject || !send || !editor) return null;

    let current = subject;
    for (let depth = 0; depth < 9 && current && current !== root; depth += 1) {
      if (isComposedDescendant(current, send) && isComposedDescendant(current, editor)) return current;
      current = composedParent(current);
    }
    return null;
  }

  function markComposeForm(root) {
    const form = findComposerForm(root);
    const surface = findComposeSurface(root, form);
    if (surface) {
      mark(surface, FORM_MARKER);
      addClass(surface, 'um-mail-form-surface');
    }
    const scope = surface || root;

    for (const heading of deepQuery(root, 'h1,h2,h3,h4,[role="heading"]')) {
      const value = normalize(textOf(heading));
      if (/usos.?mail|nowa wiadomosc|wysylanie wiadomosci/.test(value)) {
        mark(heading, HEADING_MARKER);
      }
    }

    const controls = deepQuery(scope, 'input,textarea,select,[contenteditable="true"],iframe');
    for (const control of controls) {
      const label = getControlLabel(control, scope);
      const tag = control.tagName?.toLowerCase();
      if (/temat|subject/.test(label)) {
        mark(control, SUBJECT_MARKER);
        addClass(control, 'um-mail-subject');
      }
      if (['text', 'email', 'search'].includes(control.type) || ['textarea', 'select'].includes(tag) || control.isContentEditable) {
        mark(control, CONTROL_MARKER);
        addClass(control, 'um-mail-control');
      }
      if (tag === 'iframe') {
        const frameLabel = normalize(`${control.title || ''} ${control.name || ''} ${control.id || ''} ${label}`);
        if (/editor|tresc|wiadom|content|text/.test(frameLabel) || controls.some((other) => other.tagName === 'TEXTAREA' && /tresc|wiadom/.test(getControlLabel(other, scope)))) {
          addClass(control, 'um-mail-editor-frame');
          mark(control, CONTROL_MARKER);
        }
      }
    }

    for (const button of deepQuery(scope, 'button,input[type="button"],input[type="submit"],a[role="button"]')) {
      const value = normalize(`${textOf(button)} ${button.value || ''} ${button.getAttribute('aria-label') || ''}`);
      if (/^wyslij\b|wyslij wiadomosc/.test(value)) {
        addClass(button, 'um-mail-action-send');
        mark(button, BUTTON_MARKER, 'send');
      } else if (/^zapisz\b|zapisz szkic/.test(value)) {
        addClass(button, 'um-mail-action-save');
        mark(button, BUTTON_MARKER, 'save');
      } else if (/dodaj odbiorcow|pokaz adresy/.test(value)) {
        addClass(button, 'um-mail-action-recipients');
        mark(button, BUTTON_MARKER, 'recipients');
        markRecipientsContainer(button, scope);
      } else if (/zalacz plik|dodaj zalacznik/.test(value)) {
        addClass(button, 'um-mail-action-attach');
        mark(button, BUTTON_MARKER, 'attach');
      } else if (/anuluj|zamknij/.test(value)) {
        addClass(button, 'um-mail-action-cancel');
        mark(button, BUTTON_MARKER, 'cancel');
      }
    }

    for (const notice of deepQuery(scope, 'info-box,[role="alert"],[role="status"],.alert,.notice,.notification,.komunikat')) {
      const value = normalize(textOf(notice.shadowRoot || notice) || textOf(notice));
      if (/usos.?mail|odpowiedz|odbiorc|adres e-mail|wiadomosc/.test(value)) {
        mark(notice, NOTICE_MARKER);
      }
    }
  }

  function markRecipientsContainer(button, root) {
    let candidate = button;
    for (let depth = 0; depth < 6; depth += 1) {
      candidate = composedParent(candidate);
      if (!candidate || candidate === root) break;
      const value = normalize(textOf(candidate));
      if (value.length < 1200 && (value.includes('do:') || value.includes('odbiorc') || value.includes('adresat'))) {
        mark(candidate, RECIPIENTS_MARKER);
        addClass(candidate, 'um-mail-recipients');
        break;
      }
    }
  }

  function markRecipientDialog(root) {
    for (const candidate of deepQuery(root, '[role="dialog"],.modal,.ui-dialog,fieldset,section,div')) {
      const value = normalize(textOf(candidate));
      if (value.length > 100 && value.length < 5000 && RECIPIENT_TABS.test(value) && /zapisz i zamknij/.test(value)) {
        mark(candidate, DIALOG_MARKER);
        addClass(candidate, 'um-mail-recipient-dialog');
        for (const button of deepQuery(candidate, 'button,input[type="button"],input[type="submit"],a[role="button"]')) {
          const label = normalize(`${textOf(button)} ${button.value || ''}`);
          if (/zapisz|anuluj|dodaj|usun/.test(label)) addClass(button, 'um-mail-dialog-action');
        }
        break;
      }
    }
  }

  function getDataRows(table) {
    const emptyRowText = /^(brak elementow|brak wiadomosci|brak wyslanych wiadomosci|nie znaleziono elementow|brak wynikow)$/;
    const headerCellText = /^(temat|status wyslania|data wyslania|odbiorca|adresat|zaznacz|wybierz)$/;

    return deepQuery(table, 'tr').filter((row) => {
      if (row.closest?.('table') !== table || row.querySelector('th')) return false;

      const cells = Array.from(row.cells || []).filter((cell) => cell.tagName?.toLowerCase() === 'td');
      if (cells.length < 2) return false;

      const cellTexts = cells.map((cell) => normalize(textOf(cell)));
      const meaningful = cellTexts.filter((value) => value.length > 1 && !headerCellText.test(value));
      const rowText = normalize(textOf(row));

      // USOS renders its empty-state message in a single colspan cell.
      // It is a placeholder, not a sent-message record.
      if (!rowText || emptyRowText.test(rowText) || /brak elementow|brak wiadomosci|nie znaleziono elementow/.test(rowText)) return false;
      if (cells.some((cell) => Number(cell.colSpan || 1) > 1) && meaningful.length <= 1) return false;

      // Some USOS table variants render their column labels as TD elements.
      if (cellTexts.some((value) => /^(temat|status wyslania|data wyslania)$/.test(value))) return false;

      // A real history record needs content in at least two separate cells
      // (typically subject plus status/date). Checkbox-only and spacer rows
      // must not inflate the message count.
      if (meaningful.length < 2) return false;
      if (meaningful.every((value) => /^(usun|wybierz|zaznacz|\-)$/.test(value))) return false;

      return rowText.length >= 5;
    });
  }

  function createHistoryToolbar(table) {
    if (table.hasAttribute(TABLE_MARKER)) return;
    mark(table, TABLE_MARKER);
    const toolbar = document.createElement('section');
    toolbar.className = 'um-mail-history-toolbar';
    toolbar.setAttribute(TOOLBAR_MARKER, 'true');
    toolbar.setAttribute('role', 'search');

    const label = document.createElement('label');
    label.textContent = 'Szukaj w historii';
    const input = document.createElement('input');
    input.type = 'search';
    input.id = `um-mail-history-search-${++idCounter}`;
    input.name = input.id;
    input.autocomplete = 'off';
    input.placeholder = 'Temat, odbiorca lub data…';
    input.setAttribute('aria-label', 'Szukaj wiadomości w historii');
    label.appendChild(input);

    const count = document.createElement('span');
    count.className = 'um-mail-history-count';
    count.setAttribute('aria-live', 'polite');
    toolbar.append(label, count);

    const reference = table.parentNode;
    if (reference) reference.insertBefore(toolbar, table);

    const state = { toolbar, input, count, rows: [], apply: null };
    const apply = () => {
      const query = normalize(input.value);
      let visible = 0;

      for (const item of state.rows) {
        const hide = Boolean(query) && !item.text.includes(query);
        if (hide) {
          item.row.hidden = true;
          item.row.setAttribute(ROW_HIDDEN_MARKER, 'true');
        } else {
          item.row.hidden = item.hidden;
          item.row.removeAttribute(ROW_HIDDEN_MARKER);
          if (item.ariaHidden === null) item.row.removeAttribute('aria-hidden');
          else item.row.setAttribute('aria-hidden', item.ariaHidden);
        }
        if (!hide && !item.hidden) visible += 1;
      }

      let summary;
      if (state.rows.length === 0) {
        summary = 'Brak wiadomości w historii';
      } else if (query && visible === 0) {
        summary = `Brak wiadomości pasujących do wyszukiwania (0 z ${state.rows.length})`;
      } else {
        summary = `Wyświetlono ${visible} z ${state.rows.length} wiadomości`;
      }
      // Avoid feeding our own identical text update back into the page observer.
      if (count.textContent !== summary) count.textContent = summary;
    };
    state.apply = apply;

    input.addEventListener('input', apply);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
      }
    });

    tableStates.set(table, state);
    syncHistoryTable(table, state);
  }

  function restoreRowItem(item) {
    if (!item?.row?.isConnected) return;
    item.row.hidden = item.hidden;
    item.row.removeAttribute(ROW_HIDDEN_MARKER);
    if (item.ariaHidden === null) item.row.removeAttribute('aria-hidden');
    else item.row.setAttribute('aria-hidden', item.ariaHidden);
  }

  function syncHistoryTable(table, state) {
    const currentRows = new Set(getDataRows(table));

    // Restore rows that stopped representing messages after an AJAX refresh.
    for (const item of state.rows) {
      if (!currentRows.has(item.row)) restoreRowItem(item);
    }
    state.rows = state.rows.filter((item) => currentRows.has(item.row));

    const knownRows = new Set(state.rows.map((item) => item.row));
    for (const row of currentRows) {
      if (knownRows.has(row)) continue;
      state.rows.push({
        row,
        text: normalize(textOf(row)),
        hidden: row.hidden,
        ariaHidden: row.getAttribute('aria-hidden')
      });
    }

    for (const item of state.rows) item.text = normalize(textOf(item.row));
    state.apply?.();
  }

  function restoreEmptyPager(element, state) {
    if (!element?.isConnected || !state) return;
    if (state.display) element.style.setProperty('display', state.display, state.priority || '');
    else element.style.removeProperty('display');
    element.removeAttribute(EMPTY_PAGER_MARKER);
  }

  function hideEmptyHistoryPager(root, isEmpty) {
    for (const [previous, state] of emptyPagerElements) restoreEmptyPager(previous, state);
    emptyPagerElements.clear();
    if (!isEmpty) return;

    const candidates = deepQuery(root, 'div,span,p,small,td')
      .filter((element) => {
        const value = normalize(textOf(element));
        return /wyswietlane sa elementy/.test(value) && /sposrod 0/.test(value);
      })
      .sort((a, b) => textOf(a).length - textOf(b).length);

    const target = candidates[0];
    if (!target) return;
    const state = {
      display: target.style.getPropertyValue('display'),
      priority: target.style.getPropertyPriority('display')
    };
    emptyPagerElements.set(target, state);
    mark(target, EMPTY_PAGER_MARKER);
    // Inline important style keeps this cleanup reliable even if the host page
    // uses a high-specificity display rule for its legacy pagination block.
    target.style.setProperty('display', 'none', 'important');
  }

  function decorateHistory(root) {
    const tables = getHistoryTables(root);
    const current = new Set(tables);
    for (const table of tables) {
      const state = tableStates.get(table);
      if (state) syncHistoryTable(table, state);
      else createHistoryToolbar(table);
    }

    for (const [table, state] of tableStates) {
      if (!table.isConnected || !current.has(table)) restoreHistoryTable(table, state);
    }

    const totalMessages = tables.reduce((sum, table) => sum + (tableStates.get(table)?.rows.length || 0), 0);
    hideEmptyHistoryPager(root, totalMessages === 0 && tables.length > 0);
  }

  function restoreHistoryTable(table, state) {
    state?.toolbar?.remove();
    for (const item of state?.rows || []) {
      if (!item.row.isConnected) continue;
      item.row.hidden = item.hidden;
      if (item.ariaHidden === null) item.row.removeAttribute('aria-hidden');
      else item.row.setAttribute('aria-hidden', item.ariaHidden);
      item.row.removeAttribute(ROW_HIDDEN_MARKER);
    }
    table?.removeAttribute(TABLE_MARKER);
    tableStates.delete(table);
  }

  function applyEditorFrameTheme(frame) {
    if (!frame) return;
    try {
      const doc = frame.contentDocument;
      if (!doc?.documentElement) return;
      let style = doc.getElementById(EDITOR_FRAME_STYLE_ID);
      if (!style) {
        style = doc.createElement('style');
        style.id = EDITOR_FRAME_STYLE_ID;
        style.textContent = `
          html, body {
            min-height: 100% !important;
            margin: 0 !important;
            background: #0b1728 !important;
            color: #edf3ff !important;
            color-scheme: dark !important;
            font: 14px/1.6 Inter, system-ui, sans-serif !important;
          }
          body { padding: 12px !important; caret-color: #f3f6ff !important; }
          body:focus { outline: 0 !important; }
          a { color: #a9c5ff !important; }
          p, div, span, li, blockquote { color: inherit !important; }
          ::selection { background: rgba(131,167,255,.32) !important; color: #fff !important; }
        `;
        (doc.head || doc.documentElement).appendChild(style);
      }
      editorFrameDocuments.set(frame, doc);
    } catch {
      // Some legacy editors use an opaque/sandboxed frame. The outer iframe
      // still receives the dark background from the stylesheet.
    }
  }

  function styleEditorFrames(root) {
    for (const frame of deepQuery(root || document, 'iframe.um-mail-editor-frame, iframe[data-usos-modernizer-mail-control="true"]')) {
      if (!editorFrameLoadHandlers.has(frame)) {
        const onLoad = () => {
          applyEditorFrameTheme(frame);
          scheduleRefresh();
        };
        frame.addEventListener('load', onLoad);
        editorFrameLoadHandlers.set(frame, onLoad);
      }
      applyEditorFrameTheme(frame);
    }
  }

  function clearEditorFrameThemes() {
    for (const [frame, handler] of editorFrameLoadHandlers) frame.removeEventListener('load', handler);
    editorFrameLoadHandlers.clear();
    for (const [frame, doc] of editorFrameDocuments) {
      try { doc.getElementById(EDITOR_FRAME_STYLE_ID)?.remove(); } catch { /* Frame may have navigated. */ }
    }
    editorFrameDocuments.clear();
  }

  function injectShadowStyles(root) {
    const hosts = deepQuery(root || document, '*');
    for (const host of hosts) {
      if (!host.shadowRoot || shadowRootsStyled.has(host.shadowRoot)) continue;
      const style = document.createElement('style');
      style.id = SHADOW_STYLE_ID;
      style.textContent = SHADOW_CSS;
      host.shadowRoot.appendChild(style);
      shadowRootsStyled.add(host.shadowRoot);
    }
  }

  function clearShadowStyles() {
    for (const shadowRoot of shadowRootsStyled) {
      shadowRoot.getElementById?.(SHADOW_STYLE_ID)?.remove();
    }
    shadowRootsStyled.clear();
  }

  function restoreAll() {
    for (const [table, state] of Array.from(tableStates.entries())) restoreHistoryTable(table, state);
    for (const [element, attributes] of marked) {
      if (!element?.isConnected) continue;
      for (const attribute of attributes) element.removeAttribute(attribute);
    }
    marked.clear();

    for (const [element, classes] of classMarks) {
      if (!element?.isConnected) continue;
      for (const className of classes) element.classList.remove(className);
    }
    classMarks.clear();
    document.documentElement.classList.remove(PAGE_CLASS);
    clearShadowStyles();
    clearEditorFrameThemes();
    for (const [element, state] of emptyPagerElements) restoreEmptyPager(element, state);
    emptyPagerElements.clear();
    currentRoot = null;
    currentUrl = '';
  }

  function refresh() {
    queued = false;
    if (!active || !enabled) return;

    const url = location.href;
    if (currentUrl && currentUrl !== url) restoreAll();
    currentUrl = url;

    const root = findPageRoot();
    if (!root || !isMailPage(root)) {
      if (currentRoot) restoreAll();
      currentUrl = url;
      return;
    }

    if (currentRoot && currentRoot !== root) restoreAll();
    currentRoot = root;
    document.documentElement.classList.add(PAGE_CLASS);
    mark(root, ROOT_MARKER);

    const signals = collectComposeSignals(root);
    const compose = signals.subject && (signals.send || signals.recipients) && signals.editor;
    if (compose) markComposeForm(root);
    styleEditorFrames(root);

    markRecipientDialog(document);
    decorateHistory(root);
    injectShadowStyles(root);
  }

  function scheduleRefresh() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(refresh);
  }

  function start(settings = {}) {
    enabled = settings.redesignUsosMail !== false;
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
  namespace.modules.usosMail = { start, stop };
})();
