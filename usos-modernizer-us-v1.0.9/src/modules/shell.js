(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});
  const HTML_CLASS = 'usos-modernizer-shell-enabled';
  const HOST_MARKER = 'data-usos-modernizer-shell-host';
  const CURRENT_MARKER = 'data-usos-modernizer-shell-current';
  const PARENT_CURRENT_MARKER = 'data-usos-modernizer-shell-parent-current';
  const UTILITY_STRIP_MARKER = 'data-usos-modernizer-utility-strip';
  const LIGHT_SURFACE_MARKER = 'data-usos-modernizer-dark-surface';
  const FOOTER_MARKER = 'data-usos-modernizer-dark-footer';
  const BEFORE_SURFACE_MARKER = 'data-usos-modernizer-dark-before';
  const AFTER_SURFACE_MARKER = 'data-usos-modernizer-dark-after';
  const SURFACE_STYLE_ID = 'usos-modernizer-shell-dark-surfaces-style';
  const DARK_CONTROL_MARKER = 'data-usos-modernizer-dark-control';
  const DARK_LABEL_MARKER = 'data-usos-modernizer-dark-label';
  const DARK_CONTROL_STYLE_ID = 'usos-modernizer-shell-dark-controls-style';

  /* A dedicated, last-in-root stylesheet for legacy USOS form controls.
     Catalogue inputs use component-local placeholder rules that can override
     the generic shell stylesheet. The marker gives our selectors higher
     specificity, and the style is kept last in each open root. */
  const DARK_CONTROL_CSS = `
    input[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"],
    textarea[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"],
    select[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"],
    [contenteditable="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"] {
      color-scheme: dark !important;
      color: #edf3ff !important;
      -webkit-text-fill-color: #edf3ff !important;
      caret-color: #edf3ff !important;
      background-color: #0c1728 !important;
      border-color: rgba(139, 167, 255, .36) !important;
    }
    input[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]::placeholder,
    textarea[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]::placeholder {
      color: #c3d0e3 !important;
      -webkit-text-fill-color: #c3d0e3 !important;
      opacity: 1 !important;
      font-style: normal !important;
    }
    input[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]::-webkit-input-placeholder,
    textarea[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]::-webkit-input-placeholder {
      color: #c3d0e3 !important;
      -webkit-text-fill-color: #c3d0e3 !important;
      opacity: 1 !important;
      font-style: normal !important;
    }
    input[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]::-moz-placeholder,
    textarea[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]::-moz-placeholder {
      color: #c3d0e3 !important;
      opacity: 1 !important;
      font-style: normal !important;
    }
    input[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]:-ms-input-placeholder,
    textarea[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]:-ms-input-placeholder,
    input[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]::-ms-input-placeholder,
    textarea[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]::-ms-input-placeholder {
      color: #c3d0e3 !important;
      opacity: 1 !important;
      font-style: normal !important;
    }
    input[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]:focus::placeholder,
    textarea[${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"][${DARK_CONTROL_MARKER}="true"]:focus::placeholder {
      color: #aebed5 !important;
      -webkit-text-fill-color: #aebed5 !important;
      opacity: 1 !important;
    }
    select[${DARK_CONTROL_MARKER}="true"] option {
      color: #e8effb !important;
      background: #101d30 !important;
    }

    /* USOS catalogue selectors render their visible placeholder as a floating
       <label for="input"> inside the text-field component's own Shadow DOM.
       The nested native <input> has an empty placeholder attribute, so styling
       ::placeholder cannot affect the text users actually see. */
    label[${DARK_LABEL_MARKER}="true"][${DARK_LABEL_MARKER}="true"][${DARK_LABEL_MARKER}="true"],
    label[${DARK_LABEL_MARKER}="true"][${DARK_LABEL_MARKER}="true"][${DARK_LABEL_MARKER}="true"] * {
      color: #cbd8eb !important;
      -webkit-text-fill-color: #cbd8eb !important;
      opacity: 1 !important;
      text-shadow: none !important;
    }
    :host(text-field) #container #input-cont input#input[${DARK_CONTROL_MARKER}="true"] {
      color: #edf3ff !important;
      -webkit-text-fill-color: #edf3ff !important;
      caret-color: #edf3ff !important;
      color-scheme: dark !important;
      background-color: #0c1728 !important;
      border-color: rgba(139, 167, 255, .36) !important;
    }
    :host(text-field) #container #input-cont input#input[${DARK_CONTROL_MARKER}="true"]::placeholder {
      color: #c3d0e3 !important;
      -webkit-text-fill-color: #c3d0e3 !important;
      opacity: 1 !important;
    }
    :host(text-field) #container #input-cont label[for="input"][${DARK_LABEL_MARKER}="true"] {
      color: #cbd8eb !important;
      -webkit-text-fill-color: #cbd8eb !important;
      background: #0c1728 !important;
      opacity: 1 !important;
      text-shadow: none !important;
      border-radius: 3px !important;
      padding-inline: 3px !important;
    }
    :host(text-field) #container #input-cont label[for="input"][${DARK_LABEL_MARKER}="true"] * {
      color: #cbd8eb !important;
      -webkit-text-fill-color: #cbd8eb !important;
    }
  `;

  const SHADOW_SURFACE_CSS = `
    :host { color-scheme: dark; }

    /* Shared finishing layer for legacy pages rendered inside Web Components. */
    [role="listbox"], [role="menu"], [role="dialog"], dialog,
    #results-popup, #results-container, [id*="results-popup" i],
    [class*="autocomplete" i], [class*="suggestion" i], .dropdown-menu {
      color-scheme: dark !important;
      border: 1px solid rgba(139,167,255,.25) !important;
      border-radius: 9px !important;
      background: #101d30 !important;
      color: #e8effb !important;
      box-shadow: 0 12px 30px rgba(0,0,0,.34) !important;
    }
    [role="option"], [role="menuitem"], .dropdown-item {
      color: #dce7f8 !important;
      text-decoration: none !important;
    }
    [role="option"]:hover, [role="option"][aria-selected="true"],
    [role="menuitem"]:hover, .dropdown-item:hover, .dropdown-item:focus {
      background: rgba(139,167,255,.13) !important;
      color: #fff !important;
    }
    [role="tablist"], .tabs, .tab-list, .nav-tabs {
      display: flex !important;
      flex-wrap: wrap !important;
      align-items: center !important;
      gap: 5px !important;
      padding: 5px !important;
      border: 1px solid rgba(139,167,255,.18) !important;
      border-radius: 10px !important;
      background: #0e1929 !important;
    }
    [role="tab"], .tab, .nav-tabs > li > a {
      min-height: 34px !important;
      padding: 8px 12px !important;
      border: 1px solid transparent !important;
      border-radius: 7px !important;
      background: transparent !important;
      color: #b9c9e1 !important;
      font-weight: 650 !important;
      text-decoration: none !important;
    }
    [role="tab"][aria-selected="true"], .tab.active, .nav-tabs > li.active > a {
      border-color: rgba(243,179,94,.28) !important;
      background: rgba(243,179,94,.11) !important;
      color: #fff !important;
    }
    [role="tabpanel"], .tab-content, .tab-pane { color: #e8effb !important; }
    :host :where(.muted, .text-muted, .help-text, .hint, .subtitle, .description) {
      color: #a7b8d2 !important;
    }
    :host :where(mark) {
      padding: 1px 4px !important;
      border-radius: 4px !important;
      background: rgba(243,179,94,.2) !important;
      color: #ffe2b7 !important;
    }
    :host :where(kbd) {
      padding: 2px 6px !important;
      border: 1px solid rgba(139,167,255,.24) !important;
      border-radius: 5px !important;
      background: #16243a !important;
      color: #e8effb !important;
    }
    [role="tooltip"], .tooltip, .uwb-tooltip {
      border: 1px solid rgba(139,167,255,.22) !important;
      border-radius: 7px !important;
      background: #101d30 !important;
      color: #e8effb !important;
      box-shadow: 0 8px 22px rgba(0,0,0,.32) !important;
    }
    [role="alert"], [role="status"], .info-box, .alert, .notice, .notification {
      color: #e8effb !important;
      border-color: rgba(139,167,255,.2) !important;
      border-radius: 10px !important;
    }
    .pagination, .pager, .paginator {
      display: flex !important;
      flex-wrap: wrap !important;
      align-items: center !important;
      gap: 5px !important;
      color: #a7b8d2 !important;
    }
    .pagination a, .pagination button, .pager a, .pager button,
    .paginator a, .paginator button {
      border: 1px solid rgba(139,167,255,.19) !important;
      border-radius: 7px !important;
      background: #132239 !important;
      color: #cbd8eb !important;
    }
    :host :where(dl, dt, dd) { color: #dce6f6 !important; }
    :host :where(dt) { color: #9fb3d0 !important; font-weight: 700 !important; }
    :host :where(dd) { margin-inline-start: 0 !important; }
    :host([${LIGHT_SURFACE_MARKER}="true"]) {
      color-scheme: dark !important;
      background: linear-gradient(145deg, #14243a 0%, #101b2c 100%) !important;
      color: #e8effb !important;
      border-color: rgba(139, 167, 255, .20) !important;
    }
    [${LIGHT_SURFACE_MARKER}="true"] {
      color-scheme: dark !important;
      background: linear-gradient(145deg, #14243a 0%, #101b2c 100%) !important;
      color: #e8effb !important;
      border-color: rgba(139, 167, 255, .20) !important;
    }
    [${LIGHT_SURFACE_MARKER}="true"] :where(*) {
      color: #e4ecfa !important;
      text-shadow: none !important;
    }
    [${LIGHT_SURFACE_MARKER}="true"] :where(a) { color: #a9c5ff !important; }
    [${LIGHT_SURFACE_MARKER}="true"][${BEFORE_SURFACE_MARKER}="true"]::before,
    [${BEFORE_SURFACE_MARKER}="true"]::before {
      background: linear-gradient(145deg, #14243a 0%, #101b2c 100%) !important;
      color: #e8effb !important;
    }
    [${LIGHT_SURFACE_MARKER}="true"][${AFTER_SURFACE_MARKER}="true"]::after,
    [${AFTER_SURFACE_MARKER}="true"]::after {
      background: linear-gradient(145deg, #14243a 0%, #101b2c 100%) !important;
      color: #e8effb !important;
    }
    [${FOOTER_MARKER}="true"] {
      color-scheme: dark !important;
      background: #111d2e !important;
      color: #dce6f6 !important;
      border-color: rgba(139, 167, 255, .18) !important;
    }
    [${FOOTER_MARKER}="true"] :where(*) {
      color: #dce6f6 !important;
      text-shadow: none !important;
    }
    [${FOOTER_MARKER}="true"] :where(a) { color: #a9c5ff !important; }
    [${FOOTER_MARKER}="true"] :where(img, svg, canvas) { filter: none !important; }
    [${LIGHT_SURFACE_MARKER}="true"] :where(button, input[type="button"], input[type="submit"], input[type="reset"]) {
      background: linear-gradient(180deg, #203653, #172a43) !important;
      border-color: rgba(139, 167, 255, .30) !important;
      color: #edf3ff !important;
    }
    [${LIGHT_SURFACE_MARKER}="true"] :where(input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), select, textarea, [contenteditable="true"]) {
      color-scheme: dark !important;
      background: #0c1728 !important;
      border-color: rgba(139, 167, 255, .28) !important;
      color: #edf3ff !important;
    }
    :host :where(input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), select, textarea, [contenteditable="true"]) {
      color-scheme: dark !important;
      background-color: #0c1728 !important;
      border-color: rgba(139, 167, 255, .25) !important;
      color: #edf3ff !important;
    }
    :host :where(select option) { background: #101d30 !important; color: #e8effb !important; }
    :host :where(input::placeholder, textarea::placeholder) { color: #8092ad !important; }
    /* Explicit selectors beat older component-local catalogue/search styles. */
    input::placeholder,
    textarea::placeholder,
    input::-webkit-input-placeholder,
    textarea::-webkit-input-placeholder,
    input::-moz-placeholder,
    textarea::-moz-placeholder,
    input:-ms-input-placeholder,
    textarea:-ms-input-placeholder,
    input::-ms-input-placeholder,
    textarea::-ms-input-placeholder,
    :host input::placeholder,
    :host textarea::placeholder {
      color: #b8c8df !important;
      opacity: 1 !important;
      -webkit-text-fill-color: #b8c8df !important;
    }
    input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="hidden"]),
    textarea,
    select,
    [contenteditable="true"] {
      color: #edf3ff !important;
      caret-color: #edf3ff !important;
      color-scheme: dark !important;
    }
    input:focus::placeholder,
    textarea:focus::placeholder {
      color: #91a8c8 !important;
      opacity: .82 !important;
      -webkit-text-fill-color: #91a8c8 !important;
    }
  `;

  const SHADOW_STYLES = {
    'usos-layout': `
      :host([${HOST_MARKER}="true"]) {
        display: block !important;
        width: 100% !important;
        max-width: none !important;
        min-width: 320px !important;
        color: #e8eef9 !important;
        background: #0a111d !important;
      }
      :host([${HOST_MARKER}="true"]) #layout-container {
        box-sizing: border-box !important;
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;
        margin: 0 auto !important;
      }
      :host([${HOST_MARKER}="true"]) slot[name="page-body"] {
        display: block !important;
        min-width: 0 !important;
      }
      #top-bar, .top-bar, .uwb-topbar, [class*="top-bar"],
      [class*="topbar"], [class*="utility-bar"], [class*="user-bar"] {
        background: #080e18 !important;
        color: #dce6f6 !important;
        border-bottom: 1px solid rgba(139, 167, 255, .16) !important;
        color-scheme: dark !important;
      }
      #top-bar :where(*), .top-bar :where(*), .uwb-topbar :where(*),
      [class*="top-bar"] :where(*), [class*="topbar"] :where(*) {
        color: inherit !important;
      }
      [${UTILITY_STRIP_MARKER}="true"] {
        background: #080e18 !important;
        color: #dce6f6 !important;
        border-bottom: 1px solid rgba(139, 167, 255, .16) !important;
        color-scheme: dark !important;
      }
      [${UTILITY_STRIP_MARKER}="true"] :where(*) {
        color: inherit !important;
        text-shadow: none !important;
      }
      :host([${HOST_MARKER}="true"]) ::slotted(*) {
        color: #dce6f6;
      }
    `,
    'app-header': `
      :host([${HOST_MARKER}="true"]) {
        display: block !important;
        width: 100% !important;
        min-width: 0 !important;
        color: #f3f6ff !important;
      }
      :host([${HOST_MARKER}="true"]) a {
        color: #f3f6ff !important;
        text-decoration: none !important;
      }
      :host([${HOST_MARKER}="true"]) a:focus-visible,
      :host([${HOST_MARKER}="true"]) button:focus-visible {
        outline: 2px solid #f3b35e !important;
        outline-offset: 3px !important;
      }
      :host([${HOST_MARKER}="true"]) header,
      :host([${HOST_MARKER}="true"]) .header,
      :host([${HOST_MARKER}="true"]) .app-header,
      :host([${HOST_MARKER}="true"]) [class*="banner"] {
        box-sizing: border-box !important;
        border-bottom: 1px solid rgba(139, 167, 255, .18) !important;
      }
      /* The authentication strip sits above the university banner. Keep it dark
         without replacing the university's branded image/banner. */
      :host([${HOST_MARKER}="true"]) #top-bar,
      :host([${HOST_MARKER}="true"]) .top-bar,
      :host([${HOST_MARKER}="true"]) .uwb-topbar,
      :host([${HOST_MARKER}="true"]) [class*="top-bar"],
      :host([${HOST_MARKER}="true"]) [class*="topbar"],
      :host([${HOST_MARKER}="true"]) [class*="utility-bar"],
      :host([${HOST_MARKER}="true"]) [class*="user-bar"] {
        background: #080e18 !important;
        color: #dce6f6 !important;
        border-bottom: 1px solid rgba(139, 167, 255, .16) !important;
        color-scheme: dark !important;
      }
      :host([${HOST_MARKER}="true"]) #top-bar :where(*),
      :host([${HOST_MARKER}="true"]) .top-bar :where(*),
      :host([${HOST_MARKER}="true"]) .uwb-topbar :where(*),
      :host([${HOST_MARKER}="true"]) [class*="top-bar"] :where(*),
      :host([${HOST_MARKER}="true"]) [class*="topbar"] :where(*) {
        color: inherit !important;
      }
      :host([${HOST_MARKER}="true"]) [${UTILITY_STRIP_MARKER}="true"] {
        background: #080e18 !important;
        color: #dce6f6 !important;
        border-bottom: 1px solid rgba(139, 167, 255, .16) !important;
        color-scheme: dark !important;
      }
      :host([${HOST_MARKER}="true"]) [${UTILITY_STRIP_MARKER}="true"] :where(*) {
        color: inherit !important;
        text-shadow: none !important;
      }
      :host([${HOST_MARKER}="true"]) ::slotted(*) {
        color: #dce6f6;
      }
      :host([${HOST_MARKER}="true"]) img {
        max-width: 100% !important;
      }
    `,
    'menu-top': `
      :host([${HOST_MARKER}="true"]) {
        display: block !important;
        position: relative !important;
        z-index: 20 !important;
        width: 100% !important;
        min-width: 0 !important;
        color: #e8eef9 !important;
        background: #111a29 !important;
        border-bottom: 1px solid rgba(139, 167, 255, .16) !important;
        box-shadow: 0 5px 16px rgba(0, 0, 0, .13) !important;
      }
      :host([${HOST_MARKER}="true"]) nav,
      :host([${HOST_MARKER}="true"]) [role="navigation"],
      :host([${HOST_MARKER}="true"]) .menu-top,
      :host([${HOST_MARKER}="true"]) .menu-container {
        min-width: 0 !important;
        background: transparent !important;
      }
      :host([${HOST_MARKER}="true"]) nav > ul,
      :host([${HOST_MARKER}="true"]) [role="navigation"] > ul,
      :host([${HOST_MARKER}="true"]) .menu-top > ul,
      :host([${HOST_MARKER}="true"]) ul:first-of-type {
        display: flex !important;
        align-items: center !important;
        gap: 4px !important;
        flex-wrap: nowrap !important;
        width: 100% !important;
        min-width: 0 !important;
        margin: 0 !important;
        padding: 5px clamp(10px, 1.5vw, 22px) !important;
        list-style: none !important;
        overflow-x: auto !important;
        scrollbar-width: thin !important;
        background: transparent !important;
      }
      :host([${HOST_MARKER}="true"]) li {
        flex: 0 0 auto !important;
        margin: 0 !important;
        list-style: none !important;
      }
      :host([${HOST_MARKER}="true"]) a,
      :host([${HOST_MARKER}="true"]) button {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        min-height: 38px !important;
        padding: 9px 13px !important;
        border: 1px solid transparent !important;
        border-radius: 8px 8px 5px 5px !important;
        background: transparent !important;
        color: #c8d4e7 !important;
        font: 700 11px/1.2 Inter, system-ui, sans-serif !important;
        letter-spacing: .025em !important;
        text-decoration: none !important;
        white-space: nowrap !important;
        transition: background .16s ease, color .16s ease, border-color .16s ease !important;
      }
      :host([${HOST_MARKER}="true"]) a:hover,
      :host([${HOST_MARKER}="true"]) button:hover {
        background: rgba(139, 167, 255, .10) !important;
        color: #fff !important;
      }
      :host([${HOST_MARKER}="true"]) a[aria-current="page"],
      :host([${HOST_MARKER}="true"]) a.active,
      :host([${HOST_MARKER}="true"]) li.active > a,
      :host([${HOST_MARKER}="true"]) a[${CURRENT_MARKER}="true"] {
        border-color: rgba(243, 179, 94, .22) !important;
        border-bottom: 2px solid #f3b35e !important;
        background: rgba(243, 179, 94, .08) !important;
        color: #fff !important;
      }
      :host([${HOST_MARKER}="true"]) ::slotted(a),
      :host([${HOST_MARKER}="true"]) ::slotted(button) {
        display: inline-flex !important;
        align-items: center !important;
        min-height: 38px !important;
        padding: 9px 13px !important;
        border: 1px solid transparent !important;
        border-radius: 8px 8px 5px 5px !important;
        background: transparent !important;
        color: #d4dfef !important;
        font: 700 11px/1.2 Inter, system-ui, sans-serif !important;
        text-decoration: none !important;
        white-space: nowrap !important;
      }
      :host([${HOST_MARKER}="true"]) ::slotted(a:hover),
      :host([${HOST_MARKER}="true"]) ::slotted(button:hover) {
        background: rgba(139, 167, 255, .10) !important;
        color: #fff !important;
      }
    `,
    'menu-left': `
      :host([${HOST_MARKER}="true"]) {
        display: block !important;
        box-sizing: border-box !important;
        min-width: 0 !important;
        height: 100% !important;
        color: #dce6f6 !important;
        background: #121b2a !important;
        border-right: 1px solid rgba(139, 167, 255, .13) !important;
      }
      :host([${HOST_MARKER}="true"]) nav,
      :host([${HOST_MARKER}="true"]) [role="navigation"],
      :host([${HOST_MARKER}="true"]) .menu-left,
      :host([${HOST_MARKER}="true"]) .menu-container {
        box-sizing: border-box !important;
        width: 100% !important;
        min-width: 0 !important;
        padding: 14px 11px 22px !important;
        background: transparent !important;
      }
      :host([${HOST_MARKER}="true"]) ul,
      :host([${HOST_MARKER}="true"]) ol {
        margin: 0 !important;
        padding: 0 !important;
        list-style: none !important;
      }
      :host([${HOST_MARKER}="true"]) li {
        margin: 2px 0 !important;
        padding: 0 !important;
        list-style: none !important;
      }
      :host([${HOST_MARKER}="true"]) a,
      :host([${HOST_MARKER}="true"]) button {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        box-sizing: border-box !important;
        width: 100% !important;
        min-height: 34px !important;
        padding: 7px 10px !important;
        border: 1px solid transparent !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: #cbd7e9 !important;
        font: 550 12px/1.35 Inter, system-ui, sans-serif !important;
        text-align: left !important;
        text-decoration: none !important;
        transition: background .15s ease, color .15s ease, border-color .15s ease !important;
      }
      :host([${HOST_MARKER}="true"]) a:hover,
      :host([${HOST_MARKER}="true"]) button:hover {
        border-color: rgba(139, 167, 255, .11) !important;
        background: rgba(139, 167, 255, .10) !important;
        color: #fff !important;
      }
      :host([${HOST_MARKER}="true"]) a[aria-current="page"],
      :host([${HOST_MARKER}="true"]) a.active,
      :host([${HOST_MARKER}="true"]) li.active > a,
      :host([${HOST_MARKER}="true"]) a[${CURRENT_MARKER}="true"],
      :host([${HOST_MARKER}="true"]) li[${PARENT_CURRENT_MARKER}="true"] > a {
        border-color: rgba(243, 179, 94, .2) !important;
        background: linear-gradient(90deg, rgba(243, 179, 94, .15), rgba(243, 179, 94, .045)) !important;
        color: #fff !important;
        box-shadow: inset 3px 0 0 #f3b35e !important;
      }
      :host([${HOST_MARKER}="true"]) li > ul,
      :host([${HOST_MARKER}="true"]) li > ol {
        margin: 3px 0 9px 12px !important;
        padding: 3px 0 3px 9px !important;
        border-left: 1px solid rgba(139, 167, 255, .22) !important;
      }
      :host([${HOST_MARKER}="true"]) li > ul a,
      :host([${HOST_MARKER}="true"]) li > ol a {
        min-height: 29px !important;
        padding: 5px 8px !important;
        color: #aebed5 !important;
        font-size: 11px !important;
        font-weight: 500 !important;
      }
      :host([${HOST_MARKER}="true"]) li > ul a::before,
      :host([${HOST_MARKER}="true"]) li > ol a::before {
        content: "" !important;
        width: 5px !important;
        height: 5px !important;
        flex: 0 0 5px !important;
        border-radius: 50% !important;
        background: #6f8fbd !important;
      }
      :host([${HOST_MARKER}="true"]) h1,
      :host([${HOST_MARKER}="true"]) h2,
      :host([${HOST_MARKER}="true"]) h3,
      :host([${HOST_MARKER}="true"]) h4,
      :host([${HOST_MARKER}="true"]) [role="heading"],
      :host([${HOST_MARKER}="true"]) .menu-title,
      :host([${HOST_MARKER}="true"]) .section-title {
        margin: 17px 9px 7px !important;
        color: #8398b8 !important;
        font: 800 9px/1.3 Inter, system-ui, sans-serif !important;
        letter-spacing: .10em !important;
        text-transform: uppercase !important;
      }
      :host([${HOST_MARKER}="true"]) a:focus-visible,
      :host([${HOST_MARKER}="true"]) button:focus-visible,
      :host([${HOST_MARKER}="true"]) ::slotted(a:focus-visible),
      :host([${HOST_MARKER}="true"]) ::slotted(button:focus-visible) {
        outline: 2px solid #f3b35e !important;
        outline-offset: 2px !important;
      }
      :host([${HOST_MARKER}="true"]) ::slotted(a),
      :host([${HOST_MARKER}="true"]) ::slotted(button) {
        display: flex !important;
        align-items: center !important;
        width: 100% !important;
        min-height: 34px !important;
        padding: 7px 10px !important;
        border: 1px solid transparent !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: #cbd7e9 !important;
        font: 550 12px/1.35 Inter, system-ui, sans-serif !important;
        text-align: left !important;
        text-decoration: none !important;
      }
      :host([${HOST_MARKER}="true"]) ::slotted(a:hover),
      :host([${HOST_MARKER}="true"]) ::slotted(button:hover) {
        background: rgba(139, 167, 255, .10) !important;
        color: #fff !important;
      }
    `,
    'main-panel': `
      :host([${HOST_MARKER}="true"]) {
        --main-panel-inner-width: 100%;
        --main-panel-padding-length: clamp(16px, 2vw, 30px);
        display: block !important;
        box-sizing: border-box !important;
        min-width: 0 !important;
        color: #e8eef9 !important;
        color-scheme: dark !important;
        background: #0a111d !important;
      }
      :host([${HOST_MARKER}="true"]) ::slotted(*) {
        color: #e8eef9;
        color-scheme: dark;
      }
      :host([${HOST_MARKER}="true"]) .main-panel-inner,
      :host([${HOST_MARKER}="true"]) #main-panel-inner {
        box-sizing: border-box !important;
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;
        margin-inline: auto !important;
        padding-inline: clamp(16px, 2vw, 30px) !important;
      }
      :host([${HOST_MARKER}="true"]) #layout-main-content,
      :host([${HOST_MARKER}="true"]) main#layout-main-content {
        box-sizing: border-box !important;
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;
        color: #e8eef9 !important;
      }
      :host([${HOST_MARKER}="true"]) slot[name="page-body"] {
        display: block !important;
        min-width: 0 !important;
      }
    `,
    'usos-footer': `
      :host([${HOST_MARKER}="true"]) {
        display: block !important;
        box-sizing: border-box !important;
        width: 100% !important;
        min-width: 0 !important;
        color-scheme: dark !important;
        background: #111d2e !important;
        color: #dce6f6 !important;
        border-top: 1px solid rgba(139, 167, 255, .18) !important;
      }
      :host([${HOST_MARKER}="true"]) :where(*) {
        color: #dce6f6 !important;
        text-shadow: none !important;
      }
      :host([${HOST_MARKER}="true"]) :where(a) {
        color: #a9c5ff !important;
        text-decoration-color: rgba(169, 197, 255, .35) !important;
      }
      :host([${HOST_MARKER}="true"]) :where(img, svg, canvas) { filter: none !important; }
      :host([${HOST_MARKER}="true"]) ::slotted(*) { color: #dce6f6 !important; }
      :host([${HOST_MARKER}="true"]) ::slotted(a) { color: #a9c5ff !important; }
    `,
    'usos-copyright': `
      :host([${HOST_MARKER}="true"]) {
        display: block !important;
        box-sizing: border-box !important;
        width: 100% !important;
        color-scheme: dark !important;
        background: #080e18 !important;
        color: #9eafc9 !important;
        border-top: 1px solid rgba(139, 167, 255, .12) !important;
      }
      :host([${HOST_MARKER}="true"]) :where(*) {
        color: #9eafc9 !important;
        text-shadow: none !important;
      }
      :host([${HOST_MARKER}="true"]) :where(a) { color: #a9c5ff !important; }
      :host([${HOST_MARKER}="true"]) ::slotted(*) { color: #9eafc9 !important; }
    `
  };

  let active = false;
  let settings = {};
  let scanScheduled = false;
  let documentObserver = null;
  const rootObservers = new Map();
  const styledHosts = new Map();
  const markedAnchors = new Set();
  const markedItems = new Set();
  const markedUtilityStrips = new Set();
  const markedLightSurfaces = new Set();
  const markedFooterElements = new Set();
  const markedPseudoSurfaces = new Set();
  const styledSurfaceRoots = new Set();
  const styledDarkControlRoots = new Map();
  const markedDarkControls = new Set();
  const markedDarkLabels = new Set();

  function currentAction() {
    try {
      const url = new URL(location.href);
      return url.searchParams.get('_action') || url.searchParams.get('action') || '';
    } catch {
      return '';
    }
  }

  function actionFromHref(href) {
    try {
      const url = new URL(href, location.href);
      return url.searchParams.get('_action') || url.searchParams.get('action') || '';
    } catch {
      return '';
    }
  }

  function markCurrentNavigation(root) {
    const action = currentAction();
    if (!action || !root?.querySelectorAll) return;

    for (const anchor of root.querySelectorAll('a[href]')) {
      if (!anchor.isConnected) continue;
      if (actionFromHref(anchor.getAttribute('href') || anchor.href) !== action) continue;

      if (!anchor.hasAttribute(CURRENT_MARKER)) {
        anchor.setAttribute(CURRENT_MARKER, 'true');
        markedAnchors.add(anchor);
      }

      const item = anchor.closest('li');
      if (item && !item.hasAttribute(PARENT_CURRENT_MARKER)) {
        item.setAttribute(PARENT_CURRENT_MARKER, 'true');
        markedItems.add(item);
      }
    }
  }


  function markUtilityStrip(root, host) {
    if (!root?.querySelectorAll) return;
    const hostWidth = Math.max(host?.getBoundingClientRect?.().width || 0, host?.clientWidth || 0, 320);
    const selector = 'div,header,section,nav,aside,p,span,small';
    const candidates = Array.from(root.querySelectorAll(selector));
    const terms = ['zalogowany użytkownik', 'zalogowany uzytkownik', 'centralny system uwierzytelniania'];

    for (const source of candidates) {
      const text = String(source.innerText || source.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!terms.some((term) => text.includes(term))) continue;

      let candidate = source;
      let selected = null;
      for (let depth = 0; depth < 7 && candidate; depth += 1) {
        const rect = candidate.getBoundingClientRect?.();
        if (rect && rect.height >= 12 && rect.height <= 68 && rect.width >= Math.max(260, hostWidth * .55)) {
          selected = candidate;
          break;
        }
        candidate = candidate.parentElement;
      }

      if (selected && !selected.hasAttribute(UTILITY_STRIP_MARKER)) {
        selected.setAttribute(UTILITY_STRIP_MARKER, 'true');
        markedUtilityStrips.add(selected);
      }
    }
  }

  function getNavigationContext(host) {
    let current = host;
    const seen = new Set();
    while (current && !seen.has(current)) {
      seen.add(current);
      const tag = String(current.localName || '').toLowerCase();
      if (tag === 'menu-left') return 'left';
      if (tag === 'menu-top') return 'top';
      if (current.parentElement) current = current.parentElement;
      else current = current.getRootNode?.().host || null;
    }
    return '';
  }

  function parseBackgroundColor(value) {
    const match = String(value || '').match(/rgba?\(([^)]+)\)/i);
    if (!match) return null;
    const raw = match[1].trim();
    const pieces = raw.replace(/\s*\/\s*/g, ',').split(/[\s,]+/).filter(Boolean);
    if (pieces.length < 3) return null;
    const channel = (part) => {
      const number = Number.parseFloat(part);
      if (!Number.isFinite(number)) return NaN;
      return String(part).includes('%') ? number * 2.55 : number;
    };
    const alpha = pieces.length >= 4 ? Number.parseFloat(pieces[3]) : 1;
    const a = pieces.length >= 4 && String(pieces[3]).includes('%') ? alpha / 100 : alpha;
    const rgb = pieces.slice(0, 3).map(channel);
    if (rgb.some((part) => !Number.isFinite(part)) || !Number.isFinite(a)) return null;
    return { r: rgb[0], g: rgb[1], b: rgb[2], a };
  }

  function isBrightNeutralSurface(color) {
    const parsed = typeof color === 'string' ? parseBackgroundColor(color) : color;
    if (!parsed || parsed.a < 0.62) return false;
    const { r, g, b } = parsed;
    const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    return luminance >= 0.79 && spread <= 48;
  }

  function backgroundImageHasBrightStop(value) {
    const image = String(value || '');
    if (!image || image === 'none') return false;
    const colors = image.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}\b/gi) || [];
    for (const token of colors) {
      const parsed = token.startsWith('#') ? parseHexColor(token) : parseBackgroundColor(token);
      if (isBrightNeutralSurface(parsed)) return true;
    }
    return false;
  }

  function parseHexColor(value) {
    let hex = String(value || '').replace('#', '').trim();
    if (hex.length === 3 || hex.length === 4) hex = hex.slice(0, 3).split('').map((part) => part + part).join('');
    if (hex.length === 8) hex = hex.slice(0, 6);
    if (hex.length !== 6) return null;
    const number = Number.parseInt(hex, 16);
    if (!Number.isFinite(number)) return null;
    return { r: (number >> 16) & 255, g: (number >> 8) & 255, b: number & 255, a: 1 };
  }

  function shouldInspectSurface(element) {
    const tag = String(element?.localName || element?.tagName || '').toLowerCase();
    if (!tag || ['html', 'body', 'img', 'svg', 'path', 'canvas', 'video', 'audio', 'iframe', 'script', 'style', 'option', 'br', 'wbr'].includes(tag)) return false;
    if (['div', 'section', 'article', 'aside', 'nav', 'header', 'footer', 'main', 'form', 'fieldset', 'label',
      'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'li', 'a', 'button', 'input', 'textarea', 'select',
      'dialog', 'summary', 'dl', 'dt', 'dd', 'output', 'usos-timetable', 'timetable-day', 'usos-footer', 'usos-copyright'].includes(tag)) return true;
    if (tag.includes('-')) return true;
    const role = String(element.getAttribute?.('role') || '').toLowerCase();
    if (['link', 'button', 'listitem', 'article', 'region', 'contentinfo', 'group', 'gridcell', 'tab', 'tabpanel', 'tablist', 'listbox', 'option', 'menu', 'menuitem', 'dialog', 'alert', 'status', 'row', 'cell', 'grid'].includes(role)) return true;
    const hint = `${element.id || ''} ${element.className?.baseVal || element.className || ''}`.toLowerCase();
    return /(tile|card|index|footer|content|panel|box|module|catalog|kaf|entry)/.test(hint);
  }

  function pseudoHasBrightSurface(element, pseudo) {
    try {
      const style = getComputedStyle(element, pseudo);
      if (!style || style.content === 'none' || style.content === 'normal') return false;
      return isBrightNeutralSurface(style.backgroundColor) || backgroundImageHasBrightStop(style.backgroundImage);
    } catch { return false; }
  }

  function hasBrightSurfaceBackground(element) {
    try {
      const style = getComputedStyle(element);
      if (isBrightNeutralSurface(style.backgroundColor) || backgroundImageHasBrightStop(style.backgroundImage)) return { surface: true, before: false, after: false };
      const before = pseudoHasBrightSurface(element, '::before');
      const after = pseudoHasBrightSurface(element, '::after');
      return { surface: before || after, before, after };
    } catch { return { surface: false, before: false, after: false }; }
  }

  function markLightSurfaceElement(element) {
    if (!element || element.nodeType !== 1 || !element.isConnected || !shouldInspectSurface(element)) return;
    const hasMarker = element.hasAttribute(LIGHT_SURFACE_MARKER);
    const rect = element.getBoundingClientRect?.();
    if (!rect || rect.width < 60 || rect.height < 18) return;
    if (rect.width * rect.height < 2200 && !['input', 'textarea', 'select', 'button'].includes(String(element.localName).toLowerCase())) return;
    let style;
    try { style = getComputedStyle(element); } catch { return; }
    if (style.display === 'none' || style.visibility === 'hidden' || Number.parseFloat(style.opacity || '1') < 0.05) return;

    const result = hasBrightSurfaceBackground(element);
    if (!result.surface) return;
    if (!hasMarker) {
      element.setAttribute(LIGHT_SURFACE_MARKER, 'true');
      markedLightSurfaces.add(element);
    }
    if (result.before && !element.hasAttribute(BEFORE_SURFACE_MARKER)) {
      element.setAttribute(BEFORE_SURFACE_MARKER, 'true');
      markedPseudoSurfaces.add([element, BEFORE_SURFACE_MARKER]);
    }
    if (result.after && !element.hasAttribute(AFTER_SURFACE_MARKER)) {
      element.setAttribute(AFTER_SURFACE_MARKER, 'true');
      markedPseudoSurfaces.add([element, AFTER_SURFACE_MARKER]);
    }
  }

  function markLightSurfaces(root) {
    if (!root?.querySelectorAll) return;
    // A shadow host is not included in its own querySelectorAll(). Inspect it
    // explicitly so hosts such as index tiles and the global footer are covered.
    if (root.host) markLightSurfaceElement(root.host);

    let candidates = [];
    try { candidates = Array.from(root.querySelectorAll('*')); } catch { return; }
    for (const element of candidates) markLightSurfaceElement(element);
  }

  function getStyleTarget(root) {
    if (root?.nodeType === 9) return root.body || root.documentElement || null;
    return root || null;
  }

  function addDarkControlStyles(root) {
    if (!root?.querySelector) return;
    const target = getStyleTarget(root);
    if (!target) return;

    let style = root.getElementById?.(DARK_CONTROL_STYLE_ID) || target.querySelector?.(`#${DARK_CONTROL_STYLE_ID}`);
    if (!style) {
      style = document.createElement('style');
      style.id = DARK_CONTROL_STYLE_ID;
      style.setAttribute('data-usos-modernizer-owned-style', 'true');
      style.textContent = DARK_CONTROL_CSS;
    }

    // Keep this stylesheet after page/component styles. USOS sometimes injects
    // its catalogue rules after initial render, so the MutationObserver moves
    // the dedicated override back to the end of the relevant root.
    if (style.parentNode !== target || target.lastElementChild !== style) {
      target.appendChild(style);
    }
    styledDarkControlRoots.set(root, { style, target });
  }

  function markDarkFormControls(root) {
    if (!root?.querySelectorAll) return;
    const selector = [
      'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="hidden"])',
      'textarea',
      'select',
      '[contenteditable="true"]'
    ].join(',');

    const candidates = [];
    if (root.host?.matches?.(selector)) candidates.push(root.host);
    try { candidates.push(...root.querySelectorAll(selector)); } catch { return; }

    for (const element of candidates) {
      if (!element?.isConnected || element.hasAttribute(DARK_CONTROL_MARKER)) continue;
      element.setAttribute(DARK_CONTROL_MARKER, 'true');
      markedDarkControls.add(element);
    }

    // In USOS's <text-field> Web Component, the visible search hint is not the
    // native input placeholder. It is a sibling label associated via `for`.
    // Mark only labels in text-field roots whose corresponding input we marked,
    // avoiding unrelated labels on ordinary forms.
    if (String(root.host?.localName || '').toLowerCase() === 'text-field') {
      let labels = [];
      try { labels = Array.from(root.querySelectorAll('label[for]')); } catch { labels = []; }
      for (const label of labels) {
        const controlId = label.getAttribute('for');
        if (!controlId) continue;
        const control = root.getElementById?.(controlId);
        if (!control?.hasAttribute?.(DARK_CONTROL_MARKER)) continue;
        if (label.hasAttribute(DARK_LABEL_MARKER)) continue;
        label.setAttribute(DARK_LABEL_MARKER, 'true');
        markedDarkLabels.add(label);
      }
    }
  }

  function markFooterSurfaces(root) {
    if (!root?.querySelectorAll) return;
    const selector = 'footer,[role="contentinfo"],usos-footer,usos-copyright,[class*="footer" i],[id*="footer" i]';
    const candidates = [];
    if (root.host && /^(usos-footer|usos-copyright)$/i.test(root.host.localName || '')) candidates.push(root.host);
    try { candidates.push(...root.querySelectorAll(selector)); } catch { /* ignore unsupported selectors */ }

    for (const element of candidates) {
      if (!element?.isConnected || element.hasAttribute(FOOTER_MARKER)) continue;
      element.setAttribute(FOOTER_MARKER, 'true');
      markedFooterElements.add(element);
    }
  }

  function addShadowSurfaceStyles(root) {
    if (!root || !root.querySelector || styledSurfaceRoots.has(root)) return;
    let style = root.getElementById?.(SURFACE_STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = SURFACE_STYLE_ID;
      style.setAttribute('data-usos-modernizer-owned-style', 'true');
      style.textContent = SHADOW_SURFACE_CSS;
      root.appendChild(style);
    }
    styledSurfaceRoots.add(root);
  }

  function addNestedNavigationStyles(host) {
    const root = host?.shadowRoot;
    if (!root) return;
    const context = getNavigationContext(host);
    if (!context || host.localName === `menu-${context}`) return;
    const styleId = `usos-modernizer-shell-nested-${context}-nav-style`;
    if (root.getElementById?.(styleId)) return;

    const color = context === 'top' ? '#d4dfef' : '#cbd7e9';
    const css = `
      :host { color-scheme: dark !important; color: ${color} !important; background: transparent !important; }
      :host :where(*) { color: ${color} !important; text-shadow: none !important; }
      :host :where(a,button,[role="menuitem"]) {
        box-sizing: border-box !important;
        border: 1px solid transparent !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: ${color} !important;
        text-decoration: none !important;
      }
      :host :where(a:hover,button:hover,[role="menuitem"]:hover) {
        background: rgba(139, 167, 255, .10) !important;
        color: #fff !important;
      }
      :host :where(a[aria-current="page"],a.active,[aria-current="page"],[aria-selected="true"]) {
        background: rgba(243, 179, 94, .12) !important;
        color: #fff !important;
      }
    `;
    const style = document.createElement('style');
    style.id = styleId;
    style.setAttribute('data-usos-modernizer-owned-style', 'true');
    style.textContent = css;
    root.appendChild(style);
    styledHosts.set(host, { ...(styledHosts.get(host) || {}), root, nestedStyle: style });
  }

  function addShadowStyles(host) {
    const root = host?.shadowRoot;
    const tag = String(host?.localName || '').toLowerCase();
    const css = SHADOW_STYLES[tag];
    if (!root) return;
    addShadowSurfaceStyles(root);
    if (!css) {
      addNestedNavigationStyles(host);
      return;
    }

    if (tag === 'app-header' || tag === 'usos-layout') {
      markUtilityStrip(root, host);
      markUtilityStrip(host, host);
    }

    const styleId = `usos-modernizer-shell-${tag}-style`;
    let style = root.getElementById?.(styleId);
    if (!style) {
      host.setAttribute(HOST_MARKER, 'true');
      style = document.createElement('style');
      style.id = styleId;
      style.setAttribute('data-usos-modernizer-owned-style', 'true');
      style.textContent = css;
      root.appendChild(style);
    }

    styledHosts.set(host, { root, style, markerValue: host.getAttribute(HOST_MARKER) });
    if (tag === 'menu-left' || tag === 'menu-top') {
      markCurrentNavigation(root);
      markCurrentNavigation(host);
    }
  }

  function observeRoot(root) {
    if (!root || rootObservers.has(root)) return;
    const observer = new MutationObserver(() => scheduleScan());
    try {
      observer.observe(root, { childList: true, subtree: true });
      rootObservers.set(root, observer);
    } catch (error) {
      namespace.warn?.('Nie udało się obserwować części interfejsu USOS.', error);
    }
  }

  function scanTree(root, visited = new Set()) {
    if (!root || visited.has(root)) return;
    visited.add(root);

    if (root.host) {
      addShadowSurfaceStyles(root);
      addShadowStyles(root.host);
    }
    if (!root.querySelectorAll) return;
    markDarkFormControls(root);
    addDarkControlStyles(root);
    markFooterSurfaces(root);
    markLightSurfaces(root);

    const elements = root.querySelectorAll('*');
    for (const element of elements) {
      if (!element.shadowRoot) continue;
      addShadowStyles(element);
      observeRoot(element.shadowRoot);
      scanTree(element.shadowRoot, visited);
    }
  }

  function scheduleScan() {
    if (!active || scanScheduled) return;
    scanScheduled = true;
    requestAnimationFrame(() => {
      scanScheduled = false;
      if (!active) return;
      if (document.documentElement) {
        document.documentElement.classList.add(HTML_CLASS);
      }
      if (document.body) document.body.classList.add('usos-modernizer-shell-body');
      scanTree(document);
    });
  }

  function start(nextSettings = {}) {
    settings = { ...nextSettings };
    if (active) {
      scheduleScan();
      return;
    }

    active = true;
    document.documentElement?.classList.add(HTML_CLASS);
    document.body?.classList.add('usos-modernizer-shell-body');

    documentObserver = new MutationObserver(() => scheduleScan());
    if (document.documentElement) {
      documentObserver.observe(document.documentElement, { childList: true, subtree: true });
    }

    scanTree(document);
    namespace.log?.('Aktywowano ujednolicony interfejs USOS UŚ.');
  }

  function stop() {
    if (!active) return;
    active = false;
    scanScheduled = false;

    documentObserver?.disconnect();
    documentObserver = null;
    for (const observer of rootObservers.values()) observer.disconnect();
    rootObservers.clear();

    for (const [host, record] of styledHosts.entries()) {
      record.style?.remove();
      record.nestedStyle?.remove();
      if (host.getAttribute(HOST_MARKER) === 'true') host.removeAttribute(HOST_MARKER);
    }
    styledHosts.clear();

    for (const root of styledSurfaceRoots) root.getElementById?.(SURFACE_STYLE_ID)?.remove();
    styledSurfaceRoots.clear();
    for (const record of styledDarkControlRoots.values()) record.style?.remove();
    styledDarkControlRoots.clear();
    for (const element of markedDarkControls) element.removeAttribute(DARK_CONTROL_MARKER);
    markedDarkControls.clear();
    for (const element of markedDarkLabels) element.removeAttribute(DARK_LABEL_MARKER);
    markedDarkLabels.clear();
    for (const element of markedLightSurfaces) element.removeAttribute(LIGHT_SURFACE_MARKER);
    markedLightSurfaces.clear();
    for (const [element, marker] of markedPseudoSurfaces) element.removeAttribute(marker);
    markedPseudoSurfaces.clear();
    for (const element of markedFooterElements) element.removeAttribute(FOOTER_MARKER);
    markedFooterElements.clear();

    for (const anchor of markedAnchors) anchor.removeAttribute(CURRENT_MARKER);
    for (const item of markedItems) item.removeAttribute(PARENT_CURRENT_MARKER);
    for (const element of markedUtilityStrips) element.removeAttribute(UTILITY_STRIP_MARKER);
    markedAnchors.clear();
    markedItems.clear();
    markedUtilityStrips.clear();

    document.documentElement?.classList.remove(HTML_CLASS);
    document.body?.classList.remove('usos-modernizer-shell-body');
  }

  namespace.modules = namespace.modules || {};
  namespace.modules.shell = { start, stop };
})();
